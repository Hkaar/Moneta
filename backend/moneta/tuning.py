"""Parameter tuning on the FiQA *dev* split only (never test, never Moneta-20)."""
from __future__ import annotations

import ir_datasets
import ir_measures
from ir_measures import ScoredDoc, nDCG

from . import config
from .indexes import Bm25Index, Engine, build_bm25
from .text import tokenize

_MEASURE = nDCG @ 10


def _dev():
    ds = ir_datasets.load("beir/fiqa/dev")
    return [(q.query_id, q.text) for q in ds.queries_iter()], list(ds.qrels_iter())


def _ndcg(run: list[ScoredDoc], qrels) -> float:
    return ir_measures.calc_aggregate([_MEASURE], qrels, run)[_MEASURE]


def tune_bm25(fiqa_tokens: list[list[str]], fiqa_ids: list[str]) -> dict:
    """Grid-search (k1, b) by mean FiQA-dev nDCG@10; ties go to the first grid cell."""
    queries, qrels = _dev()
    qtoks = [(qid, tokenize(t)) for qid, t in queries]
    best, grid = None, {}
    for k1 in config.TUNE_K1_GRID:
        for b in config.TUNE_B_GRID:
            idx = Bm25Index(build_bm25(fiqa_tokens, k1, b, None))
            run = []
            for qid, toks in qtoks:
                sc = idx.scores([(idx.vocab[t], 1.0) for t in toks if t in idx.vocab])
                top = sc.argsort()[::-1][:10]
                run += [ScoredDoc(qid, fiqa_ids[i].split(":", 1)[1], float(sc[i])) for i in top if sc[i] > 0]
            v = _ndcg(run, qrels)
            grid[f"{k1},{b}"] = v
            print(f"  k1={k1} b={b} dev nDCG@10={v:.4f}", flush=True)
            if best is None or v > best[0]:
                best = (v, k1, b)
    return {"k1": best[1], "b": best[2], "dev_ndcg10": {"bm25_tuned": best[0]}, "grid": grid}


def tune_expansion(engine: Engine) -> dict:
    """Choose synonym / RM3 weights by FiQA-dev nDCG@10 (ties: smallest weight). Needs the tuned index."""
    from .search import rank_fiqa_dev

    queries, qrels = _dev()
    out: dict = {}
    for method, grid, key in (("synonyms", config.SYN_WEIGHT_GRID, "syn_weight"),
                              ("rm3", config.RM3_WEIGHT_GRID, "rm3_weight")):
        best = None
        for w in sorted(grid):
            run = []
            for qid, text in queries:
                ids = rank_fiqa_dev(text, method, w, 10, engine)
                run += [ScoredDoc(qid, d, float(10 - r)) for r, d in enumerate(ids)]
            v = _ndcg(run, qrels)
            print(f"  {method} weight={w} dev nDCG@10={v:.4f}", flush=True)
            if best is None or v > best[0]:
                best = (v, w)
        out[key] = best[1]
        out[f"dev_{method}"] = best[0]
    return out
