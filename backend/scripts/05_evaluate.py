"""Runs R1-R5 on FiQA test (set A) and Moneta-20 (set B, if labeled); writes eval/runs and eval/results."""
from __future__ import annotations

import csv
import json
import random
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import ir_datasets
import ir_measures
import numpy as np
from ir_measures import AP, RR, R, ScoredDoc, nDCG, P
from scipy import stats

from moneta import config
from moneta.search import search

RUNS = [
    ("R1", "tfidf", "TF-IDF", "Baseline: term frequency and inverse document frequency"),
    ("R2", "bm25", "BM25", "Standard BM25 ranking with default settings"),
    ("R3", "bm25_tuned", "BM25 tuned", "k1 and b tuned on a validation set"),
    ("R4", "synonyms", "+ synonyms", "Adds query expansion with a finance synonym list"),
    ("R5", "rm3", "+ RM3", "Adds pseudo-relevance feedback (RM3) on top of R3"),
]
FIQA_MEASURES = [nDCG @ 10, AP, RR @ 10, P(rel=1) @ 5, R @ 100]
M20_MEASURES = [nDCG @ 5, P(rel=1) @ 5, RR(rel=1) @ 5]
BEIR_BM25 = 0.236
RES = config.EVAL_DIR / "results"
RUNS_DIR = config.EVAL_DIR / "runs"


def write_run(path: Path, name: str, run: dict[str, list[tuple[str, float]]]) -> None:
    with path.open("w", encoding="utf-8") as f:
        for qid, docs in run.items():
            for rank, (d, s) in enumerate(docs, 1):
                f.write(f"{qid} Q0 {d} {rank} {s:.6f} {name}\n")


def collect(queries: list[tuple[str, str]], method: str, source: str, strip: bool):
    run, exp = {}, {}
    for qid, text in queries:
        r = search(text, method, [source], k=100, snippets=False)
        run[qid] = [(x.id.split(":", 1)[1] if strip else x.id, x.score) for x in r.panels[source]]
        exp[qid] = r.expanded_terms
    return run, exp


def score(run, qrels, measures):
    sd = [ScoredDoc(q, d, s) for q, docs in run.items() for d, s in docs]
    agg = ir_measures.calc_aggregate(measures, qrels, sd)
    per: dict[str, dict] = {}
    for m in ir_measures.iter_calc(measures, qrels, sd):
        per.setdefault(m.query_id, {})[str(m.measure)] = m.value
    qids = sorted({q.query_id for q in qrels})
    for q in qids:
        per.setdefault(q, {})
        for m in measures:
            per[q].setdefault(str(m), 0.0)
    return {str(k): v for k, v in agg.items()}, per


def evaluate_set(tag: str, queries, qtext, qrels, measures, source, strip, primary):
    results, per_all, exps, runs = {}, {}, {}, {}
    for rid, method, *_ in RUNS:
        print(f"[{tag}] {rid} {method}", flush=True)
        run, exp = collect(queries, method, source, strip)
        write_run(RUNS_DIR / f"{rid}_{tag}.run", rid, run)
        agg, per = score(run, qrels, measures)
        results[rid], per_all[rid], exps[rid] = agg, per, exp
    sig, errors = [], []
    qids = sorted(per_all["R3"])
    base = np.array([per_all["R3"][q][primary] for q in qids])
    for rid in ("R4", "R5"):
        cur = np.array([per_all[rid][q][primary] for q in qids])
        d = cur - base
        sd = d.std(ddof=1) if len(d) > 1 else 0.0
        if np.allclose(d, 0):
            t, p = float("nan"), 1.0
        else:
            t, p = stats.ttest_rel(cur, base)
        sig.append({"set": tag, "run": rid, "vs": "R3", "metric": primary, "mean_diff": d.mean(),
                    "dz": d.mean() / sd if sd else 0.0, "t": t, "p": p, "significant": bool(p < 0.05)})
        order = np.argsort(d)
        picks = [("worse", i) for i in order[:3]] + [("better", i) for i in order[::-1][:3]]
        for kind, i in picks:
            q = qids[i]
            errors.append((tag, rid, kind, q, qtext[q], base[i], cur[i], d[i], exps[rid][q]))
    return results, per_all, sig, errors


