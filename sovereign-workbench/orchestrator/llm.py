"""Thin client for the local OpenAI-compatible endpoint (Ollama by default,
LiteLLM proxy in the compose deploy). No cloud URLs anywhere by design."""
import base64
from pathlib import Path

import httpx

from . import config


def chat(model: str, messages: list, temperature: float = 0.3,
         max_tokens: int = 4096) -> str:
    r = httpx.post(
        f"{config.OLLAMA_BASE}/v1/chat/completions",
        json={"model": model, "messages": messages,
              "temperature": temperature, "max_tokens": max_tokens},
        timeout=config.LLM_TIMEOUT_S,
    )
    r.raise_for_status()
    return r.json()["choices"][0]["message"]["content"]


def chat_vision(model: str, prompt: str, image_path: Path, temperature: float = 0.1) -> str:
    b64 = base64.b64encode(Path(image_path).read_bytes()).decode()
    messages = [{
        "role": "user",
        "content": [
            {"type": "text", "text": prompt},
            {"type": "image_url",
             "image_url": {"url": f"data:image/png;base64,{b64}"}},
        ],
    }]
    return chat(model, messages, temperature=temperature)


def embed(model: str, text: str) -> list:
    r = httpx.post(f"{config.OLLAMA_BASE}/api/embed",
                   json={"model": model, "input": text},
                   timeout=60)
    r.raise_for_status()
    return r.json()["embeddings"][0]


def healthy() -> dict:
    try:
        r = httpx.get(f"{config.OLLAMA_BASE}/api/tags", timeout=5)
        r.raise_for_status()
        pulled = {m["name"] for m in r.json().get("models", [])}
        return {"ok": True, "models_pulled": sorted(pulled)}
    except Exception as e:  # noqa: BLE001
        return {"ok": False, "error": str(e)}
