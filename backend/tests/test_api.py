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
    assert set(j) == {"query", "method", "expanded_terms", "took_ms", "totals", "panels"}
    assert list(j["panels"]) == ["glossary", "fiqa", "tenk"]
    assert set(j["panels"]["tenk"][0]) == {"id", "title", "snippet_html", "score", "meta"}


def test_validation(client):
    assert client.get("/search", params={"q": "x", "method": "tfidf"}).status_code == 422
    assert client.get("/search", params={"q": ""}).status_code == 422
    assert client.get("/search", params={"q": "  "}).status_code == 422
    assert client.get("/search", params={"q": "x", "sources": "web"}).status_code == 422
    assert client.get("/search", params={"q": "x", "items": "5"}).status_code == 422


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
