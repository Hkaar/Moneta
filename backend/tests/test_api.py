import pytest
from fastapi.testclient import TestClient


@pytest.fixture()
def client(tiny_engine):
    from api.main import app
    with TestClient(app) as c:
        yield c


def test_search_contract(client):
    r = client.get("/search", params={"q": "why do companies buy back stock", "method": "rm3"})
    assert r.status_code == 200
    j = r.json()
    assert set(j) == {"query", "method", "expanded_terms", "took_ms", "totals", "panels", "offset", "did_you_mean"}
    assert list(j["panels"]) == ["glossary", "fiqa", "tenk"]
    assert set(j["panels"]["tenk"][0]) == {"id", "title", "snippet_html", "score", "meta"}


def test_validation(client):
    assert client.get("/search", params={"q": "x", "method": "tfidf"}).status_code == 422
    assert client.get("/search", params={"q": ""}).status_code == 422
    assert client.get("/search", params={"q": "  "}).status_code == 422
    assert client.get("/search", params={"q": "x", "sources": "web"}).status_code == 422
    assert client.get("/search", params={"q": "x", "items": "5"}).status_code == 422


def test_did_you_mean_suggests_without_changing_the_search(client):
    ask = lambda q: client.get("/search", params={"q": q}).json()
    j = ask("What is a Dividnd?")
    assert j["did_you_mean"] == "What is a dividend?" and j["query"] == "What is a Dividnd?"
    assert j["totals"] == {"glossary": 0, "fiqa": 0, "tenk": 0}
    assert ask("compaines buy stcok")["did_you_mean"] == "companies buy stock"
    # correct words, unlisted inflections, short words, non-words and hopeless typos are left alone
    for q in ("dividend stock", "dividends shares", "stk", "10-k p/e", "qzxvwk"):
        assert ask(q)["did_you_mean"] is None, q


def test_word_list_keeps_rare_glossary_and_finance_terms(tmp_path, monkeypatch):
    from moneta import config, spell
    records = {"glossary": [{"title": "Robo-Adviser", "definition": "Online advice."}],
               "fiqa": [{"text": "robot scaling " * config.SPELL_MIN_TARGET}], "tenk": []}
    monkeypatch.setattr(config, "WORDS_PATH", tmp_path / "words.txt")
    spell.write_words(records, config.WORDS_PATH)
    assert spell.suggest("robo advisor") is None and spell.suggest("what is scalping") is None
    assert spell.suggest("robott scalin") == "robot scaling"


def test_unrequested_source_is_empty(client):
    j = client.get("/search", params={"q": "dividend", "sources": "fiqa"}).json()
    assert j["panels"]["glossary"] == [] and j["totals"]["glossary"] == 0 and j["panels"]["fiqa"]


def test_document(client):
    r = client.get("/document/tenk:320193_2020_7_0", params={"q": "share repurchase"})
    j = r.json()
    assert r.status_code == 200 and j["next_id"] == "tenk:320193_2020_7_1" and j["prev_id"] is None
    assert j["explain"] and "<mark>" in j["text_html"]
    j2 = client.get("/document/fiqa:100").json()
    assert j2["explain"] == [] and j2["total_score"] == 0 and j2["meta"]["question"]
    assert client.get("/document/nope:1").status_code == 404


def test_sources_and_companies(client):
    j = client.get("/sources").json()
    assert [s["key"] for s in j] == ["glossary", "fiqa", "tenk"]
    assert j[2]["size"] == "2 companies · 4 passages"
    assert {c["ticker"] for c in client.get("/companies").json()} == {"AAPL", "MSFT"}


def test_paging_is_a_window_of_the_same_ranking(client):
    base = {"q": "company stock dividend", "sources": "fiqa", "method": "bm25_tuned"}
    full = client.get("/search", params={**base, "k": 4}).json()["panels"]["fiqa"]
    page2 = client.get("/search", params={**base, "k": 2, "offset": 2}).json()
    assert page2["offset"] == 2
    assert [r["id"] for r in page2["panels"]["fiqa"]] == [r["id"] for r in full[2:4]]
    assert client.get("/search", params={**base, "k": 20, "offset": 990}).status_code == 422
    assert client.get("/search", params={**base, "offset": -1}).status_code == 422
