"""On-disk document stores and BM25 indexes (bm25s), loaded memory-mapped.

Layout under ``INDEX_DIR`` (the API reads only this directory)::

    <source>/docs.jsonl  offsets.npy  ids.json  meta.json  [rows.npz]
    <source>/default/    bm25s index with default k1/b (run R2)
    <source>/tuned/      bm25s index with tuned k1/b
    <source>/tfidf*      evaluation-only TF-IDF matrix
"""
from __future__ import annotations

import json
import shutil
import threading
from dataclasses import dataclass
from pathlib import Path

import bm25s
import numpy as np

from . import config
from .text import doc_tokens


class Store:
    """Random access to the JSONL records of one source via byte offsets (no records kept in RAM)."""

    def __init__(self, src_dir: Path):
        self.dir = src_dir
        self._fh = (src_dir / "docs.jsonl").open("rb")
        self._lock = threading.Lock()
        self.offsets = np.load(src_dir / "offsets.npy", mmap_mode="r")
        self.ids: list[str] = json.loads((src_dir / "ids.json").read_text(encoding="utf-8"))
        self.pos = {d: i for i, d in enumerate(self.ids)}
        self.meta: dict = json.loads((src_dir / "meta.json").read_text(encoding="utf-8"))
        rows = src_dir / "rows.npz"
        self.cik = self.item_code = None
        if rows.exists():
            z = np.load(rows)
            self.cik, self.item_code = z["cik"], z["item_code"]
        self.ticker_cik = {c["ticker"].upper(): c["cik"] for c in self.meta.get("companies", [])}

    def __len__(self) -> int:
        return len(self.ids)

    def get(self, i: int) -> dict:
        """Return record ``i`` (row order == index document order)."""
        a, b = int(self.offsets[i]), int(self.offsets[i + 1])
        with self._lock:
            self._fh.seek(a)
            raw = self._fh.read(b - a)
        return json.loads(raw)

    def close(self) -> None:
        """Close the underlying JSONL file handle."""
        self._fh.close()

    def index_of(self, doc_id: str) -> int | None:
        """Row of ``doc_id`` or None."""
        return self.pos.get(doc_id)

    def mask(self, company: str | None, items: tuple[str, ...]) -> np.ndarray | None:
        """Float32 0/1 mask for tenk filters, or None when no filter is active."""
        if self.cik is None or (not company and not items):
            return None
        m = np.ones(len(self.ids), dtype=bool)
        if company:
            cik = self.ticker_cik.get(company.upper())
            m &= (self.cik == cik) if cik is not None else False
        if items:
            codes = [config.ITEM_ORDER.index(i) for i in items]
            m &= np.isin(self.item_code, codes)
        return m.astype(np.float32)


class Bm25Index:
    """Weighted multi-term scoring on top of the CSC score matrix of a ``bm25s.BM25``.

    For unit weights this equals ``bm25s.BM25.get_scores_from_ids`` (bm25s has no per-term weights).
    """

    def __init__(self, bm25: bm25s.BM25):
        self.bm25 = bm25
        self.vocab = bm25.vocab_dict
        s = bm25.scores
        self._data, self._indices, self._indptr = s["data"], s["indices"], s["indptr"]
        self.num_docs = int(s["num_docs"])

    @classmethod
    def load(cls, path: Path) -> "Bm25Index":
        """Load a saved index memory-mapped, without its corpus."""
        return cls(bm25s.BM25.load(path, mmap=True, load_corpus=False, show_progress=False))

    def df(self, tid: int) -> int:
        """Document frequency of token id ``tid``."""
        return int(self._indptr[tid + 1] - self._indptr[tid])

    def scores(self, weighted: list[tuple[int, float]]) -> np.ndarray:
        """Sum of ``weight * bm25(term, doc)`` over distinct token ids (float32, length N)."""
        out = np.zeros(self.num_docs, dtype=np.float32)
        merged: dict[int, float] = {}
        for tid, w in weighted:
            merged[tid] = merged.get(tid, 0.0) + w
        for tid, w in merged.items():
            a, b = int(self._indptr[tid]), int(self._indptr[tid + 1])
            out[self._indices[a:b]] += np.float32(w) * self._data[a:b]
        return out

    def term_scores(self, tid: int) -> np.ndarray:
        """Plain per-term BM25 contribution vector (used by explain)."""
        return self.scores([(tid, 1.0)])


