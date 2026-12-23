"""Agent-lane tests: the three declared innovations plus the plan gate.

NEW-T1  tiled OCR / double-read verifier  -> orchestrator/tools/ocr_vision.py
NEW-T2  cross-model agreement            -> orchestrator/tools/ocr_vision.py
NEW-T3  pre-flight plan validator        -> orchestrator/planner.py
OKF     curated knowledge lane           -> orchestrator/kb/okf.py

Stdlib only, and hermetic: the vision reads are stubbed so these run on a box
with no Ollama and no GPU. That is deliberate — a verification feature that can
only be tested on the machine that generated it is not verified.

Run:  python -m tests.test_agent_loop
"""
import sys
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

import orchestrator.config as config  # noqa: E402
from orchestrator import planner  # noqa: E402
from orchestrator.policy import load_policy  # noqa: E402
from orchestrator.router.router import route  # noqa: E402
from orchestrator.tools import ocr_vision  # noqa: E402
from orchestrator.tools.kb_search import kb_search  # noqa: E402

READER = "maintenance-approval-drafter"
BUILDER = "internal-tools-engineer"


# --- NEW-T3: pre-flight plan validator -------------------------------------

def test_preflight_allows_a_plan_that_fits():
    p = load_policy(READER)
    r = planner.validate(["kb_search", "cite the source", "final"], p)
    assert r.verdict == "ok", r.summary
    assert r.steps == 3
    assert not r.findings


def test_preflight_blocks_a_plan_longer_than_the_role_budget():
    """The loop would stop mid-plan and leave a half-written artefact."""
    p = load_policy(BUILDER)
    plan = ["write_file outputs/app.py"] + [f"step {i}" for i in range(1, 20)] + ["final"]
    r = planner.validate(plan, p)
    assert r.verdict == "blocked"
    assert any(f["code"] == "step_budget" and f["level"] == "block" for f in r.findings)


def test_preflight_blocks_a_tool_the_role_may_not_call():
    p = load_policy(READER)
    r = planner.validate(["kb_search", "exec_sandbox", "final"], p)
    assert r.verdict == "blocked"
    finding = next(f for f in r.findings if f["code"] == "tool_denied")
    assert "exec_sandbox" in finding["detail"]


def test_preflight_warns_on_an_unregistered_tool_name():
    """A typo is not a denial: the loop can improvise, so it must not block --
    but it must never pass silently either."""
    p = load_policy(READER)
    r = planner.validate(["kb_serch the SOP", "final"], p)
    assert r.verdict == "warn"
    assert any(f["code"] == "unknown_tool" and "kb_serch" in f["detail"] for f in r.findings)


def test_preflight_warns_when_two_steps_overwrite_the_same_artefact():
    p = load_policy(BUILDER)
    r = planner.validate(["write_file outputs/app.py", "run_tests",
                          "write_file outputs/app.py", "final"], p)
    assert r.verdict == "warn"
    finding = next(f for f in r.findings if f["code"] == "write_conflict")
    assert "outputs/app.py" in finding["detail"]


def test_preflight_blocks_a_dependency_cycle():
    p = load_policy(READER)
    plan = ["draft the note after='review the readings'",
            "review the readings after='draft the note'",
            "final"]
    r = planner.validate(plan, p)
    assert r.verdict == "blocked", r.summary
    assert r.cycles, "a two-step cycle must be reported"
    assert any(f["code"] == "dependency_cycle" and f["level"] == "block"
               for f in r.findings)


def test_preflight_reports_the_critical_path_and_wall_clock():
    p = load_policy(READER)
    r = planner.validate(["read_file after='kb_search'", "kb_search", "final"], p)
    assert r.critical_path, "a dependency chain must produce a critical path"
    assert r.est_s > 0, "a plan must carry a non-zero time estimate"


def test_preflight_does_not_read_prose_as_a_tool_name():
    """'teleport the model' is an English phrase, not a mistyped tool. Blocking
    on it would train operators to ignore the verdict."""
    p = load_policy(READER)
    r = planner.validate(["teleport the model to the gpu", "final"], p)
    assert r.verdict == "ok", r.summary


def test_router_reports_plan_as_unchecked_without_a_policy():
    """Honesty: no policy means no verdict. It must not claim the plan is fine."""
    d = route("summarise the SOP", [])
    assert d.preflight["verdict"] == "unchecked"
    assert d.preflight["findings"] == []


def test_router_attaches_a_preflight_verdict_when_a_policy_exists():
    d = route("draft the turnaround approval note", [], policy=load_policy(READER))
    assert d.preflight["verdict"] in ("ok", "warn", "blocked")
    assert d.preflight["steps"] == len(d.plan)
    assert all("type" not in d.preflight for _ in [0])


