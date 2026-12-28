"""Build document stores, bm25s indexes (default + tuned), TF-IDF, and tuned parameters."""
from __future__ import annotations

import argparse
import json
import shutil
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from moneta import config
from moneta.indexes import build_bm25, load_all, reset_engine, tokens_for, write_store
from moneta.spell import write_words
from moneta.tfidf import build_tfidf
from moneta.tuning import tune_bm25, tune_expansion

PROC = config.DATA_DIR / "processed"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true", help="rebuild everything, retune")
    ap.add_argument("--skip-tune", action="store_true", help="use existing tuned_params.json or defaults")
    args = ap.parse_args()
    stats = json.loads((PROC / "stats.json").read_text(encoding="utf-8"))
    if args.force:
        config.TUNED_PARAMS_PATH.unlink(missing_ok=True)
        shutil.rmtree(config.INDEX_DIR, ignore_errors=True)

    recs, toks = {}, {}
    for s in config.SOURCES:
        sd = config.INDEX_DIR / s
        extra = {}
        if s == "glossary":
            extra["snapshot"] = json.loads((PROC / "glossary_meta.json").read_text(encoding="utf-8"))["snapshot"]
        if s == "fiqa":
            extra["test_queries"] = stats["fiqa_test_queries"]
        print(f"[{s}] store + default index", flush=True)
        recs[s] = write_store(s, PROC / f"{s}.jsonl", sd, extra)
        toks[s] = tokens_for(s, recs[s])
        build_bm25(toks[s], config.K1_DEFAULT, config.B_DEFAULT, sd / "default")

    print(f"spelling word list: {write_words(recs, config.WORDS_PATH):,} words", flush=True)

    params = None
    if config.TUNED_PARAMS_PATH.exists():
        params = json.loads(config.TUNED_PARAMS_PATH.read_text(encoding="utf-8"))
    elif not args.skip_tune:
        print("tuning k1/b on FiQA dev", flush=True)
        t = tune_bm25(toks["fiqa"], [r["id"] for r in recs["fiqa"]])
        params = {"k1": t["k1"], "b": t["b"], "syn_weight": config.SYN_WEIGHT_DEFAULT,
                  "rm3_weight": config.RM3_WEIGHT_DEFAULT, "dev_ndcg10": t["dev_ndcg10"]}
        print("best (k1, b):", t["k1"], t["b"], t["dev_ndcg10"], flush=True)
        config.TUNED_PARAMS_PATH.write_text(json.dumps(params, indent=2), encoding="utf-8")
    k1, b = (params["k1"], params["b"]) if params else (config.K1_DEFAULT, config.B_DEFAULT)

    for s in config.SOURCES:
        sd = config.INDEX_DIR / s
        print(f"[{s}] tuned index (k1={k1}, b={b}) + tfidf", flush=True)
        build_bm25(toks[s], k1, b, sd / "tuned")
        build_tfidf(toks[s], sd)

    if params is not None and "synonyms" not in params.get("dev_ndcg10", {}) and not args.skip_tune:
        reset_engine()
        print("tuning expansion weights on FiQA dev", flush=True)
        e = tune_expansion(load_all())
        params["syn_weight"], params["rm3_weight"] = e["syn_weight"], e["rm3_weight"]
        params["dev_ndcg10"].update({"synonyms": e["dev_synonyms"], "rm3": e["dev_rm3"]})
        config.TUNED_PARAMS_PATH.write_text(json.dumps(params, indent=2), encoding="utf-8")
        print("expansion weights:", e, flush=True)

    for p in sorted(config.INDEX_DIR.glob("*/*")):
        size = sum(f.stat().st_size for f in p.rglob("*") if f.is_file()) if p.is_dir() else p.stat().st_size
        print(f"{size / (1 << 20):6.1f}M\t{p}")


if __name__ == "__main__":
    main()
