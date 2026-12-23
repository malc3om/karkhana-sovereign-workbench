"""L0 deterministic router: instant decisions from attachment types and
unambiguous signals. Returns (task_class, reason) or (None, '')."""
from pathlib import Path

IMAGE_EXT = {".png", ".jpg", ".jpeg", ".tif", ".tiff", ".bmp", ".webp"}
AUDIO_EXT = {".wav", ".mp3", ".m4a", ".flac"}
SHEET_EXT = {".xlsx", ".xls", ".csv"}


def classify_l0(text: str, attachments: list[dict]):
    """attachments: [{path/name, kind}] — kind in {image, audio, sheet, pdf, doc}."""
    att_exts = [Path(str(a.get("path", ""))).name.rsplit(".", 1)[-1].lower()
                if "." in Path(str(a.get("path", ""))).name else ""
                for a in attachments]
    kinds = {a.get("kind") for a in attachments}

    if "audio" in kinds or any(e in AUDIO_EXT for e in att_exts):
        return "vision_doc", "audio attachment -> ASR + multimodal lane (not yet implemented)"
    if "image" in kinds or any(e in IMAGE_EXT for e in att_exts):
        return "vision_doc", "image attachment detected -> vision model lane"
    if "sheet" in kinds or any(e in SHEET_EXT for e in att_exts):
        return "data_analysis", "spreadsheet attachment detected -> data analysis lane"
    if "pdf" in kinds or any(e == "pdf" for e in att_exts):
        # scanned PDFs go through OCR; treat as doc understanding unless the
        # text screams something else (L1 can override).
        return "vision_doc", "PDF attachment -> document pipeline (OCR/VLM) lane"

    t = text.lower()
    if any(s in t for s in ("write a program", "write code", "python script",
                            "fix this bug", "refactor", "unit test", "function that")):
        return "code", "explicit code-writing signal in prompt"
    return None, ""