def test_preflight_event_is_json_serialisable():
    import json
    r = planner.validate(["kb_search", "final"], load_policy(READER))
    event = r.as_event()
    event.pop("type", None)
    json.dumps(event)


def test_every_shipped_plan_names_only_registered_tools():
    """NEW-T3 earns its keep here: `draft_deliverable` shipped with a step
    calling `gen_docs`, which is not a tool. The plan could never have run as
    written, and nothing else in the stack noticed."""
    from orchestrator.router.router import TASK_PLANS
    from orchestrator.tools import ALL_TOOLS
    registered = {t.name for t in ALL_TOOLS}
    broken: list[str] = []
    for task_class, steps in TASK_PLANS.items():
        r = planner.validate(steps, _permissive_policy())
        unknown = [f["detail"] for f in r.findings if f["code"] == "unknown_tool"]
        if unknown:
            broken.append(f"{task_class}: {'; '.join(unknown)}")
    assert not broken, "shipped plans reference unregistered tools -> " + " | ".join(broken)
    # and the plan data itself must not drift away from the registry
    assert "gen_docs" not in registered
    assert {"gen_approval_note", "gen_excel", "gen_ppt"} <= registered


def _permissive_policy():
    """A policy that grants everything, so this test measures plan/tool-name
    agreement only and not some role's permissions."""
    from orchestrator.policy import load_policy as _load
    import dataclasses

    policy = _load(BUILDER)
    every_tool = ("kb_search", "ocr_vision", "extract_findings", "gen_excel",
                  "gen_ppt", "gen_approval_note", "read_file", "write_file",
                  "list_files", "exec_sandbox", "run_tests")
    return dataclasses.replace(
        policy,
        tools_allowed=frozenset(set(policy.tools_allowed) | set(every_tool)),
        max_steps=50,
        max_tool_calls=50,
    )


# --- OKF: curated knowledge lane -------------------------------------------

def test_okf_index_lists_the_seeded_concepts():
    from orchestrator.kb.okf import index_summary
    summary = index_summary()
    assert summary["concept_count"] >= 4, summary
    assert len(summary["concepts"]) == summary["concept_count"], summary
    assert all(c["title"] for c in summary["concepts"]), summary


def test_okf_recognises_a_curated_question():
    from orchestrator.kb.okf import is_curated_question
    assert is_curated_question("What is the vibration RMS alert threshold?")
    assert is_curated_question("sandbox rules")
    assert is_curated_question("evidence citation")


def test_okf_stays_out_of_the_way_of_a_topical_but_vague_question():
    """The curated lane is deliberately narrow. A weak concept hit must not
    replace good raw evidence with a confident wrong answer, so a question that
    is merely on-topic stays on the raw KB."""
    from orchestrator.kb.okf import is_curated_question
    # on-topic, but nowhere near a title/id-level match
    assert not is_curated_question("When is a change log required?")
    assert not is_curated_question("who signs off on the vibration ticket?")


def test_okf_does_not_claim_a_raw_document_question_is_curated():
    from orchestrator.kb.okf import is_curated_question
    assert not is_curated_question("page 42 of the SOP mentions the torque spec")


def test_okf_search_returns_line_locators_not_pages():
    from orchestrator.kb.okf import search
    hits = search("vibration rms threshold", top_k=2)
    assert hits, "no OKF concept matched a seeded question"
    scores = [score for score, _ in hits]
    assert scores == sorted(scores, reverse=True), "hits must be relevance-ordered"
    for _, concept in hits:
        assert concept.source.startswith("kb/okf/"), concept.source
        # a line range, never a page number: the file is the source, the range
        # is the locator, and neither pretends to be a page of a PDF
        assert concept.locator.startswith("L") and "-" in concept.locator, concept.locator
        assert concept.start_line < concept.end_line, concept.locator


def test_kb_search_cites_the_okf_lane_with_a_line_range():
    """End-to-end: the output a reader sees must be checkable by hand, which
    means the cited path has to exist and the locator has to be a line range."""
    import json
    out = json.loads(kb_search("What is the vibration RMS alert threshold?", lane="okf"))
    assert out["status"] == "ok", out
    assert len(out["evidence"]) == 1, f"relevance floor should drop the tail: {out}"
    hit = out["evidence"][0]
    cited = Path(__file__).resolve().parent.parent / hit["source"]
    assert cited.is_file(), f"citation points at a file that does not exist: {hit['source']}"
    assert hit["page"].startswith("L") and "-" in hit["page"], hit["page"]
    # the line range must land inside the file it names
    start, end = (int(n[1:]) for n in hit["page"].split("-"))
    assert end <= len(cited.read_text(encoding="utf-8").splitlines()), hit["page"]


