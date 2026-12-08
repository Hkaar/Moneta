"""Moneta-20 labeling pool, and the converter from the labeled sheet to qrels.

``04_make_pools.py``                      -> eval/labels/moneta20_pool.csv (refuses to overwrite without --force)
``04_make_pools.py --to-qrels [FILE]``    -> eval/qrels/moneta20.qrels (the only code allowed to write eval/qrels/)
"""
from __future__ import annotations

import argparse
import csv
import hashlib
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from moneta import config
from moneta.indexes import get_engine
from moneta.search import search

LABELS = config.EVAL_DIR / "labels"
POOL = LABELS / "moneta20_pool.csv"
HEADER = ["qid", "query", "passage_id", "text", "judge_a", "judge_b", "judge_c", "final"]


def make_pool(force: bool) -> None:
    if POOL.exists() and not force:
        raise SystemExit(f"{POOL} exists; refusing to overwrite labels (use --force)")
    LABELS.mkdir(parents=True, exist_ok=True)
    store = get_engine().sources["tenk"].store
    with (config.RESOURCES_DIR / "test_queries.csv").open(newline="", encoding="utf-8") as f:
        queries = list(csv.DictReader(f))
    rows = []
    for q in queries:
        pool: set[str] = set()
        for method in config.METHODS:
            pool |= {r.id for r in search(q["query"], method, ["tenk"], k=5, snippets=False).panels["tenk"]}
        for pid in sorted(pool, key=lambda p: hashlib.sha1((q["qid"] + p).encode()).hexdigest()):
            rows.append([q["qid"], q["query"], pid, store.get(store.index_of(pid))["text"], "", "", "", ""])
    with POOL.open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(HEADER)
        w.writerows(rows)
    print(f"wrote {POOL}: {len(rows)} rows for {len(queries)} queries")


def to_qrels(src: Path) -> None:
    with src.open(newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    missing = [(r["qid"], r["passage_id"]) for r in rows if r["final"].strip() not in ("0", "1", "2")]
    if missing:
        print("final must be an integer 0-2 for every row; missing:", file=sys.stderr)
        for qid, pid in missing:
            print(f"{qid},{pid}", file=sys.stderr)
        raise SystemExit(1)
    out = config.EVAL_DIR / "qrels" / "moneta20.qrels"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("".join(f"{r['qid']} 0 {r['passage_id']} {int(r['final'])}\n" for r in rows), encoding="utf-8")
    print(f"wrote {out}: {len(rows)} judgments")


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true")
    ap.add_argument("--to-qrels", nargs="?", const=str(LABELS / "moneta20_labels.csv"), metavar="INPUT.csv")
    args = ap.parse_args()
    if args.to_qrels:
        to_qrels(Path(args.to_qrels))
    else:
        make_pool(args.force)


if __name__ == "__main__":
    main()
