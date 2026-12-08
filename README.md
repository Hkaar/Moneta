# Moneta

A search engine that helps beginner investors learn US stock-market concepts. For every query it returns three panels: a **definition** (SEC Investor.gov glossary), **community answers** (FiQA-2018) and **passages from real filings** (2020 10-Ks of S&P 500 companies, Items 1, 1A, 7).

Research question: does query expansion (synonym list, RM3) help beginner-style queries compared with tuned BM25? Product requirements: `docs/PRD.md`. Contributor rules: `AGENTS.md`.

## Prerequisites

- Python 3.11, Node 20+
- Network access for the first data download (about 2 GB streamed from Hugging Face; nothing large is stored)

## Reproduce everything (backend + evaluation)

Run from the repo root. All random seeds are fixed: `SEED = 42` in `backend/moneta/config.py`.

```bash
python -m venv .venv
source .venv/bin/activate            # PowerShell: .venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt

python backend/scripts/01_download.py      # S&P 500 list, glossary, EDGAR-CORPUS 2020 (S&P 500 only) -> data/raw
python backend/scripts/02_prepare.py       # data/processed/*.jsonl + stats.json
python backend/scripts/03_build_indexes.py # indexes/, tunes k1/b and expansion weights on FiQA dev
                                           # -> backend/resources/tuned_params.json
python backend/scripts/04_make_pools.py    # eval/labels/moneta20_pool.csv (labeling sheet)
# label the pool by hand (judge_a/b/c, final = 0-2), export to eval/labels/moneta20_labels.csv
python backend/scripts/04_make_pools.py --to-qrels   # -> eval/qrels/moneta20.qrels
python backend/scripts/05_evaluate.py      # runs R1-R5 -> eval/runs, eval/results
pytest backend/tests
```

Without `moneta20.qrels`, `05_evaluate.py` evaluates FiQA only and prints `Moneta-20 labels missing; skipping set B`.

| Run | Method | Meaning |
|---|---|---|
| R1 | `tfidf` | TF-IDF + cosine |
| R2 | `bm25` | BM25, default k1/b |
| R3 | `bm25_tuned` | BM25, k1/b tuned on FiQA dev |
| R4 | `synonyms` | R3 + synonym expansion (`backend/resources/synonyms.csv`) |
| R5 | `rm3` | R3 + RM3 pseudo-relevance feedback |

Tuning uses only the FiQA dev split. `backend/resources/test_queries.csv` (Moneta-20) is frozen once labeling starts.

## Run locally

First-time setup (creates `.venv`, installs backend and frontend dependencies, fetches `indexes/` if `INDEX_URL` is set — or pass `--build-indexes` / `-BuildIndexes` to download and build them from scratch — and creates `frontend/.env.local`):

```bash
# Linux / macOS
./setup.sh                # or: ./setup.sh --build-indexes
```

```powershell
# Windows (PowerShell)
.\setup.ps1               # or: .\setup.ps1 -BuildIndexes
```

Then start the API on `:8000` and the app on `:3000` (`Ctrl+C` stops both; `--build` / `-Build` serves the production build):

```bash
./run.sh
```

```powershell
.\run.ps1
```

Or by hand:

```bash
# API (from backend/)
cd backend && uvicorn api.main:app --reload --port 8000

# Frontend (from frontend/)
cd frontend
cp .env.example .env.local           # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev                          # http://localhost:3000
npm run build && npm run lint
```

The API reads only `indexes/` (memory-mapped, about 300 MB RSS with all three sources loaded).

## Deploy

Full step-by-step guide: [`docs/DEPLOYMENT.md`](docs/DEPLOYMENT.md). Summary:

- **Frontend**: Vercel, root `frontend/`, env var `NEXT_PUBLIC_API_URL`.
- **Backend**: Render free plan via `render.yaml`. Set `CORS_ORIGINS` (the Vercel URL) and `INDEX_URL` in the dashboard.
  The build runs `backend/scripts/fetch_indexes.py`, which downloads `INDEX_URL` unless `indexes/tenk/docs.jsonl` is already present.

Pack the indexes (TF-IDF is evaluation-only and left out), then upload the file as a release asset and use its URL as `INDEX_URL`:

```bash
tar czf indexes.tar.gz --exclude='tfidf*' indexes eval/results/summary.json
```

`indexes/` is not committed (`indexes/tenk/docs.jsonl` alone is over 100 MB); neither are `eval/runs/`, which `05_evaluate.py` regenerates.

## Assumptions

- S&P 500 membership is today's Wikipedia list, not the 2020 list. Companies with no 2020 filing in EDGAR-CORPUS have no passages. To use a 2020-dated list, replace `backend/resources/sp500_ciks.csv` (columns `cik,ticker,name`) and rerun `01_download.py --force`.
- "2020" means the `year` value in EDGAR-CORPUS' `2020/` files; one filing per company (first seen).
- The FiQA tokenizer, stop list and stemmer are shared by every collection (`backend/moneta/text.py`).
- FiQA documents carry no dates, so there is no year filter.
- FiQA answers are opinion, 2009–2017. Not financial advice.
