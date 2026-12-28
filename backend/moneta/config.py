"""Central configuration for Moneta: paths, seeds, tunables, and source metadata.

Every tunable number (BM25 grids, expansion weights, RM3 sizes) lives here.
"""
from __future__ import annotations

import json
import os
from pathlib import Path

ROOT = Path(os.environ.get("MONETA_ROOT", Path(__file__).resolve().parents[2]))
DATA_DIR = Path(os.environ.get("MONETA_DATA_DIR", ROOT / "data"))
INDEX_DIR = Path(os.environ.get("MONETA_INDEX_DIR", ROOT / "indexes"))
EVAL_DIR = Path(os.environ.get("MONETA_EVAL_DIR", ROOT / "eval"))
RESOURCES_DIR = ROOT / "backend" / "resources"
TUNED_PARAMS_PATH = RESOURCES_DIR / "tuned_params.json"

WORDS_PATH = RESOURCES_DIR / "words.txt"
SPELL_MIN_COUNT = 20  # rarer words are treated as possible typos (common misspellings occur up to ~15 times)
SPELL_MIN_LEN = 4  # shorter words get too many false matches
SPELL_MIN_TARGET = 100  # only common words are suggested

SEED = 42
SOURCES = ("glossary", "fiqa", "tenk")
METHODS = ("tfidf", "bm25", "bm25_tuned", "synonyms", "rm3")
SERVED_METHODS = ("bm25", "bm25_tuned", "synonyms", "rm3")

K1_DEFAULT, B_DEFAULT = 1.5, 0.75
TUNE_K1_GRID = (0.6, 0.9, 1.2, 1.5, 1.8, 2.1)
TUNE_B_GRID = (0.3, 0.5, 0.75, 0.9)
SYN_WEIGHT_GRID = (0.2, 0.35, 0.5, 0.7)
RM3_WEIGHT_GRID = (0.2, 0.35, 0.5, 0.7)
SYN_WEIGHT_DEFAULT = 0.5
RM3_WEIGHT_DEFAULT = 0.5
RM3_FB_DOCS, RM3_FB_TERMS = 10, 10
DEFAULT_K = 3

ITEM_LABELS = {"1": "Business", "1A": "Risk factors", "7": "MD&A"}
ITEM_ORDER = ("1", "1A", "7")

SOURCE_INFO: dict[str, dict[str, str]] = {
    "glossary": {
        "name": "SEC investing glossary",
        "description": (
            "Plain-language definitions of investing terms, written by the SEC's Office of "
            "Investor Education and Advocacy and published on Investor.gov."
        ),
        "years": "Current online edition",
        "license": "U.S. government work (public domain)",
        "url": "https://www.investor.gov/introduction-investing/investing-basics/glossary",
        "used_as": "The definition panel: one entry per search",
    },
    "fiqa": {
        "name": "FiQA investor Q&A",
        "description": (
            "Questions and answers from the Investment and Personal Finance StackExchange forum, "
            "collected for the FiQA 2018 challenge. We use the version in the BEIR benchmark."
        ),
        "years": "2009–2017",
        "license": "StackExchange posts are CC BY-SA; check FiQA terms before reuse",
        "url": "https://huggingface.co/datasets/BeIR/fiqa",
        "used_as": "Community answers panel and the FiQA evaluation (nDCG@10)",
    },
    "tenk": {
        "name": "10-K annual reports (2020)",
        "description": (
            "Annual reports that US public companies file with the SEC. Each report is split into "
            "passages of about 200 words, labelled with company, ticker and item."
        ),
        "years": "Fiscal year 2020",
        "license": "Public filings on SEC EDGAR",
        "url": "https://www.sec.gov/edgar/search",
        "used_as": "Seen in filings panel and the 10-K evaluation (P@5)",
    },
}


def tuned_params() -> dict:
    """Return tuned BM25/expansion parameters, or defaults with ``tuned=False`` if not yet tuned."""
    if TUNED_PARAMS_PATH.exists():
        p = json.loads(TUNED_PARAMS_PATH.read_text(encoding="utf-8"))
        p["tuned"] = True
        return p
    return {
        "k1": K1_DEFAULT,
        "b": B_DEFAULT,
        "syn_weight": SYN_WEIGHT_DEFAULT,
        "rm3_weight": RM3_WEIGHT_DEFAULT,
        "tuned": False,
    }
