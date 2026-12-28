"""HTTP routes. All ranking goes through ``moneta.search.search``."""
from __future__ import annotations

import json
from dataclasses import asdict
from typing import Annotated

from fastapi import APIRouter, HTTPException, Query

from moneta import config
from moneta.expand import plan_plain
from moneta.explain import explain
from moneta.indexes import get_engine
from moneta.search import Filters, make_result, search
from moneta.snippets import highlight_full
from moneta.spell import suggest
from moneta.text import record_text

router = APIRouter()
VALID_ITEMS = set(config.ITEM_ORDER)
MAX_RESULTS = 1000  # deepest rank a client can page to (offset + k)


def _csv(value: str) -> list[str]:
    return [v.strip() for v in value.split(",") if v.strip()]


@router.get("/search")
def search_route(
    q: Annotated[str, Query(min_length=1)],
    method: str = "bm25_tuned",
    sources: str = ",".join(config.SOURCES),
    k: Annotated[int, Query(ge=1, le=20)] = config.DEFAULT_K,
    company: str = "",
    items: str = "",
    offset: Annotated[int, Query(ge=0)] = 0,
) -> dict:
    """Search the requested sources; each panel is ranked separately."""
    q = q.strip()
    if not q:
        raise HTTPException(422, "q must not be blank")
    if method not in config.SERVED_METHODS:
        raise HTTPException(422, f"method must be one of {', '.join(config.SERVED_METHODS)}")
    srcs, its = _csv(sources), _csv(items)
    if not srcs or any(s not in config.SOURCES for s in srcs):
        raise HTTPException(422, f"sources must be a non-empty subset of {', '.join(config.SOURCES)}")
    if any(i not in VALID_ITEMS for i in its):
        raise HTTPException(422, "items must be a subset of 1, 1A, 7")
    if offset + k > MAX_RESULTS:
        raise HTTPException(422, f"offset + k must be at most {MAX_RESULTS}")
    r = search(q, method, srcs, k, Filters(company.strip() or None, tuple(its)), offset=offset)
    return {**asdict(r), "did_you_mean": suggest(q)}


@router.get("/document/{doc_id:path}")
def document_route(doc_id: str, q: str = "", method: str = "bm25_tuned") -> dict:
    """Full text with highlights, neighbours (10-K) and the per-term score breakdown."""
    if method not in config.SERVED_METHODS:
        raise HTTPException(422, f"method must be one of {', '.join(config.SERVED_METHODS)}")
    source = doc_id.split(":", 1)[0]
    engine = get_engine()
    if source not in engine.sources:
        raise HTTPException(404, "unknown document")
    store = engine.sources[source].store
    i = store.index_of(doc_id)
    if i is None:
        raise HTTPException(404, "unknown document")
    rec = store.get(i)
    q = q.strip()
    stems = plan_plain(q).original_stems() if q else set()
    res = make_result(source, rec, 0.0, stems, snippets=False)
    prev_id = next_id = None
    if source == "tenk":
        base = f"tenk:{rec['cik']}_{rec['year']}_{rec['item']}_"
        p, n = base + str(rec["passage"] - 1), base + str(rec["passage"] + 1)
        prev_id = p if store.index_of(p) is not None else None
        next_id = n if store.index_of(n) is not None else None
    ex = explain(engine, source, doc_id, q, method) if q else {"explain": [], "total_score": 0}
    return {
        "id": doc_id, "source": source, "title": res.title,
        "text_html": highlight_full(record_text(source, rec), stems),
        "meta": res.meta, "prev_id": prev_id, "next_id": next_id, **ex,
    }


def _size(source: str, meta: dict) -> str:
    n = meta["count"]
    if source == "glossary":
        return f"{n:,} terms"
    if source == "fiqa":
        return f"{n:,} answers · {meta.get('test_queries', 0):,} test questions"
    return f"{len(meta.get('companies', [])):,} companies · {n:,} passages"


@router.get("/sources")
def sources_route() -> list[dict]:
    """One entry per collection, in panel order."""
    engine = get_engine()
    out = []
    for key in config.SOURCES:
        meta = engine.sources[key].store.meta
        info = dict(config.SOURCE_INFO[key])
        if meta.get("snapshot"):
            info["years"] += f", snapshot {meta['snapshot']}"
        out.append({"key": key, **info, "size": _size(key, meta)})
    return out


@router.get("/companies")
def companies_route() -> list[dict]:
    """Companies present in the 10-K index (for the filter)."""
    return get_engine().sources["tenk"].store.meta["companies"]


@router.get("/evaluation")
def evaluation_route() -> dict:
    """Published evaluation summary."""
    p = config.EVAL_DIR / "results" / "summary.json"
    if not p.exists():
        raise HTTPException(404, "not published")
    return json.loads(p.read_text(encoding="utf-8"))


@router.head("/health", include_in_schema=False)
@router.get("/health")
def health() -> dict:
    """Liveness probe."""
    return {"status": "ok"}