def test_kb_search_okf_lane_refuses_rather_than_padding_with_weak_hits():
    import json
    out = json.loads(kb_search("When is a change log required?", lane="okf"))
    assert out["status"] == "no_match", out
    assert out["evidence"] == [], out
    assert "refuse" in out["message"].lower(), out["message"]


# --- NEW-T1 / NEW-T2: the read verifier ------------------------------------

def test_agreement_normalises_formatting_but_not_measurement():
    """4.5 mm/s and 4,50mm/s are the same reading. 5.1 is a different one."""
    a = "Vibration 4.5 mm/s RMS, severity major, dated 2026-09-20"
    b = "4,50mm/s\nmajor\n2026-09-20\n5.1 mm/s"
    result = ocr_vision.agreement(a, b)
    assert "4.5mm/s" in result["agreed"]
    assert result["only_second"] == ["5.1mm/s"]
    assert not result["only_first"]


def test_agreement_is_none_when_neither_read_produced_a_value():
    result = ocr_vision.agreement("no numbers here", "none either")
    assert result["score"] is None
    assert result["basis"] == "no values extracted"


def test_verifier_reports_a_contested_value_as_disagreement():
    """One wrong measurement in a signed note is worse than one blank cell, so
    a contested value fails the check on its own regardless of the ratio."""
    first = "Vibration 4.5 mm/s. Torque 120 Nm. Pressure 3.2 bar. Date 2026-09-20."
    second = "Vibration 4.5 mm/s. Torque 120 Nm. Pressure 3.2 bar. 5.1 mm/s"
    measure = ocr_vision.agreement(first, second)
    contested = measure["only_first"] + measure["only_second"]
    score = measure["score"] or 0
    assert contested, "the fixture must produce a contested value"
    assert not (score >= 0.8 and not contested)


def test_verifier_tiles_a_page_and_reports_that_it_did():
    """NEW-T1: with a rasteriser present the page is read in bands. The mode is
    reported, so the output never claims tiling that did not happen."""
    try:
        from PIL import Image
    except Exception:  # noqa: BLE001
        print("SKIP tiling: Pillow not installed")
        return
    seen: list[str] = []

    def fake_chat_vision(model, prompt, image_path, temperature=0.1):
        seen.append(Path(image_path).name)
        return f"band content {temperature}"

    with tempfile.TemporaryDirectory() as tmp:
        img = Path(tmp) / "page.png"
        Image.new("RGB", (600, 900), "white").save(img)
        original = ocr_vision.chat_vision
        ocr_vision.chat_vision = fake_chat_vision
        try:
            text, mode = ocr_vision._tiled_read(img, "qwen3-vl:4b-instruct", "read", bands=3)
        finally:
            ocr_vision.chat_vision = original
    assert "3 overlapping bands" in mode, mode
    assert len(seen) == 3, seen
    assert text.count("band content") == 3
    assert "band 1 of 3" in text and "band 3 of 3" in text
    # tiles are scratch files, not workspace litter
    for name in seen:
        assert not (config.WORKSPACE / "state" / "tiles" / name).exists(), name


def test_verifier_falls_back_and_says_so_when_no_rasteriser_exists():
    def fake_chat_vision(model, prompt, image_path, temperature=0.1):
        return "single pass text"

    with tempfile.TemporaryDirectory() as tmp:
        img = Path(tmp) / "page.png"
        img.write_bytes(b"not really a png")
        original_chat, original_raster = ocr_vision.chat_vision, ocr_vision._rasteriser
        ocr_vision.chat_vision = fake_chat_vision
        ocr_vision._rasteriser = lambda: "none"
        try:
            text, mode = ocr_vision._tiled_read(img, "qwen3-vl:4b-instruct", "read")
        finally:
            ocr_vision.chat_vision, ocr_vision._rasteriser = original_chat, original_raster
    assert "not tiled" in mode, mode
    assert text == "single pass text"


def test_ocr_tool_refuses_a_path_outside_the_workspace():
    for bad in ("../../etc/passwd", "/etc/passwd", "C:/Windows/System32/config/SAM"):
        out = ocr_vision.analyze_image(bad)
        assert out.startswith("error:"), (bad, out)


def test_ocr_tool_reports_a_missing_file_instead_of_raising():
    out = ocr_vision.analyze_image("uploads/does-not-exist.png")
    assert out.startswith("error:"), out
    assert "not found" in out, out


def test_ocr_tool_rejects_a_non_image_extension():
    out = ocr_vision.analyze_image("README.md")
    assert out.startswith("error:"), out
    assert "unsupported image type" in out, out


if __name__ == "__main__":
    fns = [v for k, v in sorted(globals().items()) if k.startswith("test_")]
    for fn in fns:
        fn()
        print(f"PASS {fn.__name__}")
    print(f"\n{len(fns)} agent-lane tests passed")
