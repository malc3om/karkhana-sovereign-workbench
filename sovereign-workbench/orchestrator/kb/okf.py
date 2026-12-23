"""OKF lane: curated organisation knowledge in Open Knowledge Format.

Why this exists next to ``kb_search``
-------------------------------------
Chunked retrieval over raw evidence loses the things a procedure depends on:
whole tables, multi-file rules, revision dates, and ownership. OKF keeps one
concept per markdown file with YAML frontmatter, so a curated question can be
answered by reading a complete, current, attributable concept instead of
re-assembling fragments. Raw-evidence questions still go to ``kb_search``.

The two lanes pair; neither replaces the other (see docs/01 Amendment 2).

Citation honesty
----------------
An OKF concept has no page number, so this module never invents one. The
citation unit is the concept file plus the exact line span that was returned,
e.g. ``[okf/approval-note.md, L14-L52]``. ``loop._grounded_final`` verifies
those spans against what was actually retrieved, so a fabricated locator
fails the grounding gate exactly like a fabricated page number would.
"""
from __future__ import annotations

import re
from dataclasses import dataclass, field
from pathlib import Path

from .. import config

_TOKEN = re.compile(r"[a-z0-9]{2,}")
_FRONTMATTER = re.compile(r"\A---\s*\n(.*?)\n---\s*\n?(.*)\Z", re.S)
_STOP = {"the", "and", "for", "are", "with", "this", "that", "from", "have",
         "has", "was", "were", "will", "shall", "been", "their", "which",
         "what", "when", "where", "does", "not", "you", "your", "how", "can",
         "our", "its", "into", "than", "then", "them", "these", "those"}

# Fields the loader understands. Anything else in the frontmatter is kept in
# ``extra`` so an organisation can add its own metadata without a code change.
_KNOWN = {"id", "title", "tags", "owner", "revision", "updated", "status",
          "supersedes", "see_also"}


@dataclass(frozen=True)
class Concept:
    """One OKF concept file, loaded whole."""

    source: str            # workspace-relative path, used as the citation source
    concept_id: str
    title: str
    tags: tuple[str, ...]
    body: str
    start_line: int        # 1-based line of the first body line
    end_line: int          # 1-based line of the last body line
    owner: str = ""
    revision: str = ""
    updated: str = ""
    status: str = "active"
    extra: dict = field(default_factory=dict)

    @property
    def locator(self) -> str:
        """The verifiable citation locator. Never a page number."""
        if self.start_line == self.end_line:
            return f"L{self.start_line}"
        return f"L{self.start_line}-L{self.end_line}"

    def as_evidence(self, score: float, excerpt_chars: int = 1800) -> dict:
        return {"id": self.concept_id, "source": self.source,
                "page": self.locator, "score": round(score, 3),
                "title": self.title, "owner": self.owner,
                "revision": self.revision, "updated": self.updated,
                "status": self.status, "tags": list(self.tags),
                "excerpt": self.body[:excerpt_chars]}


def _tokens(text: str) -> set[str]:
    return {w for w in _TOKEN.findall(text.lower()) if w not in _STOP}


def _parse_scalar(raw: str):
    raw = raw.strip()
    if raw.startswith("[") and raw.endswith("]"):
        inner = raw[1:-1].strip()
        if not inner:
            return []
        return [part.strip().strip("'\"") for part in inner.split(",") if part.strip()]
    if len(raw) >= 2 and raw[0] == raw[-1] and raw[0] in "'\"":
        return raw[1:-1]
    return raw


def _parse_frontmatter(block: str) -> dict:
    """Minimal, dependency-light frontmatter reader.

    PyYAML is a project dependency, but a curated knowledge file must still
    load on a host where an operator swapped the wheel set. This reader handles
    the OKF subset (scalars and inline lists) and never executes anything.
    """
    out: dict = {}
    key = None
    for line in block.splitlines():
        if not line.strip() or line.lstrip().startswith("#"):
            continue
        if line[:1] in " \t" and key:      # continuation of a list block
            item = line.strip().lstrip("-").strip()
            if item and isinstance(out.get(key), list):
                out[key].append(item.strip("'\""))
            continue
        if ":" not in line:
            continue
        key, _, value = line.partition(":")
        key = key.strip()
        value = value.strip()
        if value == "":
            out[key] = []
        else:
            out[key] = _parse_scalar(value)
    return out


def _citation_path(path: Path, root: Path) -> str:
    """The locator a reader can open by hand.

    A path relative to the OKF root alone (``vibration-thresholds.md``) is not
    resolvable from anywhere. The citation has to be the path a reviewer can
    actually open, so it is anchored to the workspace if the concept lives
    there, otherwise to the repository root, which is where OKF_DIR is defined.
    """
    resolved = path.resolve()
    for base in (config.WORKSPACE, config.REPO_ROOT):
        try:
            return resolved.relative_to(Path(base).resolve()).as_posix()
        except (ValueError, OSError):
            continue
    try:
        rel = resolved.relative_to(root.resolve())
    except (ValueError, OSError):
        return path.name
    return (Path(root.name) / rel).as_posix()


