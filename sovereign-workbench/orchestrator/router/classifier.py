"""L1 classifier: scores the task taxonomy from prompt text.

KeywordClassifier is the deterministic baseline that ships working today.
EmbeddingClassifier (bge-m3 via the local Ollama embeddings endpoint) is the
drop-in upgrade — same interface, better recall. Train/score it once you have
real prompt samples.
"""

CLASSES = ("code", "doc_summary", "rag_qa", "vision_doc",
           "data_analysis", "calculation", "draft_deliverable", "conversation")

_KEYWORDS = {
    "code": ("code", "script", "program", "bug", "compile", "python", "sql",
             "function", "api", "refactor", "test", "debug", "algorithm"),
    "doc_summary": ("summarize", "summary", "tldr", "key points", "condense",
                    "minutes of the meeting", "brief"),
    "rag_qa": ("according to", "sop", "manual", "policy", "procedure", "what does",
               "where can i find", "per the", "guideline", "specification"),
    "vision_doc": ("image", "photo", "drawing", "pid", "p& id", "p&id", "scan",
                   "scanned", "handwritten", "diagram", "figure"),
    "data_analysis": ("excel", "spreadsheet", "csv", "pivot", "chart of",
                      "trend in the data", "column", "rows", "dashboard"),
    "calculation": ("calculate", "compute", "solve for", "how much", "flow rate",
                    "pressure drop", "load", "duty", "conversion", "formula"),
    "draft_deliverable": ("draft", "prepare a note", "approval note", "presentation",
                          "ppt", "slide deck", "report as word", "write a letter",
                          "proposal", "memo", "circular"),
    "conversation": ("hi", "hello", "thanks", "who are you", "help me"),
}


class KeywordClassifier:
    name = "keyword-v1"

    def classify(self, text: str):
        t = text.lower()
        scores = {c: sum(1 for k in kws if k in t) for c, kws in _KEYWORDS.items()}
        best = max(scores, key=scores.get)
        top = scores[best]
        if top == 0:
            return "conversation", 0.3, "no keyword signal -> conversation default"
        total = sum(scores.values())
        conf = round(top / total, 2)
        return best, conf, f"keyword score {best}={top}/{total}"


class EmbeddingClassifier:
    """TODO: bge-m3 embeddings from the local Ollama endpoint + a small head
    (logistic or cosine-to-class-prototypes). Same return signature."""

    name = "bge-m3-v1"

    def __init__(self, model: str = "bge-m3:latest"):
        raise NotImplementedError(
            "wire me to Ollama /api/embed with model=bge-m3, then score "
            "cosine similarity against per-class prototype embeddings"
        )

    def classify(self, text: str):
        raise NotImplementedError