def main() -> None:
    random.seed(config.SEED)
    np.random.seed(config.SEED)
    RES.mkdir(parents=True, exist_ok=True)
    RUNS_DIR.mkdir(parents=True, exist_ok=True)

    ds = ir_datasets.load("beir/fiqa/test")
    fq = [(q.query_id, q.text) for q in ds.queries_iter()]
    res_a, per_a, sig_a, err_a = evaluate_set("fiqa", fq, dict(fq), list(ds.qrels_iter()), FIQA_MEASURES,
                                              "fiqa", True, str(nDCG @ 10))
    diff = res_a["R2"][str(nDCG @ 10)] - BEIR_BM25
    print(f"sanity: R2 FiQA nDCG@10 = {res_a['R2'][str(nDCG @ 10)]:.4f} vs BEIR BM25 {BEIR_BM25}")
    if abs(diff) > 0.03:
        print(f"WARNING: |diff| = {abs(diff):.3f} > 0.03")

    res_b = per_b = None
    sig_b, err_b = [], []
    qrels_path = config.EVAL_DIR / "qrels" / "moneta20.qrels"
    with (config.RESOURCES_DIR / "test_queries.csv").open(newline="", encoding="utf-8") as f:
        tq = list(csv.DictReader(f))
    if qrels_path.exists():
        qrels = list(ir_measures.read_trec_qrels(str(qrels_path)))
        queries = [(q["qid"], q["query"]) for q in tq]
        res_b, per_b, sig_b, err_b = evaluate_set("moneta20", queries, dict(queries), qrels, M20_MEASURES,
                                                  "tenk", False, str(nDCG @ 5))
    else:
        print("Moneta-20 labels missing; skipping set B")

    # results.csv / results.md
    rows = [(rid, "fiqa", m, v) for rid, d in res_a.items() for m, v in d.items()]
    if res_b:
        rows += [(rid, "moneta20", m, v) for rid, d in res_b.items() for m, v in d.items()]
    with (RES / "results.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.writer(f)
        w.writerow(["run", "set", "metric", "value"])
        w.writerows([(r, s, m, f"{v:.4f}") for r, s, m, v in rows])
    lines = []
    for tag, res in (("FiQA test", res_a), ("Moneta-20", res_b)):
        if not res:
            continue
        ms = list(next(iter(res.values())))
        lines += [f"### {tag}", "", "| run | " + " | ".join(ms) + " |", "|---|" + "---|" * len(ms)]
        lines += [f"| {rid} | " + " | ".join(f"{res[rid][m]:.4f}" for m in ms) + " |" for rid, *_ in RUNS]
        lines.append("")
    (RES / "results.md").write_text("\n".join(lines), encoding="utf-8")

    sig = sig_a + sig_b
    with (RES / "significance.csv").open("w", newline="", encoding="utf-8") as f:
        w = csv.DictWriter(f, fieldnames=list(sig[0]))
        w.writeheader()
        w.writerows(sig)
    for tag, per in (("fiqa", per_a), ("moneta20", per_b)):
        if not per:
            continue
        ms = list(next(iter(per["R1"].values())))
        with (RES / f"per_query_{tag}.csv").open("w", newline="", encoding="utf-8") as f:
            w = csv.writer(f)
            w.writerow(["qid"] + [f"{rid}:{m}" for rid, *_ in RUNS for m in ms])
            for q in sorted(per["R1"]):
                w.writerow([q] + [f"{per[rid][q][m]:.4f}" for rid, *_ in RUNS for m in ms])

    md = ["# Error analysis", "", "Largest per-query changes vs R3 (nDCG@10 for FiQA, nDCG@5 for Moneta-20).", ""]
    for tag, rid, kind, q, text, b, c, d, exp in err_a + err_b:
        md.append(f"- [{tag}] {rid} {kind}: {q} \"{text[:90]}\" R3={b:.3f} {rid}={c:.3f} delta={d:+.3f} "
                  f"expanded={exp}")
    (RES / "error_analysis.md").write_text("\n".join(md) + "\n", encoding="utf-8")

    labels = config.EVAL_DIR / "labels" / "moneta20_labels.csv"
    if labels.exists():
        from statsmodels.stats.inter_rater import aggregate_raters, fleiss_kappa
        shared = {q["qid"] for q in tq if q["judges"] == "abc"}
        with labels.open(newline="", encoding="utf-8") as f:
            data = [[int(r["judge_a"]), int(r["judge_b"]), int(r["judge_c"])] for r in csv.DictReader(f)
                    if r["qid"] in shared and all(r[c].strip() for c in ("judge_a", "judge_b", "judge_c"))]
        if data:
            table, _ = aggregate_raters(np.array(data))
            (RES / "kappa.txt").write_text(f"Fleiss' kappa = {fleiss_kappa(table):.4f} over {len(data)} items\n", encoding="utf-8")

    best = lambda res, m: max(res, key=lambda r: res[r][m])  # noqa: E731
    summary = {"runs": [], "test_queries": len(tq) if res_b else None}
    for rid, method, label, desc in RUNS:
        summary["runs"].append({
            "run": rid, "method": method, "label": label, "description": desc,
            "ndcg10_fiqa": round(res_a[rid][str(nDCG @ 10)], 4),
            "p5_tenk": round(res_b[rid][str(P(rel=1) @ 5)], 4) if res_b else None,
        })
    (RES / "summary.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print((RES / "results.md").read_text(encoding="utf-8"))
    print("best FiQA nDCG@10:", best(res_a, str(nDCG @ 10)))


if __name__ == "__main__":
    main()
