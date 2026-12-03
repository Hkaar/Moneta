"""HTML snippets with <mark> highlights. Everything except <mark> is escaped."""
from __future__ import annotations

import html
import re
from bisect import bisect_right

from .text import tokenize_spans

_WORD = re.compile(r"\S+")


def _merge(matches: list[tuple[int, int]], text: str) -> list[tuple[int, int]]:
    out: list[tuple[int, int]] = []
    for s, e in matches:
        if out and not text[out[-1][1]:s].strip():
            out[-1] = (out[-1][0], e)
        else:
            out.append((s, e))
    return out


def _render(text: str, lo: int, hi: int, marks: list[tuple[int, int]]) -> str:
    parts, pos = [], lo
    for s, e in marks:
        if e <= lo or s >= hi:
            continue
        s, e = max(s, lo), min(e, hi)
        parts.append(html.escape(text[pos:s]))
        parts.append("<mark>" + html.escape(text[s:e]) + "</mark>")
        pos = e
    parts.append(html.escape(text[pos:hi]))
    return "".join(parts)


def _matches(text: str, stems: set[str]) -> list[tuple[str, int, int]]:
    return [m for m in tokenize_spans(text) if m[0] in stems]


def make_snippet(text: str, query_stems: set[str], max_words: int) -> str:
    """Best ``max_words`` window (most distinct matched stems, first on ties), with merged marks."""
    words = [(m.start(), m.end()) for m in _WORD.finditer(text)]
    nw = len(words)
    if nw == 0:
        return ""
    ms = _matches(text, query_stems)
    starts = [w[0] for w in words]
    last = max(0, nw - max_words)
    best_c, best_n = 0, -1
    if ms:
        widx = [(bisect_right(starts, s) - 1, stem) for stem, s, _ in ms]
        cands = sorted({0} | {min(max(0, wi - 8), last) for wi, _ in widx})
        for c in cands:
            n = len({stem for wi, stem in widx if c <= wi < c + max_words})
            if n > best_n:
                best_c, best_n = c, n
    end_w = min(nw, best_c + max_words)
    lo, hi = words[best_c][0], words[end_w - 1][1]
    marks = _merge([(s, e) for _, s, e in ms], text)
    body = _render(text, lo, hi, marks)
    return ("… " if best_c > 0 else "") + body + (" …" if end_w < nw else "")


def highlight_full(text: str, query_stems: set[str]) -> str:
    """Whole text as HTML paragraphs (split on blank lines), original query terms marked."""
    marks = _merge([(s, e) for _, s, e in _matches(text, query_stems)], text)
    paras, pos = [], 0
    for m in re.finditer(r"\n\s*\n", text):
        paras.append((pos, m.start()))
        pos = m.end()
    paras.append((pos, len(text)))
    out = []
    for lo, hi in paras:
        if lo == hi:
            continue
        out.append("<p>" + _render(text, lo, hi, marks).replace("\n", "<br>") + "</p>")
    return "".join(out)
