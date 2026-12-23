"""KB ingest: demo/seed (or any folder) -> chunks -> kb/store.jsonl.

Day-1 path (works everywhere, zero infra): extract text -> chunk -> lexical
store consumed by the kb_search tool.
Upgrade path (Qdrant + bge-m3 hybrid): see TODO at the bottom — the tool
signature never changes, so the agent/router are unaffected.

Usage: python kb/ingest.py [folder]   (default demo/seed)
"""
import re
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
STORE = REPO / "kb" / "store.jsonl"
CHUNK = 900   # chars
OVERLAP = 120


def extract(path: Path) -> list[tuple[str, int]]:
    suf = path.suffix.lower()
    if suf in (".txt", ".md", ".csv"):
        return [(path.read_text(encoding="utf-8", errors="replace"), 1)]
    if suf == ".pdf":
        try:
            from pypdf import PdfReader
            return [(p.extract_text() or "", i + 1) for i, p in enumerate(PdfReader(str(path)).pages)]
        except ImportError:
            print(f"  [skip] {path.name}: pip install pypdf (or route via OCR lane)")
            return []
    if suf == ".docx":
        try:
            from docx import Document
            # Document paragraphs don't have strict page numbers, so we chunk by chunks later, but assign page=1
            return [("\n".join(p.text for p in Document(str(path)).paragraphs), 1)]
        except ImportError:
            print(f"  [skip] {path.name}: pip install python-docx")
            return []
    return []


def chunks(text_pages: list[tuple[str, int]], source: str):
    out, n = [], 0
    for text, page in text_pages:
        text = re.sub(r"\s+", " ", text).strip()
        i = 0
        while i < len(text):
            out.append({"id": f"{source}#{n}", "source": source, "page": page,
                        "text": text[i:i + CHUNK]})
            i += CHUNK - OVERLAP
            n += 1
    return out


def main(folder: str = "demo/seed"):
    root = REPO / folder
    if not root.exists():
        print(f"folder not found: {root}")
        return
    docs = []
    for f in sorted(root.rglob("*")):
        if f.is_file() and f.suffix.lower() in (".txt", ".md", ".pdf", ".docx", ".csv"):
            print(f"  [read] {f.name}")
            docs += chunks(extract(f), f.name)
    STORE.write_text("\n".join(
        __import__("json").dumps(d, ensure_ascii=False) for d in docs),
        encoding="utf-8")
    print(f"indexed {len(docs)} chunks from {folder} -> {STORE}")


# TODO (upgrade path, same kb_search tool signature):
#   1. docker compose up qdrant (already in compose, airlock net)
#   2. embed chunks via orchestrator/llm.embed(model='bge-m3')
#   3. upsert to qdrant collection 'kb'; add BM25 sidecar (e.g. whoosh or
#      qdrant full-text) and fuse scores; rerank with bge-reranker via Ollama
#      (or keep lexical rerank for the demo profile).

if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "demo/seed")
