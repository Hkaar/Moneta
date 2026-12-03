import pytest

from moneta.explain import explain
from moneta.indexes import get_engine
from moneta.search import search


@pytest.mark.parametrize("method", ["bm25", "bm25_tuned", "synonyms", "rm3"])
def test_explain_sums_to_search_score(tiny_engine, method):
    q = "buyback repurchase shares"
    top = search(q, method, ["tenk"], k=1).panels["tenk"][0]
    ex = explain(get_engine(), "tenk", top.id, q, method)
    assert abs(sum(r["score"] for r in ex["explain"]) - ex["total_score"]) < 1e-4
    assert abs(ex["total_score"] - top.score) < 1e-4
    assert abs(sum(r["score_share"] for r in ex["explain"]) - 1) < 1e-6


def test_tfidf_not_served(tiny_engine):
    with pytest.raises(ValueError):
        explain(get_engine(), "fiqa", "fiqa:100", "dividend", "tfidf")
