"""The single search entry point. The API, evaluation, pooling and tuning all rank through here."""
from __future__ import annotations

import time
from dataclasses import dataclass, field
from pathlib import Path
from typing import Sequence

import numpy as np

from . import config
from .expand import QueryPlan, plan_plain, plan_rm3, plan_synonyms
from .indexes import Bm25Index, Engine, SourceIndex, get_engine
from .snippets import make_snippet
from .text import record_text, tokenize
from .tfidf import TfidfIndex

SNIPPET_WORDS = {"glossary": 60, "fiqa": 40, "tenk": 40}


@dataclass
class Filters:
    """Filing filters (tenk only): ``company`` is a ticker; ``items`` a subset of 1, 1A, 7."""

    company: str | None = None
    items: tuple[str, ...] = ()


@dataclass
class Result:
    """One ranked hit."""

    id: str
    title: str
    snippet_html: str
    score: float
    meta: dict


@dataclass
class SearchResponse:
    """What ``search`` returns (and the API serialises)."""

    query: str
    method: str
    expanded_terms: list[str]
    took_ms: int
    panels: dict[str, list[Result]]
    totals: dict[str, int] = field(default_factory=dict)
    offset: int = 0


@dataclass
class Ranked:
    """Internal ranking of one source."""

    idx: np.ndarray
    scores: np.ndarray
    total: int
    plan: QueryPlan


_TFIDF: dict[tuple[Path, str], TfidfIndex] = {}


def _tfidf(engine: Engine, source: str) -> TfidfIndex:
    key = (engine.index_dir, source)
    if key not in _TFIDF:
        _TFIDF[key] = TfidfIndex(engine.index_dir / source)
    return _TFIDF[key]


def _top(scores: np.ndarray, k: int) -> tuple[np.ndarray, np.ndarray]:
    """Top-k by score desc, ties by row asc; zero scores dropped."""
    n = len(scores)
    k = min(k, n)
    if k <= 0:
        return np.empty(0, dtype=np.int64), np.empty(0, dtype=np.float32)
    kth = np.partition(scores, n - k)[n - k]
    above = np.flatnonzero(scores > kth)
    above = above[np.lexsort((above, -scores[above]))]
    if kth > 0:
        above = np.concatenate([above, np.flatnonzero(scores == kth)[: k - len(above)]])
    return above, scores[above]


def _weighted(plan: QueryPlan, index: Bm25Index) -> list[tuple[int, float]]:
    return [(index.vocab[t.stem], t.weight) for t in plan.terms if t.stem in index.vocab]


def build_plan(engine: Engine, source: str, query: str, method: str,
               weight: float | None = None) -> QueryPlan:
    """Query plan for ``method``; RM3 plans come from the plain tuned ranking of ``source``."""
    p = config.tuned_params()
    if method in ("tfidf", "bm25", "bm25_tuned"):
        return plan_plain(query)
    if method == "synonyms":
        return plan_synonyms(query, p["syn_weight"] if weight is None else weight)
    if method == "rm3":
        si = engine.sources[source]
        plain = plan_plain(query)
        sc = si.tuned.scores(_weighted(plain, si.tuned))
        idx, top = _top(sc, config.RM3_FB_DOCS)
        return plan_rm3(query, idx, top, source, si, p["rm3_weight"] if weight is None else weight)
    raise ValueError(f"unknown method: {method}")


def _rank(engine: Engine, source: str, query: str, method: str, k: int,
          filters: Filters | None = None, weight: float | None = None) -> Ranked:
    """Rank one source. Shared by ``search`` and tuning (weight override)."""
    si: SourceIndex = engine.sources[source]
    plan = build_plan(engine, source, query, method, weight)
    if method == "tfidf":
        scores = _tfidf(engine, source).scores([t.stem for t in plan.terms for _ in range(int(t.weight))])
    else:
        index = si.default if method == "bm25" else si.tuned
        scores = index.scores(_weighted(plan, index))
    if source == "tenk" and filters is not None:
        m = si.store.mask(filters.company, tuple(filters.items))
        if m is not None:
            scores = scores * m
    total = int((scores > 0).sum())
    idx, top = _top(scores, k)
    return Ranked(idx, top, total, plan)


def make_result(source: str, rec: dict, score: float, stems: set[str], snippets: bool) -> Result:
    snip = make_snippet(record_text(source, rec), stems, SNIPPET_WORDS[source]) if snippets else ""
    if source == "glossary":
        return Result(rec["id"], rec["title"], snip, score, {"slug": rec["slug"]})
    if source == "fiqa":
        return Result(rec["id"], f"post #{rec['doc_id']}", snip, score,
                      {"post_id": rec["doc_id"], "question": rec.get("question")})
    label = config.ITEM_LABELS[rec["item"]]
    title = f"{rec['company']} · {rec['ticker']} · {rec['year']} · Item {rec['item']} ({label})"
    meta = {"cik": rec["cik"], "company": rec["company"], "ticker": rec["ticker"], "year": rec["year"],
            "item": rec["item"], "item_label": label, "passage": rec["passage"],
            "passage_count": rec["passage_count"]}
    return Result(rec["id"], title, snip, score, meta)


def search(query: str, method: str, sources: Sequence[str] = config.SOURCES, k: int = config.DEFAULT_K,
           filters: Filters | None = None, snippets: bool = True, offset: int = 0) -> SearchResponse:
    """Search ``sources`` (each ranked and returned separately) with ranking ``method``.

    Each panel holds ranks ``offset`` to ``offset + k - 1`` (0-based); ``totals`` counts all matches.
    """
    t0 = time.perf_counter()
    if method not in config.METHODS:
        raise ValueError(f"unknown method: {method}")
    if offset < 0:
        raise ValueError("offset must be >= 0")
    bad = [s for s in sources if s not in config.SOURCES]
    if bad:
        raise ValueError(f"unknown source: {bad[0]}")
    engine = get_engine()
    panels: dict[str, list[Result]] = {s: [] for s in config.SOURCES}
    totals = {s: 0 for s in config.SOURCES}
    added: list[tuple[float, str]] = []
    expanded: list[str] = []
    for s in config.SOURCES:
        if s not in sources:
            continue
        r = _rank(engine, s, query, method, offset + k, filters)
        totals[s] = r.total
        stems = r.plan.original_stems()
        store = engine.sources[s].store
        panels[s] = [make_result(s, store.get(int(i)), float(sc), stems, snippets)
                     for i, sc in zip(r.idx[offset:], r.scores[offset:])]
        if method == "synonyms":
            expanded = r.plan.expanded_terms
        elif method == "rm3":
            added += [(t.weight, t.surface) for t in r.plan.terms if t.expanded]
    if method == "rm3":
        seen: list[str] = []
        for _, surf in sorted(added, key=lambda x: -x[0]):
            if surf not in seen:
                seen.append(surf)
        expanded = seen[:6]
    return SearchResponse(query, method, expanded, int((time.perf_counter() - t0) * 1000), panels, totals, offset)


def rank_fiqa_dev(query: str, method: str, weight: float | None = None, k: int = 10,
                  engine: Engine | None = None) -> list[str]:
    """Raw FiQA doc ids ranked for ``query`` (tuning helper; goes through the same ``_rank``)."""
    engine = engine or get_engine()
    r = _rank(engine, "fiqa", query, method, k, None, weight)
    store = engine.sources["fiqa"].store
    return [store.ids[int(i)].split(":", 1)[1] for i in r.idx]
