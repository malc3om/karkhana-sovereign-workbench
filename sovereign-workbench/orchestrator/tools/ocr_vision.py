"""Multimodal lane: VLM analysis of images / scanned pages (P&IDs,
handwriting, photos) plus text extraction for document pipelines.

NEW-T1 — double-read verifier
    One read of a scan is one sample. A single VLM pass on a faint or
    hand-written field produces a confident wrong value more often than an
    honest "unreadable", and in an approval note a wrong measurement is a worse
    defect than a blank one. So a verified read performs two *independent*
    passes — a full-page extraction and a field-by-field confirmation pass at a
    different temperature — and reports the disagreements instead of silently
    picking a winner. Disagreement becomes ``ILLEGIBLE``, never a coin flip.

NEW-T2 — cross-model agreement
    When the registry carries a second vision checkpoint, the same page is read
    by both and the agreement score is the fraction of extracted values both
    models report identically. Low agreement is the strongest available signal
    that the page is hard, and it routes the page to human review. This adopts
    the best idea from the competitor teardown (an agreement score) and improves
    it: the score is computed on *values*, not on prose, and a low score is
    published as a limitation rather than hidden.

Tiling
    Real geometric tiling needs a rasteriser (PyMuPDF/Pillow). Neither is a
    declared dependency, and lock rule 5 forbids adding one without a PS
    criterion. When a rasteriser is present it is used; when it is not, the
    second pass is section-scoped instead and *says so* in the output, so a
    reader is never told a page was tiled when it was not.
"""
import base64
import re
from pathlib import Path

from .. import config
from ..llm import chat_vision
from ..policy import safe_workspace_relative
from ..registry import Registry
from .base import Tool

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp"}

# Values a reader is expected to transcribe. Compared across reads after
# normalisation, so "4.5 mm/s", "4.50mm/s" and "4,5 mm/s" agree.
_VALUE = re.compile(r"\d+(?:[.,]\d+)?\s*(?:%|mm/s|mm|rpm|bar|kg|MPa|"
                   r"kPa|°C|C|mA|A|V|s|mm2/s)?", re.I)
_TABLE_ROW = re.compile(r"^\s*\|.*\|\s*$", re.M)
_ILLEGIBLE = re.compile(r"\b(ILLEGIBLE|UNREADABLE|UNCLEAR|N/?A)\b", re.I)


def _vision_models() -> list[str]:
    """Every enabled vision checkpoint, primary first. Never invents a tag."""
    try:
        reg = Registry.load(config.REGISTRY_PATH)
    except Exception:  # noqa: BLE001
        return ["qwen3-vl:4b-instruct"]
    return [m.id for m in reg.entries if "vision" in m.capabilities] or \
        ["qwen3-vl:4b-instruct"]


def _vision_model() -> str:
    return _vision_models()[0]


def _resolve(path: str) -> tuple[Path | None, str]:
    try:
        rel = safe_workspace_relative(path)
    except ValueError as exc:
        return None, f"error: {exc}"
    p = (config.WORKSPACE / rel).resolve()
    try:
        p.relative_to(config.WORKSPACE.resolve())
    except ValueError:
        return None, "error: resolved image path escapes the workspace"
    # Extension first: telling the operator they passed the wrong kind of file is
    # more useful than telling them a file they cannot use is also missing.
    if p.suffix.lower() not in IMAGE_EXT:
        return None, f"error: unsupported image type: {p.suffix.lower() or 'none'}"
    if not p.is_file() and "/" not in rel.as_posix():
        # Uploads are stored as `uploads/<file_id>_<original name>`, so a reader
        # that echoes back the bare original name still resolves. Only accepted
        # on exactly one match, and still confined to uploads/.
        matches = sorted(config.UPLOADS.glob(f"*_{rel.name}"))
        if len(matches) == 1:
            p = matches[0]
    if not p.is_file():
        return None, f"error: image not found in workspace: {rel.as_posix()}"
    return p, ""


def _normalise(value: str) -> str:
    text = value.strip().lower().replace(",", ".")
    text = re.sub(r"\s+", "", text)
    text = re.sub(r"[^a-z0-9.%°/-]", "", text)
    match = re.match(r"^(\d+(?:\.\d+)?)", text)
    if match:
        try:
            number = float(match.group(1))
            text = f"{number:g}{text[match.end():]}"
        except ValueError:
            pass
    return text


