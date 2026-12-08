"""Render build step: make sure ``indexes/`` exists (download the packed tarball if it is not committed)."""
from __future__ import annotations

import os
import sys
import tarfile
import tempfile
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

import requests

from moneta import config


def main() -> None:
    if (config.INDEX_DIR / "tenk" / "docs.jsonl").exists():
        print("indexes present")
        return
    url = os.environ.get("INDEX_URL")
    if not url:
        raise SystemExit("indexes/ missing and INDEX_URL not set")
    tmp_path: Path | None = None
    try:
        with tempfile.NamedTemporaryFile(suffix=".tar.gz", delete=False) as tmp:
            tmp_path = Path(tmp.name)
            with requests.get(url, stream=True, timeout=120) as r:
                r.raise_for_status()
                for chunk in r.iter_content(1 << 20):
                    tmp.write(chunk)
        with tarfile.open(tmp_path) as t:
            t.extractall(config.ROOT, filter="data")
    finally:
        if tmp_path is not None:
            tmp_path.unlink(missing_ok=True)
    print("indexes extracted to", config.ROOT)


if __name__ == "__main__":
    main()
