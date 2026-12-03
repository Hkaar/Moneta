"""Query plans: plain, synonym expansion, and RM3 pseudo-relevance feedback."""
from __future__ import annotations

import csv
import math
from collections import Counter
from dataclasses import dataclass, field
from functools import lru_cache

import numpy as np

from . import config
from .indexes import SourceIndex
from .text import doc_tokens, record_text, tokenize, tokenize_spans


@dataclass
class Term:
    """One weighted query term."""

    stem: str
    surface: str
    weight: float
    expanded: bool


@dataclass
class QueryPlan:
    """Weighted terms plus display strings for the 'also searched' chip."""

    terms: list[Term] = field(default_factory=list)
    expanded_terms: list[str] = field(default_factory=list)

    def original_stems(self) -> set[str]:
        """Stems of the user's own query terms (the only ones highlighted)."""
        return {t.stem for t in self.terms if not t.expanded}


def plan_plain(query: str) -> QueryPlan:
    """One term per distinct stem; weight = number of occurrences."""
    order: dict[str, Term] = {}
    for stem, s, e in tokenize_spans(query):
        if stem in order:
            order[stem].weight += 1
        else:
            order[stem] = Term(stem, query[s:e], 1.0, False)
    return QueryPlan(list(order.values()), [])


@lru_cache(maxsize=1)
def _synonym_rows() -> tuple[tuple[tuple[str, ...], str, tuple[str, ...]], ...]:
    rows = []
    with (config.RESOURCES_DIR / "synonyms.csv").open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            b, fin = tuple(tokenize(r["beginner"])), tuple(tokenize(r["finance"]))
            if b and fin:
                rows.append((b, r["finance"].strip(), fin))
    return tuple(rows)


def _contains(seq: list[str], sub: tuple[str, ...]) -> bool:
    n = len(sub)
    return any(tuple(seq[i:i + n]) == sub for i in range(len(seq) - n + 1))


def plan_synonyms(query: str, weight: float) -> QueryPlan:
    """Plain plan plus finance phrases for every matching beginner phrase (lower weight)."""
    plan = plan_plain(query)
    qtok = tokenize(query)
    have = {t.stem for t in plan.terms}
    for beg, finance, fin in _synonym_rows():
        if not _contains(qtok, beg):
            continue
        added = False
        words = finance.lower().split()
        for stem in fin:
            if stem in have:
                continue
            have.add(stem)
            plan.terms.append(Term(stem, next((w for w in words if tokenize(w) == [stem]), stem), weight, True))
            added = True
        if added and finance not in plan.expanded_terms:
            plan.expanded_terms.append(finance)
    return plan


def plan_rm3(query: str, top_idx: np.ndarray, top_scores: np.ndarray, source: str,
             si: SourceIndex, weight: float) -> QueryPlan:
    """Plain plan plus the best feedback terms from the top plain-ranked docs of one source."""
    plan = plan_plain(query)
    keep = top_scores[:config.RM3_FB_DOCS] > 0
    idx = top_idx[:config.RM3_FB_DOCS][keep]
    sc = top_scores[:config.RM3_FB_DOCS][keep].astype(np.float64)
    if len(idx) == 0:
        return plan
    pd = sc / sc.sum()
    index = si.tuned
    qstems = {t.stem for t in plan.terms}
    wt: dict[str, float] = {}
    docs_with: Counter[str] = Counter()
    forms: dict[str, Counter[str]] = {}
    for i, p in zip(idx, pd):
        rec = si.store.get(int(i))
        # tenk: skip the appended company/ticker tokens so feedback terms come from the passage text
        toks = tokenize(rec["text"]) if source == "tenk" else doc_tokens(source, rec)
        if not toks:
            continue
        tf = Counter(toks)
        for t, c in tf.items():
            wt[t] = wt.get(t, 0.0) + p * c / len(toks)
            docs_with[t] += 1
        for stem, s, e in tokenize_spans(record_text(source, rec)):
            forms.setdefault(stem, Counter())[rec_text_slice(source, rec, s, e)] += 1
    n = index.num_docs
    cands = []
    for t, v in wt.items():
        tid = index.vocab.get(t)
        if tid is None or t in qstems or docs_with[t] < 2 or t.replace(".", "").replace("-", "").isdigit():
            continue
        df = index.df(tid)
        cands.append((v * math.log(1 + (n - df + 0.5) / (df + 0.5)), t))
    cands.sort(key=lambda x: (-x[0], x[1]))
    cands = cands[:config.RM3_FB_TERMS]
    if not cands:
        return plan
    mx = cands[0][0]
    for w, t in cands:
        surf = forms[t].most_common(1)[0][0].lower() if t in forms else t
        plan.terms.append(Term(t, surf, weight * w / mx, True))
    seen: list[str] = []
    for term in plan.terms:
        if term.expanded and term.surface not in seen:
            seen.append(term.surface)
    plan.expanded_terms = seen
    return plan


def rec_text_slice(source: str, rec: dict, s: int, e: int) -> str:
    """Original surface form ``record_text[s:e]``."""
    return record_text(source, rec)[s:e]
