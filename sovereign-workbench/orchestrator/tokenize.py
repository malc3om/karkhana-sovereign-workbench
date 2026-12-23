"""Count prompt tokens for an uploaded file, honestly.

Why this module exists
----------------------
An operator uploading a file wants to know what it will cost against the
model's context window. That number has to be real, because the whole project
is built on the claim that nothing here is asserted without evidence.

How the count is obtained
-------------------------
Ollama has no ``/api/tokenize`` endpoint. As of the 2026-09-28 check the
route is still an open feature request (ollama/ollama#12031) and is absent
from the published API reference, so calling it would fail exactly where it
matters: on an air-gapped venue machine with no way to install a fix.

What does exist is ``POST /api/embed``, whose response carries
``prompt_eval_count`` - the number of input tokens the model's own tokenizer
produced. That is the correct number by construction, needs no new
dependency, and is answered by the same local runtime that will serve the
run. So the count comes from there.

What cannot be counted
----------------------
A scanned PDF and an image are pixels, not text. Their token count is not
knowable until the OCR/VLM lane has actually read them, which is slow on a
CPU-only host. Rather than invent a number from the byte length - which would
be a fabrication dressed as a measurement - those return ``pending`` with a
reason, and the UI says so. This is the same rule as ``ILLEGIBLE`` over a
guessed value.
"""
from __future__ import annotations

import logging
from pathlib import Path

import httpx

from . import config

log = logging.getLogger(__name__)

# Only these carry text we can hand a tokenizer. A .json/.py/.md/.csv is real
# text; a .pdf may or may not have a text layer, so it is deliberately absent
# and treated as un-countable until the PDF pipeline proves otherwise.
#
# Keys are BARE extensions with no leading dot, because the caller passes the
# suffix from `name.rsplit(".", 1)[-1].lower()`. An earlier version stored
# ".txt" here, so every text file fell through to the "pending" branch and no
# text file was ever counted - the tests caught it.
_TEXTUAL_SUFFIXES = {"txt", "md", "csv", "json", "py", "yaml", "yml"}

# Refuse to shove a whole book through a tokenizer synchronously. Beyond this
# the honest answer is "this will not fit anyway", which is more useful than a
# 20-second request on a CPU box.
_MAX_CHARS = 2_000_000

# prompt_eval_count comes from an embedding pass, so a cheap local embedding
# model is the right instrument. Falls back to the configured judge model when
# no embedding model is staged.
def _embedding_model(registry_model: str | None = None) -> str:
    if registry_model:
        return registry_model
    return "qwen3:embedding:0.6b"


def _candidate_models(preferred: str | None) -> list[str]:
    """Models to try, in order, for a prompt token count."""
    candidates: list[str] = []
    if preferred:
        candidates.append(preferred)
    candidates.extend([_embedding_model(preferred), "nomic-embed-text", "qwen3:4b-instruct"])
    seen: set[str] = set()
    return [m for m in candidates if not (m in seen or seen.add(m))]


def count_tokens(path: Path, suffix: str, models: list[str]) -> dict:
    """Return ``{state, tokens, ...}`` for one uploaded file.

    ``state`` is one of:
      ``counted``  - an exact count from the model's own tokenizer
      ``pending``  - not knowable until the OCR/VLM lane reads it
      ``unavailable`` - Ollama is down or refused; say why rather than guess
    """
    if suffix not in _TEXTUAL_SUFFIXES:
        return {
            "state": "pending",
            "tokens": None,
            "reason": "Scanned or binary. The token count appears once the "
                      "vision lane has read it during the run.",
        }
    try:
        text = path.read_text(encoding="utf-8", errors="replace")
    except OSError as exc:
        return {"state": "unavailable", "tokens": None, "reason": f"Unreadable: {exc.__class__.__name__}"}
    if not text.strip():
        return {"state": "counted", "tokens": 0, "reason": "Empty file."}
    truncated = len(text) > _MAX_CHARS
    body = text[:_MAX_CHARS]

    last_reason = "No local model answered."
    for model in models:
        try:
            response = httpx.post(
                f"{config.OLLAMA_BASE}/api/embed",
                json={"model": model, "input": body, "truncate": True},
                timeout=config.LLM_TIMEOUT_S,
            )
            if response.status_code != 200:
                last_reason = f"{model}: HTTP {response.status_code}"
                continue
            count = response.json().get("prompt_eval_count")
            if isinstance(count, int) and count >= 0:
                return {
                    "state": "counted",
                    "tokens": count,
                    "model": model,
                    "chars": len(text),
                    "truncated": truncated,
                    **({"reason": "Counted on the first 2,000,000 characters."} if truncated else {}),
                }
            last_reason = f"{model}: no prompt_eval_count in response"
        except Exception as exc:  # network down, timeout, malformed JSON
            last_reason = f"{model}: {exc.__class__.__name__}"
            log.debug("token count failed for %s: %s", model, exc)
    return {"state": "unavailable", "tokens": None, "reason": last_reason}
