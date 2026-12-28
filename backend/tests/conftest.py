"""Shared fixtures: a tiny three-source index built with the real build functions."""
from __future__ import annotations

import json

import pytest

from moneta import config
from moneta.indexes import build_bm25, reset_engine, tokens_for, write_store
from moneta.tfidf import build_tfidf

GLOSSARY = [
    ("dividend", "Dividend", "A payment a company makes to shareholders out of its profits."),
    ("stock-buyback", "Share repurchase", "A share repurchase, also called a buyback, is when a company buys its own shares."),
    ("inflation", "Inflation", "Inflation is the rise in prices of goods and services over time."),
    ("etf", "Exchange-traded fund", "An exchange-traded fund holds a basket of securities and trades on an exchange."),
]
FIQA = [
    "Companies buy back stock when they think the shares are undervalued and have spare cash.",
    "A dividend is paid quarterly to shareholders who own the stock before the ex-dividend date.",
    "Inflation erodes the value of cash, so many investors prefer stocks or real assets.",
    "An index fund tracks a market index and charges very low fees compared with active funds.",
]
TENK = [
    ("320193", "AAPL", "Apple Inc.", "1", "The Company designs, manufactures and markets smartphones and personal computers. Competition is intense."),
    ("320193", "AAPL", "Apple Inc.", "7", "During the year the Company repurchased shares of its common stock under its share repurchase program. Net sales rose."),
    ("320193", "AAPL", "Apple Inc.", "7", "Inflation increased our costs and the Company repurchased additional shares. Liquidity remains strong."),
    ("789019", "MSFT", "Microsoft Corporation", "1A", "Cybersecurity incidents could harm our business. Competition from cloud providers is increasing quickly."),
]


@pytest.fixture(scope="session")
def tiny_engine(tmp_path_factory):
    root = tmp_path_factory.mktemp("moneta")
    proc = root / "processed"
    proc.mkdir()
    rows = {
        "glossary": [{"id": f"glossary:{s}", "slug": s, "title": t, "aliases": [], "definition": d} for s, t, d in GLOSSARY],
        "fiqa": [{"id": f"fiqa:{100 + i}", "doc_id": str(100 + i), "text": t, "question": f"question {i}"} for i, t in enumerate(FIQA)],
        "tenk": [],
    }
    count: dict[tuple, int] = {}
    for cik, tic, name, item, text in TENK:
        n = count.get((cik, item), 0)
        count[(cik, item)] = n + 1
        rows["tenk"].append({"id": f"tenk:{cik}_2020_{item}_{n}", "cik": int(cik), "ticker": tic, "company": name,
                             "year": 2020, "item": item, "passage": n, "passage_count": 0, "text": text})
    for r in rows["tenk"]:
        r["passage_count"] = count[(str(r["cik"]), r["item"])]
    old_dir, old_params, old_words = config.INDEX_DIR, config.TUNED_PARAMS_PATH, config.WORDS_PATH
    config.WORDS_PATH = root / "words.txt"
    config.WORDS_PATH.write_text("companies 400\ndividend 300\nrobot 200\nshare 200\nstock 500\nstrange 99\n", encoding="utf-8")
    config.INDEX_DIR = root / "indexes"
    config.TUNED_PARAMS_PATH = root / "no_tuned_params.json"
    for s, rs in rows.items():
        p = proc / f"{s}.jsonl"
        p.write_text("".join(json.dumps(r) + "\n" for r in rs), encoding="utf-8")
        sd = config.INDEX_DIR / s
        recs = write_store(s, p, sd, {"test_queries": 4} if s == "fiqa" else {})
        toks = tokens_for(s, recs)
        build_bm25(toks, config.K1_DEFAULT, config.B_DEFAULT, sd / "default")
        build_bm25(toks, 1.2, 0.75, sd / "tuned")
        build_tfidf(toks, sd)
    reset_engine()
    yield config.INDEX_DIR
    reset_engine()
    config.INDEX_DIR, config.TUNED_PARAMS_PATH, config.WORDS_PATH = old_dir, old_params, old_words
