"""Local knowledge retrieval with deterministic, citation-bearing evidence.

Two lanes, one tool family
---------------------------
``lane="okf"``   curated organisation knowledge, one concept per file
                 (Open Knowledge Format, docs/01 Amendment 2). Answers "what is
                 our rule for X" with a whole, current, attributable concept.
``lane="kb"``    raw approved evidence (SOPs, manuals, past notes) with
                 ``[source, page]`` citations. Answers "what did the scan say".
``lane="auto"``  OKF-first when a curated concept is a *strong* match, else the
                 raw lane. A weak OKF hit is worse than no OKF hit, so the
                 threshold is deliberately high.

The tool never authorises an answer from model memory. A no-match result is an
explicit refusal signal. Role scoping is applied by the agent policy and can be
tightened here when source-prefix metadata is available.
"""
import json
import re

from .. import config
from ..kb import okf
from .base import Tool

_TOKEN = re.compile(r"[a-z0-9]{2,}")
_STOP = {"the", "and", "for", "are", "with", "this", "that", "from", "have",
         "has", "was", "were", "will", "shall", "been", "their", "which",
         "what", "when", "where", "does", "not", "you", "your"}


def _tokens(t: str):
    return [w for w in _TOKEN.findall(t.lower()) if w not in _STOP]


def _load():
    try:
        return [json.loads(l) for l in
                config.KB_STORE.read_text(encoding="utf-8").splitlines()]
    except FileNotFoundError:
        return []


def _raw_lane(query: str, top_k: int) -> str:
    docs = _load()
    if not docs:
        return json.dumps({"status": "empty", "lane": "kb", "evidence": [],
                           "message": "Knowledge base is empty; ingest approved local sources."})
    q = set(_tokens(query))
    scored = []
    for doc in docs:
        toks = set(_tokens(doc.get("text", "")))
        overlap = len(q & toks)
        score = overlap / max(1, len(q))
        if overlap:
            scored.append((score, doc))
    scored.sort(key=lambda item: (-item[0], item[1].get("id", "")))
    hits = [{"id": doc.get("id"), "source": doc.get("source"),
             "page": doc.get("page"), "score": round(score, 3),
             "excerpt": doc.get("text", "")[:700]}
            for score, doc in scored[:max(1, min(top_k, 10))]]
    if not hits:
        return json.dumps({"status": "no_match", "lane": "kb", "evidence": [],
                           "message": "No approved evidence matched. Refuse to answer from memory."})
    return json.dumps({"status": "ok", "lane": "kb", "evidence": hits,
                       "message": "Use only these excerpts and preserve [source, page] citations."},
                      ensure_ascii=False)


def _okf_lane(query: str, top_k: int) -> str:
    if not okf.load_concepts():
        return json.dumps({"status": "empty", "lane": "okf", "evidence": [],
                           "message": "No curated OKF concepts are staged under kb/okf/."})
    scored = okf.search(query, top_k=top_k, min_score=config.OKF_MIN_SCORE)
    if not scored:
        return json.dumps({"status": "no_match", "lane": "okf", "evidence": [],
                           "message": ("No curated concept matched. Use the raw-evidence "
                                       "lane or refuse; do not answer from memory.")})
    return json.dumps({
        "status": "ok", "lane": "okf",
        "evidence": [concept.as_evidence(score) for score, concept in scored],
        "dropped_below_relevance": max(0, len(okf.search(query, top_k=10)) - len(scored)),
        "message": ("These are whole curated concepts. Cite them as "
                    "[source, Lstart-Lend] exactly as given, and respect owner, "
                    "revision and status when the answer depends on them."),
    }, ensure_ascii=False)


def kb_search(query: str, top_k: int = 5, lane: str = "auto") -> str:
    """Search approved organisation knowledge.

    Set ``lane`` to ``"okf"`` (curated concepts), ``"kb"`` (raw evidence) or
    ``"auto"`` (OKF-first on a strong match, else raw).
    """
    if not isinstance(query, str) or not query.strip():
        return json.dumps({"status": "invalid_query", "lane": lane, "evidence": [],
                           "message": "A non-empty query is required."})
    lane = (lane or "auto").lower()
    if lane not in {"auto", "okf", "kb"}:
        return json.dumps({"status": "invalid_lane", "lane": lane, "evidence": [],
                           "message": "lane must be one of: auto, okf, kb."})
    top_k = max(1, min(int(top_k or 5), 10))
    if lane == "okf":
        return _okf_lane(query, top_k)
    if lane == "kb":
        return _raw_lane(query, top_k)
    if okf.is_curated_question(query) or _strong_okf(query):
        return _okf_lane(query, top_k)
    return _raw_lane(query, top_k)


def _strong_okf(query: str) -> bool:
    for score, concept in okf.search(query, top_k=1):
        if concept.status == "unverified":
            continue
        if score >= config.OKF_STRONG_MATCH:
            return True
    return False


def knowledge_lanes() -> dict:
    """What each lane can currently answer, for the UI to show honestly."""
    concepts = okf.load_concepts()
    raw_docs = len(_load())
    return {
        "okf": {"available": bool(concepts), "concepts": len(concepts),
                "index_md": (config.OKF_DIR / "index.md").is_file(),
                "root": config.OKF_DIR.name,
                "citation_unit": "concept file + line span (never a page number)"},
        "kb": {"available": bool(raw_docs), "documents": raw_docs,
               "citation_unit": "source + page"},
        "strong_match_threshold": config.OKF_STRONG_MATCH,
    }


KB_TOOLS = [
    Tool("kb_search",
         "Search the organization's local knowledge. Lanes: 'okf' returns whole "
         "curated concepts (rules, templates, runbooks) cited as "
         "[source, Lstart-Lend]; 'kb' returns raw evidence excerpts cited as "
         "[source, page]; 'auto' prefers a strong curated concept and falls back "
         "to raw evidence.",
         "{query: str, top_k?: int, lane?: 'auto'|'okf'|'kb'}", kb_search),
]
