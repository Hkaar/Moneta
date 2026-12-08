"""Prepare processed JSONL: glossary, FiQA, 10-K passages, plus stats."""
from __future__ import annotations

import argparse
import csv
import datetime as dt
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from moneta.config import DATA_DIR, ITEM_ORDER, RESOURCES_DIR

RAW = DATA_DIR / "raw"
OUT = DATA_DIR / "processed"
SPANISH_CHARS = set("áéíóúñ¿¡")
SPANISH_WORDS = {"de", "la", "el", "los", "las", "que", "para", "con", "una", "por", "del", "se"}
WINDOW, STRIDE = 175, 145


def write_jsonl(path: Path, rows) -> int:
    n = 0
    with path.open("w", encoding="utf-8") as f:
        for r in rows:
            f.write(json.dumps(r, ensure_ascii=False) + "\n")
            n += 1
    return n


def is_spanish(title: str, definition: str) -> bool:
    if SPANISH_CHARS & set((title + definition).lower()):
        return True
    words = re.findall(r"[a-záéíóúñ]+", definition.lower())
    return sum(w in SPANISH_WORDS for w in words) >= 3


def prep_glossary() -> int:
    rows = []
    for line in (RAW / "glossary_raw.jsonl").open(encoding="utf-8"):
        r = json.loads(line)
        if not r["definition"].strip() or is_spanish(r["title"], r["definition"]):
            continue
        rows.append({"id": f"glossary:{r['slug']}", "slug": r["slug"], "title": r["title"],
                     "aliases": r["aliases"], "definition": r["definition"]})
    (OUT / "glossary_meta.json").write_text(json.dumps({"snapshot": dt.date.today().isoformat()}), encoding="utf-8")
    return write_jsonl(OUT / "glossary.jsonl", rows)


def prep_fiqa() -> tuple[int, int]:
    import ir_datasets

    question: dict[str, str] = {}
    for split in ("train", "dev", "test"):
        ds = ir_datasets.load(f"beir/fiqa/{split}")
        qtext = {q.query_id: q.text for q in ds.queries_iter()}
        for qr in ds.qrels_iter():
            if qr.relevance > 0:
                question.setdefault(qr.doc_id, qtext[qr.query_id])
    docs = ir_datasets.load("beir/fiqa")
    n = write_jsonl(OUT / "fiqa.jsonl", (
        {"id": f"fiqa:{d.doc_id}", "doc_id": d.doc_id, "text": d.text, "question": question.get(d.doc_id)}
        for d in docs.docs_iter()))
    nq = sum(1 for _ in ir_datasets.load("beir/fiqa/test").queries_iter())
    return n, nq


def passages(words: list[str]) -> list[str]:
    """175-word windows with stride 145. The last window always ends at the final word, so a
    trailing window fully contained in its predecessor (<=30 new words) can never be emitted."""
    out, i = [], 0
    while True:
        out.append(" ".join(words[i:i + WINDOW]))
        if i + WINDOW >= len(words):
            return out
        i += STRIDE


def prep_tenk() -> tuple[int, int]:
    meta = {}
    with (RESOURCES_DIR / "sp500_ciks.csv").open(newline="", encoding="utf-8") as f:
        for r in csv.DictReader(f):
            meta[int(r["cik"])] = (r["ticker"], r["name"])
    sec = {}
    p = RAW / "sec_company_tickers.json"
    if p.exists():
        sec = {int(v["cik_str"]): (v["ticker"], v["title"]) for v in json.loads(p.read_text(encoding="utf-8")).values()}
    with (RAW / "edgar_2020_sp500.jsonl").open(encoding="utf-8") as f:
        filings = [json.loads(l) for l in f]
    filings.sort(key=lambda r: r["cik"])
    companies = set()

    def gen():
        for fl in filings:
            cik = int(fl["cik"])
            ticker, name = meta.get(cik) or sec.get(cik) or ("", str(cik))
            if not ticker:
                ticker = sec.get(cik, ("", ""))[0]
            if not ticker:
                continue
            for item in ITEM_ORDER:
                words = " ".join((fl.get(f"section_{item}") or "").split()).split(" ")
                words = [w for w in words if w]
                if len(words) < 50:
                    continue
                ps = passages(words)
                for n, text in enumerate(ps):
                    companies.add(cik)
                    yield {"id": f"tenk:{cik}_{int(fl['year'])}_{item}_{n}", "cik": cik, "ticker": ticker,
                           "company": name, "year": int(fl["year"]), "item": item, "passage": n,
                           "passage_count": len(ps), "text": text}

    n = write_jsonl(OUT / "tenk.jsonl", gen())
    return n, len(companies)


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    args = ap.parse_args()
    OUT.mkdir(parents=True, exist_ok=True)
    stats_p = OUT / "stats.json"
    stats = json.loads(stats_p.read_text(encoding="utf-8")) if stats_p.exists() else {}
    if args.force or not (OUT / "glossary.jsonl").exists():
        stats["glossary"] = prep_glossary()
    if args.force or not (OUT / "fiqa.jsonl").exists():
        stats["fiqa"], stats["fiqa_test_queries"] = prep_fiqa()
    if args.force or not (OUT / "tenk.jsonl").exists():
        stats["tenk_passages"], stats["tenk_companies"] = prep_tenk()
    stats_p.write_text(json.dumps(stats, indent=2), encoding="utf-8")
    print(stats)


if __name__ == "__main__":
    main()