def _concept_from(path: Path, root: Path) -> Concept | None:
    try:
        raw = path.read_text(encoding="utf-8")
    except (OSError, UnicodeDecodeError):
        return None
    match = _FRONTMATTER.match(raw)
    if match:
        meta = _parse_frontmatter(match.group(1))
        body = match.group(2)
        body_start = raw[:match.start(2)].count("\n") + 1
    else:
        # A file without frontmatter is still knowledge, but it is unverified
        # curation, so it is loaded with status=unverified and can be refused.
        meta, body = {}, raw
        body_start = 1
    body = body.strip("\n")
    if not body.strip():
        return None
    end_line = body_start + max(0, body.count("\n"))
    tags = meta.get("tags") or []
    if isinstance(tags, str):
        tags = [tags]
    title = str(meta.get("title") or path.stem.replace("-", " ").replace("_", " "))
    concept_id = str(meta.get("id") or path.stem)
    known = {k: v for k, v in meta.items() if k in _KNOWN}
    extra = {k: v for k, v in meta.items() if k not in _KNOWN}
    status = str(known.get("status", "unverified" if not match else "active"))
    return Concept(
        source=_citation_path(path, root),
        concept_id=concept_id,
        title=title,
        tags=tuple(str(t) for t in tags),
        body=body,
        start_line=body_start,
        end_line=end_line,
        owner=str(known.get("owner", "")),
        revision=str(known.get("revision", "")),
        updated=str(known.get("updated", "")),
        status=status,
        extra=extra,
    )


def load_concepts(root: Path | None = None) -> list[Concept]:
    """Load every OKF concept under the curated root. Never raises."""
    base = Path(root or config.OKF_DIR)
    if not base.is_dir():
        return []
    concepts: list[Concept] = []
    for path in sorted(base.rglob("*.md")):
        if path.name.lower() == "index.md":
            continue                       # index.md is navigation, not knowledge
        concept = _concept_from(path, base)
        if concept is not None:
            concepts.append(concept)
    return concepts


def index_summary(root: Path | None = None) -> dict:
    """Progressive-disclosure entry point: what exists, without loading it all.

    The model calls this first on a curated question, then reads only the one
    concept it needs. That is the OKF answer to reading a whole corpus into the
    context window.
    """
    base = Path(root or config.OKF_DIR)
    concepts = load_concepts(base)
    index_path = base / "index.md"
    index_present = index_path.is_file()
    return {
        "root": base.as_posix(),
        "index_md": index_present,
        "concept_count": len(concepts),
        "concepts": [{"id": c.concept_id, "title": c.title, "source": c.source,
                      "tags": list(c.tags), "owner": c.owner,
                      "revision": c.revision, "updated": c.updated,
                      "status": c.status, "locator": c.locator}
                     for c in concepts],
    }


def search(query: str, top_k: int = 3, root: Path | None = None,
           allow_unverified: bool = False, min_score: float = 0.0) -> list[tuple[float, Concept]]:
    """Deterministic concept retrieval.

    Scoring is intentionally boring and inspectable: title and tag hits weigh
    more than body hits, an exact concept-id hit wins outright, and a retired
    concept never outranks an active one at equal relevance.

    ``min_score`` drops the long tail. Body-token overlap alone will always
    produce a small non-zero score for any concept sharing a common word, and a
    reader shown four concepts when one is relevant reads all four and treats
    the lot as equally authoritative.
    """
    concepts = load_concepts(root)
    if not concepts:
        return []
    q = _tokens(query)
    if not q:
        return []
    scored: list[tuple[float, Concept]] = []
    for concept in concepts:
        if concept.status in {"retired", "superseded"} and not allow_unverified:
            continue
        title_tokens = _tokens(concept.title)
        tag_tokens = {t for tag in concept.tags for t in _tokens(tag)}
        body_tokens = _tokens(concept.body)
        exact = 1.0 if concept.concept_id.lower() in query.lower() else 0.0
        title_hit = len(q & title_tokens) / max(1, len(q))
        tag_hit = len(q & tag_tokens) / max(1, len(q))
        body_hit = len(q & body_tokens) / max(1, len(q))
        score = exact * 2.0 + title_hit * 1.5 + tag_hit * 1.2 + body_hit * 0.6
        if concept.status == "unverified" and not allow_unverified:
            score *= 0.5
        if score > min_score:
            scored.append((score, concept))
    scored.sort(key=lambda item: (-item[0], item[1].source))
    return scored[:max(1, min(top_k, 10))]


def is_curated_question(query: str, root: Path | None = None) -> bool:
    """True when a curated concept answers this better than raw evidence.

    The rule is narrow on purpose: a curated concept must be a *strong* match
    (title or id level). Anything vaguer stays on ``kb_search``, because a weak
    OKF hit would replace good raw evidence with a confident wrong answer.
    """
    if not isinstance(query, str) or not query.strip():
        return False
    for score, concept in search(query, top_k=1, root=root):
        if concept.concept_id.lower() in query.lower():
            return True
        if score >= 1.0 and concept.status != "unverified":
            return True
    return False
