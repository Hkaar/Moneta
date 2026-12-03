"""The only tokenizer in Moneta. Documents and queries both go through here."""
from __future__ import annotations

import re

import Stemmer
from bm25s.stopwords import STOPWORDS_EN_PLUS

STOP = frozenset(STOPWORDS_EN_PLUS)
STEMMER = Stemmer.Stemmer("english")
TOKEN_RE = re.compile(r"[a-z0-9]+(?:[-/.&][a-z0-9]+)*")
_COMPANY_NOISE = frozenset(
    "inc inc. corp corp. corporation co co. company ltd plc holdings group the".split()
)


def _stem(tok: str) -> str:
    return STEMMER.stemWord(tok) if tok.isalpha() else tok


def _lower(text: str) -> str:
    """Lowercase without changing the string length (keeps offsets valid for odd Unicode)."""
    low = text.lower()
    if len(low) == len(text):
        return low
    return "".join(c.lower() if len(c.lower()) == 1 else c for c in text)


def tokenize_spans(text: str) -> list[tuple[str, int, int]]:
    """Tokenize ``text`` returning ``(stem, start, end)`` offsets into the original string."""
    out = []
    for m in TOKEN_RE.finditer(_lower(text)):
        tok = m.group()
        if tok in STOP:
            continue
        out.append((_stem(tok), m.start(), m.end()))
    return out


def tokenize(text: str) -> list[str]:
    """Lowercase, split, drop stopwords, stem purely alphabetic tokens."""
    return [s for s, _, _ in tokenize_spans(text)]


def clean_company(name: str) -> str:
    """Remove corporate suffix words (Inc, Corp, Holdings, ...) from a company name."""
    return " ".join(w for w in name.split() if w.lower() not in _COMPANY_NOISE)


def doc_tokens(source: str, rec: dict) -> list[str]:
    """Exact token list indexed for a record of ``source``."""
    if source == "glossary":
        return (
            tokenize(rec["title"]) * 2
            + tokenize(" ".join(rec.get("aliases") or [])) * 2
            + tokenize(rec["definition"])
        )
    if source == "fiqa":
        return tokenize(rec["text"])
    if source == "tenk":
        return tokenize(rec["text"]) + tokenize(clean_company(rec["company"])) + [rec["ticker"].lower()]
    raise ValueError(f"unknown source: {source}")


def record_text(source: str, rec: dict) -> str:
    """Human-readable text of a record (what the user sees and what snippets are cut from)."""
    if source == "glossary":
        return rec["definition"]
    return rec["text"]
