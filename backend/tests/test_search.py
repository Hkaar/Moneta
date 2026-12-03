import numpy as np
import pytest

from moneta import config
from moneta.expand import plan_rm3, plan_synonyms
from moneta.indexes import get_engine
from moneta.search import Filters, build_plan, search
from moneta.text import tokenize


def test_weighted_scores_match_bm25s(tiny_engine):
    idx = get_engine().sources["fiqa"].tuned
    toks = [t for t in tokenize("dividend stock shareholders") if t in idx.vocab]
    ids = [idx.vocab[t] for t in toks]
    ref = idx.bm25.get_scores_from_ids(ids)
    np.testing.assert_allclose(idx.scores([(i, 1.0) for i in ids]), ref, rtol=1e-5)


def test_results_sorted_deterministic_and_totals(tiny_engine):
    a = search("company stock dividend", "bm25_tuned", k=2)
    b = search("company stock dividend", "bm25_tuned", k=2)
    for s in config.SOURCES:
        scores = [r.score for r in a.panels[s]]
        assert scores == sorted(scores, reverse=True)
        assert a.totals[s] >= len(a.panels[s])
        assert [r.id for r in a.panels[s]] == [r.id for r in b.panels[s]]


def test_synonyms_find_repurchase_docs_and_weight_expanded_terms(tiny_engine):
    plain = search("buyback", "bm25_tuned", ["tenk"], k=5)
    syn = search("buyback", "synonyms", ["tenk"], k=5)
    assert "tenk:320193_2020_7_0" not in [r.id for r in plain.panels["tenk"]]
    assert "tenk:320193_2020_7_0" in [r.id for r in syn.panels["tenk"]]
    assert syn.expanded_terms == ["share repurchase"]
    eng = get_engine()
    si = eng.sources["tenk"]
    plan = plan_synonyms("buyback", 0.5)
    exp = [t for t in plan.terms if t.expanded][0]
    i = si.store.index_of("tenk:320193_2020_7_0")
    base = float(si.tuned.scores([(si.tuned.vocab[exp.stem], 1.0)])[i])
    assert abs(float(si.tuned.scores([(si.tuned.vocab[exp.stem], exp.weight)])[i]) - 0.5 * base) < 1e-5


def test_rm3_adds_only_new_terms_within_budget(tiny_engine):
    plan = build_plan(get_engine(), "tenk", "repurchase", "rm3")
    qstems = {t.stem for t in plan.terms if not t.expanded}
    added = [t for t in plan.terms if t.expanded]
    assert len(added) <= config.RM3_FB_TERMS
    assert not qstems & {t.stem for t in added}


def test_tenk_filters(tiny_engine):
    base = search("company", "bm25_tuned", ["tenk"], k=10)
    f = search("company", "bm25_tuned", ["tenk"], k=10, filters=Filters(items=("7",)))
    assert f.panels["tenk"] and all(r.meta["item"] == "7" for r in f.panels["tenk"])
    assert f.totals["tenk"] < base.totals["tenk"]
    g = search("competition", "bm25_tuned", ["tenk"], k=10, filters=Filters(company="msft"))
    assert g.panels["tenk"] and all(r.meta["ticker"] == "MSFT" for r in g.panels["tenk"])


def test_empty_plan_and_bad_args(tiny_engine):
    r = search("the of and", "bm25_tuned")
    assert all(not p for p in r.panels.values()) and set(r.totals.values()) == {0}
    import pytest
    with pytest.raises(ValueError):
        search("x", "nope")
    with pytest.raises(ValueError):
        search("x", "bm25", ["web"])


def test_tfidf_runs(tiny_engine):
    r = search("dividend", "tfidf", ["fiqa"], k=3, snippets=False)
    assert r.panels["fiqa"][0].id == "fiqa:101"


@pytest.mark.parametrize("method", config.METHODS)
@pytest.mark.parametrize("filters", [None, Filters(items=("7",))])
def test_offset_window_equals_slice_of_longer_ranking(tiny_engine, method, filters):
    q = "company repurchase stock dividend inflation"
    full = search(q, method, k=4, filters=filters, snippets=False)
    page = search(q, method, k=2, offset=2, filters=filters, snippets=False)
    assert page.offset == 2 and page.totals == full.totals
    for s in config.SOURCES:
        assert [(r.id, r.score) for r in page.panels[s]] == [(r.id, r.score) for r in full.panels[s][2:4]]


def test_negative_offset_rejected(tiny_engine):
    with pytest.raises(ValueError):
        search("stock", "bm25", offset=-1)
