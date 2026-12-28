"""'Did you mean' suggestions for misspelled queries. They never change what is searched.

The word list is every word seen at least ``SPELL_MIN_COUNT`` times in the three collections,
plus every word of a glossary title or alias, of ``synonyms.csv`` and of ``finance_terms.txt``.
A query word outside it is matched against words one edit away (insert, delete, replace or
swap) that have at least ``SPELL_MIN_TARGET`` uses; the most frequent one wins.
"""
from __future__ import annotations

import csv
from collections import Counter
from functools import lru_cache
from pathlib import Path
from string import ascii_lowercase

from . import config
from .text import STOP, tokenize, tokenize_spans

_STOP_COUNT = 1 << 62  # stopwords are not counted in the corpora; prefer them when they match


def write_words(records: dict[str, list[dict]], path: Path) -> int:
    """Write ``word count`` lines for the words of all sources; return how many were kept."""
    counts: Counter[str] = Counter()
    terms = [(config.RESOURCES_DIR / "finance_terms.txt").read_text(encoding="utf-8")]
    for source, recs in records.items():
        for r in recs:
            if source == "glossary":
                terms += [r["title"], *(r.get("aliases") or [])]
                texts = (r["title"], r["definition"], *(r.get("aliases") or []))
            elif source == "tenk":
                texts = (r["text"], r["company"], r["ticker"])
            else:
                texts = (r["text"],)
            for text in texts:
                counts.update(w for _, a, b in tokenize_spans(text) if (w := text[a:b].lower()).isalpha())
    words = {w: n for w, n in counts.items() if n >= config.SPELL_MIN_COUNT}
    with (config.RESOURCES_DIR / "synonyms.csv").open(encoding="utf-8", newline="") as f:
        terms += [f"{row['beginner']} {row['finance']}" for row in csv.DictReader(f)]
    for text in terms:
        for _, a, b in tokenize_spans(text):
            for w in text[a:b].lower().split("-"):  # "robo-adviser" keeps "robo" and "adviser"
                if w.isalpha():
                    words.setdefault(w, config.SPELL_MIN_COUNT)
    path.write_text("".join(f"{w} {n}\n" for w, n in sorted(words.items())), encoding="utf-8")
    return len(words)


@lru_cache(maxsize=1)
def load_words(path: Path) -> tuple[dict[str, int], frozenset[str]]:
    """``(word -> count, stems of those words)``; cached, so the API reads the file once."""
    words = {w: int(n) for w, n in (line.split() for line in path.read_text(encoding="utf-8").splitlines())}
    stems = frozenset(s for w in words for s in tokenize(w))
    words.update(dict.fromkeys(STOP, _STOP_COUNT))
    return words, stems


def _edits(word: str) -> set[str]:
    splits = [(word[:i], word[i:]) for i in range(len(word) + 1)]
    return (
        {a + b[1:] for a, b in splits if b}
        | {a + b[1] + b[0] + b[2:] for a, b in splits if len(b) > 1}
        | {a + c + b[1:] for a, b in splits if b for c in ascii_lowercase}
        | {a + c + b for a, b in splits for c in ascii_lowercase}
    )


def suggest(query: str) -> str | None:
    """``query`` with its misspelled words corrected, or None when there is nothing to suggest."""
    words, stems = load_words(config.WORDS_PATH)
    out, end = [], 0
    for stem, a, b in tokenize_spans(query):
        word = query[a:b].lower()
        if len(word) < config.SPELL_MIN_LEN or not word.isalpha() or word in words or stem in stems:
            continue
        candidates = [w for w in _edits(word) if words.get(w, 0) >= config.SPELL_MIN_TARGET]
        if not candidates:
            continue
        out += [query[end:a], max(candidates, key=lambda w: (words[w], w))]
        end = b
    return "".join(out) + query[end:] if out else None
