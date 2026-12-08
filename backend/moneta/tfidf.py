"""TF-IDF + cosine baseline (run R1). Evaluation only; the API never loads it."""
from __future__ import annotations

import json
from collections import Counter
from pathlib import Path

import numpy as np
import scipy.sparse as sp
from sklearn.feature_extraction.text import TfidfVectorizer


def build_tfidf(tokens: list[list[str]], out_dir: Path) -> None:
    """Fit TF-IDF (L2-normalised rows) on already tokenised docs and save matrix, vocab and idf."""
    vec = TfidfVectorizer(analyzer=lambda x: x, norm="l2", sublinear_tf=False)
    X = vec.fit_transform(tokens).astype(np.float32).tocsr()
    sp.save_npz(out_dir / "tfidf.npz", X)
    (out_dir / "tfidf_vocab.json").write_text(json.dumps({k: int(v) for k, v in vec.vocabulary_.items()}), encoding="utf-8")
    np.save(out_dir / "tfidf_idf.npy", vec.idf_.astype(np.float32))


class TfidfIndex:
    """Loaded TF-IDF matrix; ``scores`` returns cosine similarity for every document."""

    def __init__(self, src_dir: Path):
        self.X = sp.load_npz(src_dir / "tfidf.npz").tocsr()
        self.vocab = json.loads((src_dir / "tfidf_vocab.json").read_text(encoding="utf-8"))
        self.idf = np.load(src_dir / "tfidf_idf.npy")

    def scores(self, query_tokens: list[str]) -> np.ndarray:
        """Cosine between the L2-normalised query TF-IDF vector and each (L2-normalised) document."""
        counts = Counter(t for t in query_tokens if t in self.vocab)
        n = self.X.shape[0]
        if not counts:
            return np.zeros(n, dtype=np.float32)
        ids = np.fromiter((self.vocab[t] for t in counts), dtype=np.int64)
        vals = np.fromiter((counts[t] for t in counts), dtype=np.float32) * self.idf[ids]
        vals /= np.linalg.norm(vals)
        q = sp.csc_matrix((vals, (ids, np.zeros_like(ids))), shape=(self.X.shape[1], 1))
        return np.asarray((self.X @ q).todense()).ravel().astype(np.float32)