def build_bm25(tokens: list[list[str]], k1: float, b: float, out_dir: Path | None) -> bm25s.BM25:
    """Build a Lucene-variant BM25 index from tokenised documents; save to ``out_dir`` if given."""
    m = bm25s.BM25(k1=k1, b=b, method="lucene")
    m.index(tokens, show_progress=False)
    if out_dir is not None:
        out_dir.mkdir(parents=True, exist_ok=True)
        m.save(out_dir)
    return m


def write_store(source: str, jsonl: Path, out_dir: Path, extra_meta: dict | None = None) -> list[dict]:
    """Copy ``jsonl`` into ``out_dir`` and write offsets/ids/meta/rows. Returns the records."""
    out_dir.mkdir(parents=True, exist_ok=True)
    if jsonl.resolve() != (out_dir / "docs.jsonl").resolve():
        shutil.copyfile(jsonl, out_dir / "docs.jsonl")
    offsets, ids, recs = [0], [], []
    with (out_dir / "docs.jsonl").open("rb") as f:
        for line in f:
            rec = json.loads(line)
            recs.append(rec)
            ids.append(rec["id"])
            offsets.append(offsets[-1] + len(line))
    np.save(out_dir / "offsets.npy", np.asarray(offsets, dtype=np.int64))
    (out_dir / "ids.json").write_text(json.dumps(ids), encoding="utf-8")
    meta = {"count": len(ids), **(extra_meta or {})}
    if source == "tenk":
        seen = {}
        for r in recs:
            seen[r["cik"]] = {"cik": r["cik"], "ticker": r["ticker"], "name": r["company"]}
        meta["companies"] = sorted(seen.values(), key=lambda c: c["name"].lower())
        np.savez(out_dir / "rows.npz",
                 cik=np.asarray([r["cik"] for r in recs], dtype=np.int32),
                 item_code=np.asarray([config.ITEM_ORDER.index(r["item"]) for r in recs], dtype=np.int8))
    (out_dir / "meta.json").write_text(json.dumps(meta, ensure_ascii=False), encoding="utf-8")
    return recs


def tokens_for(source: str, recs: list[dict]) -> list[list[str]]:
    """Token lists for every record, exactly as indexed."""
    return [doc_tokens(source, r) for r in recs]


@dataclass
class SourceIndex:
    """Everything the engine holds for one source."""

    store: Store
    default: Bm25Index
    tuned: Bm25Index


@dataclass
class Engine:
    """All sources, loaded once."""

    sources: dict[str, SourceIndex]
    index_dir: Path


def load_all(index_dir: Path | None = None) -> Engine:
    """Load stores and default/tuned indexes of every source (memory-mapped)."""
    d = Path(index_dir or config.INDEX_DIR)
    srcs = {}
    for s in config.SOURCES:
        sd = d / s
        srcs[s] = SourceIndex(Store(sd), Bm25Index.load(sd / "default"), Bm25Index.load(sd / "tuned"))
    return Engine(srcs, d)


_ENGINE: Engine | None = None


def get_engine() -> Engine:
    """Process-wide engine singleton (loaded lazily from ``config.INDEX_DIR``)."""
    global _ENGINE
    if _ENGINE is None or _ENGINE.index_dir != Path(config.INDEX_DIR):
        reset_engine()
        _ENGINE = load_all()
    return _ENGINE


def reset_engine() -> None:
    """Drop the cached engine (tests switch ``config.INDEX_DIR``)."""
    global _ENGINE
    if _ENGINE is not None:
        for si in _ENGINE.sources.values():
            si.store.close()
    _ENGINE = None