def values_of(text: str) -> set[str]:
    """The distinct normalised values a read produced."""
    body = "\n".join(line for line in text.splitlines() if not _TABLE_ROW.match(line))
    return {_normalise(m.group(0)) for m in _VALUE.finditer(body) if _normalise(m.group(0))}


def agreement(a: str, b: str) -> dict:
    """NEW-T2: how much two independent reads agree, measured on values."""
    left, right = values_of(a), values_of(b)
    if not left and not right:
        return {"score": None, "basis": "no values extracted",
                "agreed": [], "only_first": [], "only_second": []}
    agreed = sorted(left & right)
    union = left | right
    score = len(agreed) / max(1, len(union))
    return {"score": round(score, 3), "basis": f"{len(agreed)}/{len(union)} values matched",
            "agreed": agreed, "only_first": sorted(left - right),
            "only_second": sorted(right - left)}


def _rasteriser() -> str:
    for module in ("fitz", "PIL.Image"):
        try:
            __import__(module)
            return module
        except Exception:  # noqa: BLE001
            continue
    return "none"


def _tiled_read(p: Path, model: str, question: str, bands: int = 3,
                overlap: float = 0.08) -> tuple[str, str]:
    """NEW-T1: read the page in overlapping horizontal bands.

    A dense engineering drawing puts its critical values in one region, and a
    single full-page pass at low resolution loses exactly that region. Banding
    with overlap keeps rows from being cut through a line of text.

    Returns ``(text, mode)``. The mode string is reported to the caller so the
    output never claims a page was tiled when a rasteriser was unavailable and
    the section-scoped fallback ran instead.
    """
    if _rasteriser() != "PIL.Image":
        return chat_vision(model, question, p, temperature=0.3), \
            "section-scoped fallback (no rasteriser installed; page not tiled)"
    try:
        from PIL import Image
    except Exception:  # noqa: BLE001
        return chat_vision(model, question, p, temperature=0.3), \
            "section-scoped fallback (Pillow import failed; page not tiled)"
    try:
        with Image.open(p) as img:
            img = img.convert("RGB")
            width, height = img.size
            if height < 200 or bands < 2:
                return chat_vision(model, question, p, temperature=0.3), \
                    "single pass (page too small to tile)"
            band_h = max(1, height // bands)
            pad = int(band_h * overlap)
            parts: list[str] = []
            scratch = config.WORKSPACE / "state" / "tiles"
            scratch.mkdir(parents=True, exist_ok=True)
            for index in range(bands):
                top = max(0, index * band_h - pad)
                bottom = min(height, (index + 1) * band_h + pad)
                tile_path = scratch / f"{p.stem}-band{index + 1}.png"
                img.crop((0, top, width, bottom)).save(tile_path)
                try:
                    parts.append(f"#### band {index + 1} of {bands} "
                                 f"(rows {top}-{bottom})\n"
                                 + chat_vision(model, question, tile_path, temperature=0.3))
                finally:
                    tile_path.unlink(missing_ok=True)
            return "\n\n".join(parts), f"tiled into {bands} overlapping bands"
    except Exception as exc:  # noqa: BLE001 - a tiling failure must not lose the read
        return chat_vision(model, question, p, temperature=0.3), \
            f"section-scoped fallback (tiling failed: {type(exc).__name__})"


def verify_page(path: str, question: str = "", threshold: float = 0.8,
                cross_model: bool = True) -> str:
    """NEW-T1 + NEW-T2: read a page twice (optionally with two models) and report
    agreement. Returns a markdown report, not a bare extraction."""
    p, error = _resolve(path)
    if p is None:
        return error
    models = _vision_models() if cross_model else [_vision_model()]
    primary_question = question or (
        "Extract ALL text, tables and key visual information from this document "
        "image. Output structured markdown with a 'KEY FINDINGS' section. Mark "
        "unreadable text ILLEGIBLE.")
    confirm_question = (
        "You are checking another reader's work on this page. Ignore their answer. "
        "Independently list ONLY the measured values, dates, tag numbers and "
        "severity words you can actually see, one per line, with its unit. If you "
        "cannot read a value with confidence, write ILLEGIBLE instead of guessing. "
        "Do not add commentary.")

    reads: list[dict] = []
    for index, model in enumerate(models[:2]):
        prompt = primary_question if index == 0 else confirm_question
        try:
            if index == 0:
                text, mode = _tiled_read(p, model, prompt)
            else:
                text, mode = chat_vision(model, prompt, p, temperature=0.4), \
                    "full-page independent pass"
        except Exception as exc:  # noqa: BLE001 - a failed read is reported, not hidden
            reads.append({"model": model, "pass": index + 1, "status": "failed",
                          "error": f"{type(exc).__name__}: {exc}"})
            continue
        reads.append({"model": model, "pass": index + 1, "status": "read",
                      "mode": mode,
                      "illegible_markers": len(_ILLEGIBLE.findall(text)),
                      "text": text})

    successful = [r for r in reads if r["status"] == "read"]
    if not successful:
        detail = "; ".join(f"{r['model']}: {r.get('error', 'failed')}" for r in reads)
        return f"error: no read completed ({detail})"
    if len(successful) == 1:
        only = successful[0]
        return (f"<!-- single-read: agreement could not be computed, "
                f"{len(models)} model(s) attempted, mode={only.get('mode', 'n/a')} -->\n\n"
                f"{only['text']}")

    measure = agreement(successful[0]["text"], successful[1]["text"])
    contested = measure["only_first"] + measure["only_second"]
    # A contested value fails the check on its own, whatever the ratio: in a
    # findings table that becomes an approval note, one wrong measurement is a
    # worse defect than one blank cell.
    agreed = (measure["score"] or 0) >= threshold and not contested
    verdict = ("AGREED" if agreed else
               "DISAGREEMENT — treat contested values as ILLEGIBLE")
    lines = [
        f"<!-- verification: {verdict} | agreement={measure['score']} | "
        f"basis={measure['basis']} | contested={len(contested)} | "
        f"models={','.join(r['model'] for r in successful)} | "
        f"read1={successful[0].get('mode', 'n/a')} | "
        f"read2={successful[1].get('mode', 'n/a')} -->",
        "",
        f"**Read verification** — agreement {measure['score']} "
        f"({measure['basis']}), threshold {threshold}, {len(contested)} contested "
        f"value(s). {verdict}.",
    ]
    if measure["only_first"]:
        lines.append(f"- Only the first read reported: {', '.join(measure['only_first'])}")
    if measure["only_second"]:
        lines.append(f"- Only the second read reported: {', '.join(measure['only_second'])}")
    lines += ["", f"### First read ({successful[0].get('mode', 'n/a')})",
              successful[0]["text"],
              "", f"### Second read ({successful[1].get('mode', 'n/a')})",
              successful[1]["text"]]
    return "\n".join(lines)


def analyze_image(path: str, question: str = "", verify: bool = False,
                  threshold: float = 0.8) -> str:
    """Analyze a workspace-relative image path with the local VLM.

    Set ``verify=true`` for the NEW-T1/NEW-T2 double-read with agreement score.
    """
    p, error = _resolve(path)
    if p is None:
        return error
    if verify:
        return verify_page(path, question=question, threshold=threshold)
    q = question or ("Extract ALL text, tables and key visual information "
                     "from this document image. Output structured markdown "
                     "with a 'KEY FINDINGS' section. Mark unreadable text ILLEGIBLE.")
    return chat_vision(_vision_model(), q, p)


def extract_findings(path: str, verify: bool = True, threshold: float = 0.8) -> str:
    """PS demo lane: scanned inspection report -> structured findings.

    Verification defaults to on for this lane. A findings table is the input to
    an approval note, which is the artefact a human signs, so an unverified
    single read is not good enough here.
    """
    q = ("This is a scanned inspection/audit report page. Extract: "
         "1) document metadata (unit, date, ref no if visible), "
         "2) every finding/observation as a numbered row with severity if "
         "stated, 3) any measured values with units. Output strict markdown "
         "tables. Say 'ILLEGIBLE' for unreadable parts instead of guessing.")
    if verify:
        return verify_page(path, question=q, threshold=threshold)
    return analyze_image(path, q)


VISION_TOOLS = [
    Tool("ocr_vision",
         "Analyze an image/scanned page (P&ID, handwriting, photo, report "
         "scan) with the local vision model. Set verify=true for a two-pass "
         "read with a cross-model agreement score.",
         "{path: str, question?: str, verify?: bool, threshold?: float}", analyze_image),
    Tool("extract_findings",
         "Extract structured findings from a scanned inspection report page. "
         "Verification is on by default: two independent reads, and contested "
         "values are reported as disagreements rather than silently chosen.",
         "{path: str, verify?: bool, threshold?: float}", extract_findings),
]
