"""Artifacts: the real files a run produced.

The PS rejects chat replies as an output; the deliverable is a file a section
officer could sign. Those files land in ``workspace/outputs/``. This module is
the only supported way to enumerate and serve them, so the browser never sees
or supplies a filesystem path.

Identity is opaque and derived, not stored: ``artifact_id`` is a digest of the
stored filename, and the server recomputes the listing to resolve it. There is
no client-supplied path anywhere in the download flow.
"""
from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass
from datetime import datetime, timezone
from pathlib import Path

from . import config

# outputs/ is flat by construction (see tools/gen_docs.py), so a strict single
# component name is both sufficient and the safest possible rule.
_SAFE_NAME = re.compile(r"^[A-Za-z0-9][A-Za-z0-9._-]{0,179}$")
_MIME = {
    ".docx": "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    ".xlsx": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    ".pptx": "application/vnd.openxmlformats-officedocument.presentationml.presentation",
    ".csv": "text/csv", ".json": "application/json", ".md": "text/markdown",
    ".txt": "text/plain", ".py": "text/x-python", ".pdf": "application/pdf",
    ".png": "image/png", ".jpg": "image/jpeg", ".jpeg": "image/jpeg",
}


class ArtifactError(ValueError):
    """The requested artifact does not exist or is not servable."""


@dataclass(frozen=True)
class Artifact:
    artifact_id: str
    name: str
    kind: str
    size_bytes: int
    modified_at: str
    sha256: str
    download_url: str

    def public(self) -> dict:
        return {"artifact_id": self.artifact_id, "name": self.name, "kind": self.kind,
                "size_bytes": self.size_bytes, "modified_at": self.modified_at,
                "sha256": self.sha256, "download_url": self.download_url}


def artifact_id_for(name: str) -> str:
    return hashlib.sha256(name.encode("utf-8")).hexdigest()[:32]


def _describe(path: Path) -> Artifact:
    stat = path.stat()
    return Artifact(
        artifact_id=artifact_id_for(path.name),
        name=path.name,
        kind=path.suffix.lower().lstrip(".") or "bin",
        size_bytes=stat.st_size,
        modified_at=datetime.fromtimestamp(stat.st_mtime, timezone.utc).isoformat(
            timespec="seconds"),
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
        download_url=f"/api/artifacts/{artifact_id_for(path.name)}/download",
    )


def list_artifacts(limit: int = 100) -> list[Artifact]:
    """Newest first. A file that vanishes mid-listing is skipped, not fatal."""
    root = config.OUTPUTS
    if not root.is_dir():
        return []
    found: list[Artifact] = []
    for path in root.iterdir():
        if not path.is_file() or not _SAFE_NAME.fullmatch(path.name):
            continue
        try:
            found.append(_describe(path))
        except OSError:
            continue
    found.sort(key=lambda item: item.modified_at, reverse=True)
    return found[:max(1, min(limit, 500))]


def resolve(artifact_id: str) -> tuple[Path, Artifact]:
    """Map an opaque id back to a real file, or raise ArtifactError."""
    if not re.fullmatch(r"[0-9a-f]{32}", artifact_id or ""):
        raise ArtifactError("malformed artifact id")
    for artifact in list_artifacts(limit=500):
        if artifact.artifact_id != artifact_id:
            continue
        path = (config.OUTPUTS / artifact.name).resolve()
        try:
            path.relative_to(config.OUTPUTS.resolve())
        except ValueError as exc:  # defensive: should be unreachable
            raise ArtifactError("artifact is outside the outputs directory") from exc
        if not path.is_file():
            raise ArtifactError("artifact is no longer on disk")
        return path, artifact
    raise ArtifactError("unknown artifact id")


def media_type(name: str) -> str:
    return _MIME.get(Path(name).suffix.lower(), "application/octet-stream")
