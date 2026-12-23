"""Filesystem tools confined to the workspace with relative-path checks."""
from pathlib import Path

from .. import config
from ..policy import safe_workspace_relative
from .base import Tool


def _jail(path: str) -> Path:
    rel = safe_workspace_relative(path)
    return config.WORKSPACE.resolve() / rel


def read_file(path: str) -> str:
    return _jail(path).read_text(encoding="utf-8", errors="replace")[:50_000]


def write_file(path: str, content: str) -> str:
    p = _jail(path)
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text(content, encoding="utf-8")
    return f"wrote {len(content)} chars to {p}"


def list_files(path: str = ".") -> str:
    p = _jail(path)
    if not p.exists():
        return f"not found: {path}"
    entries = [str(f.relative_to(config.WORKSPACE)) for f in sorted(p.rglob("*"))][:200]
    return "\n".join(entries) or "(empty)"


FS_TOOLS = [
    Tool("read_file", "Read a text file from the workspace.",
         "{path: str}", read_file),
    Tool("write_file", "Write a text file (code, notes, markdown) into the workspace.",
         "{path: str, content: str}", write_file),
    Tool("list_files", "List files under a workspace folder.",
         "{path: str (default '.')}", lambda path=".": list_files(path)),
]
