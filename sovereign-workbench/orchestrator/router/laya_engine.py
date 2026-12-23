"""Laya engine adapter: the optional L1 classification stage.

Laya (github.com/NandhaKishorM/laya, Apache-2.0) answers typed choice
questions over text in a single forward pass (~33 ms on CPU) — a good fit for
workbench task classification. This adapter is deliberately failure-first:

- The `laya` package is optional. If it is not installed, the engine reports
  `not-installed` and the cascade uses the deterministic keyword classifier.
- Laya checkpoints are fetched from Hugging Face on first use. On an
  air-gapped host the checkpoint must be pre-staged in the local HF cache
  (HF_HOME) before the run; if the fetch fails, the engine records it and
  stops retrying for the lifetime of the process (`degraded`), so a routing
  probe can never stall a user-facing run.
- The engine never decides policy: L0 rules, the registry, and persona policy
  keep their authority. Laya only proposes a task class when L0 has no signal.

The reported state is verbatim what /api/registry publishes, so the UI can
never claim Laya is driving decisions unless its last decision really was.
"""
from __future__ import annotations

import threading

from .. import config

try:  # pragma: no cover - depends on the host environment
    from laya import Router as LayaRouter
except Exception:  # noqa: BLE001 - any import failure means "not available"
    LayaRouter = None

_QUESTIONS = {
    "task": {
        "type": "choice",
        "instructions": "Classify the workbench task.",
        "criteria": {
            "code": "write, debug, test, or refactor code",
            "doc_summary": "summarise an approved document",
            "rag_qa": "answer from organisation documents or SOPs",
            "vision_doc": "analyse an image, scan, drawing, or PDF",
            "data_analysis": "analyse a sheet or CSV",
            "calculation": "perform a calculation",
            "draft_deliverable": "draft a formal deliverable",
            "conversation": "general conversation",
        },
    }
}

_lock = threading.Lock()
_router = None
_state = "disabled"
_detail = ""


def _initial_state() -> tuple[str, str]:
    if LayaRouter is None:
        if getattr(config, "LAYA_REQUIRED", False):
            # The operator asked for the semantic lane by name. Falling back to
            # the keyword classifier here would run a different engine than the
            # one that was approved, which is a worse outcome than refusing.
            return ("required-but-missing",
                    "LAYA_ENABLED=1 was set but the laya package is not installed, "
                    "so the L1 semantic lane cannot run. Install it with: pip "
                    "install -r orchestrator/requirements-routing.txt - or set "
                    "LAYA_ENABLED=auto to accept the keyword-classifier fallback.")
        return ("not-installed",
                "the laya package is not installed in this environment; "
                "routing uses the built-in keyword classifier")
    return ("ready",
            "laya package installed; the checkpoint loads on first classified "
            "prompt — pre-stage the HF cache (HF_HOME) for air-gapped hosts")


def reset_for_tests() -> None:
    global _router, _state, _detail
    with _lock:
        _router = None
        _state, _detail = _initial_state()


_state, _detail = _initial_state()


def status() -> dict:
    return {"state": _state, "detail": _detail}


def classify(text: str) -> tuple[str, float | None, str] | None:
    """Return (task_class, confidence_or_None, why) or None to fall back.

    confidence is None when Laya does not report one; callers must treat that
    as uncalibrated (the L2 judge threshold then applies) rather than fake it.
    """
    global _router, _state, _detail
    if not config.LAYA_ENABLED or LayaRouter is None:
        return None
    with _lock:
        if _state == "degraded":
            return None
        try:
            if _router is None:
                _router = LayaRouter()
            result = _router.predict(text[:8000], _QUESTIONS)
        except Exception as exc:  # noqa: BLE001 - one strike, then stand down
            _state = "degraded"
            _detail = f"laya predict failed ({type(exc).__name__}: {exc}); " \
                      "this process keeps using the keyword classifier"
            return None
        answer = (result.get("answers", {}) or {}).get("task", {}) or {}
        label = answer.get("choice")
        if label not in _QUESTIONS["task"]["criteria"]:
            _state = "degraded"
            _detail = f"laya returned an unknown task class {label!r}; standing down"
            return None
        confidence: float | None = None
        raw_conf = answer.get("confidence")
        if isinstance(raw_conf, (int, float)) and 0.0 <= float(raw_conf) <= 1.0:
            confidence = round(float(raw_conf), 2)
        _state = "active"
        why = f"Laya typed decision: {label}"
        why += ("; confidence not reported by the checkpoint, treated as "
                "uncalibrated" if confidence is None else f"; confidence {confidence}")
        return label, confidence, why
