"""'Why did this match?': per-term BM25 contribution of one document."""
from __future__ import annotations

from collections import Counter

from .indexes import Engine
from .search import build_plan
from .text import doc_tokens


def explain(engine: Engine, source: str, doc_id: str, query: str, method: str) -> dict:
    """Per-term tf, BM25 score and share for ``doc_id`` under the plan ``method`` builds for ``query``."""
    if method == "tfidf":
        raise ValueError("tfidf is not served")
    si = engine.sources[source]
    i = si.store.index_of(doc_id)
    if i is None:
        raise KeyError(doc_id)
    plan = build_plan(engine, source, query, method)
    index = si.default if method == "bm25" else si.tuned
    tf = Counter(doc_tokens(source, si.store.get(i)))
    rows = []
    for t in plan.terms:
        tid = index.vocab.get(t.stem)
        sc = t.weight * float(index.term_scores(tid)[i]) if tid is not None else 0.0
        rows.append({"term": t.surface, "tf": tf.get(t.stem, 0), "score": sc, "expanded": t.expanded})
    rows.sort(key=lambda r: r["expanded"])  # stable: originals first, plan order within each group
    total = sum(r["score"] for r in rows)
    for r in rows:
        r["score_share"] = r["score"] / total if total > 0 else 0.0
    return {"explain": rows, "total_score": total}
