# AGENTS.md — Moneta

Guidance for AI coding agents (and humans) working in this repo. Read this before making changes.

## What this project is

Moneta is a search engine that helps beginner investors learn US stock-market concepts. It is a university Information Retrieval (IR) class project, built by 3 people in about 11 days (Dec 3–13, 2026).

For every query, Moneta returns three panels, always in this order:

1. **Definition**: SEC Investor.gov glossary entries
2. **Community answers**: FiQA-2018 answers (StackExchange Investment, 2009–2017)
3. **Seen in real filings**: passages from 2020 10-K reports of S&P 500 companies (Items 1, 1A, 7)

The research question: **does query expansion (a synonym list, or RM3) help beginner-style queries compared with tuned BM25?** The evaluation matters more than the UI. Never trade evaluation correctness for features.

## Source of truth: the PRD

The product requirements live in **`docs/PRD.md`** (exported from the team's shared PRD: [PRD: Moneta – A Search Engine for Learning to Invest](https://claude.ai/artifact/KzvYRprhtFjJfDG9j68uhi)). Read it before starting a feature. It defines:

- features and their priorities (F1–F16: P0, P1, P2, Cut) — section 5
- data sources and preprocessing — section 4
- system design, query expansion and tech stack — section 6
- evaluation plan (runs R1–R5, test sets, metrics) — section 7
- timeline, roles and cut order — section 8
- risks and confirmed requirements — section 9

If this file and the PRD disagree, the PRD wins; flag the mismatch so one of them gets fixed. When the shared PRD changes, re-export it to `docs/PRD.md` in the same PR as the code change.

## Stack

| Part | Choice |
| --- | --- |
| Search | `bm25s` (NumPy/SciPy sparse BM25), PyStemmer, scikit-learn for TF-IDF |
| Backend | Python 3.11, FastAPI, hosted on Render free plan (512 MB RAM, 0.1 CPU) |
| Frontend | Next.js (App Router) + TypeScript + Tailwind CSS v4 + Animate UI (`@animate-ui/react`, Radix primitives, `motion`) + driver.js (guided tour), hosted on Vercel |
| Evaluation | `ir_measures`, SciPy (paired t-test), statsmodels (Fleiss' kappa) |
| Data | `ir_datasets` (FiQA), Hugging Face `datasets` (EDGAR-CORPUS 2020), `requests` + BeautifulSoup (glossary) |

Do **not** add: Pyserini, `rank_bm25`, Elasticsearch/OpenSearch, a database, Docker, Streamlit, or any neural/embedding model. Ask first if you think one is needed.

## Repo layout

```text
docs/
  PRD.md         exported product requirements (source of truth)
backend/
  moneta/        search engine package (text, indexes, search, expand, tfidf, explain, snippets, config)
  api/           FastAPI app (main.py, routes.py)
  scripts/       01_download → 02_prepare → 03_build_indexes → 04_make_pools → 05_evaluate
  resources/     synonyms.csv, sp500_ciks.csv, test_queries.csv
  tests/
data/            raw/ and processed/ JSONL (never committed)
indexes/         built bm25s indexes
eval/            qrels/, labels/, runs/, results/
frontend/        Next.js app (app/, components/, lib/, styles/)
```

## Commands

Run from the repo root unless noted. Linux/WSL first, PowerShell second where they differ.

```bash
# Backend setup
python -m venv .venv
source .venv/bin/activate            # PowerShell: .venv\Scripts\Activate.ps1
pip install -r backend/requirements.txt

# Data and indexes (run once, in order)
python backend/scripts/01_download.py
python backend/scripts/02_prepare.py
python backend/scripts/03_build_indexes.py

# Evaluation
python backend/scripts/04_make_pools.py   # pools for hand-labeling
python backend/scripts/05_evaluate.py     # runs R1–R5 → eval/results/

# API (from backend/)
uvicorn api.main:app --reload --port 8000

# Tests
pytest backend/tests

# Frontend (from frontend/)
npm install
npm run dev                          # http://localhost:3000
npm run build && npm run lint
```

The frontend reads the API address from `NEXT_PUBLIC_API_URL` (`frontend/.env.local` locally, Vercel env var in production).

## Core rules

### Search and ranking

- **One entry point.** All searching goes through `moneta.search.search(query, method, sources, k)`. The API and `05_evaluate.py` both call it. Never write a second search path, or the demo and the reported results drift apart.
- **One tokenizer.** All tokenizing (documents and queries) goes through `moneta/text.py`. Never tokenize inline elsewhere.
- **Ranking method names are fixed** and match the evaluation runs:

  | Method | Run | Meaning |
  | --- | --- | --- |
  | `tfidf` | R1 | TF-IDF + cosine |
  | `bm25` | R2 | BM25, default k1/b |
  | `bm25_tuned` | R3 | BM25, k1/b tuned on FiQA dev |
  | `synonyms` | R4 | R3 + synonym expansion (lower weight for added terms) |
  | `rm3` | R5 | R3 + RM3 pseudo-relevance feedback |

- **Never merge scores across collections.** BM25 scores are not comparable between indexes; each source is ranked and shown separately.
- Tunable numbers (k1, b, expansion weights, RM3 fb_docs/fb_terms) live in `moneta/config.py`, never hard-coded.

### Evaluation integrity (do not break these)

- Tune only on the **FiQA dev split**. Never tune on the FiQA test split or on Moneta-20.
- Never edit files in `eval/qrels/` or `eval/labels/` by hand or by script, except the converter that builds `moneta20.qrels` from the labeling-sheet CSV.
- Never change `resources/test_queries.csv` after labeling has started (Dec 6).
- Run files use TREC format: `qid Q0 docid rank score run_name`.
- Main metrics: nDCG@10, MAP, MRR@10, P@5, Recall@100 on FiQA. nDCG@5, P@5, MRR@5 on Moneta-20 (no recall: pooled labels).
- Fix all random seeds. Results must be reproducible from the README.

### Document IDs

Use these everywhere (indexes, API, run files, qrels):

- `glossary:<slug>` e.g. `glossary:dividend`
- `fiqa:<doc_id>` e.g. `fiqa:123456`
- `tenk:<cik>_<year>_<item>_<n>` e.g. `tenk:320193_2020_7_14` (n = passage number within the Item)

### API contract

- `GET /search?q=&method=bm25_tuned&sources=glossary,fiqa,tenk&k=3&company=&items=&offset=0` → `{ query, method, expanded_terms: [], took_ms, totals: { glossary, fiqa, tenk }, offset, panels: { glossary: [Result], fiqa: [Result], tenk: [Result] }, did_you_mean }`. `did_you_mean` is the query with typos corrected, or `null`; it is only a suggestion and never changes what is searched (word list: `backend/resources/words.txt`, written by `03_build_indexes.py`). `method` is one of `bm25, bm25_tuned, synonyms, rm3` (`tfidf` is evaluation-only, 422). `company` (ticker) and `items` (`1,1A,7`) filter the filings panel only. `totals` = number of matching docs per source; unrequested sources return `[]`/0. `offset` pages each panel (ranks `offset`..`offset+k-1`); `offset + k` is capped at 1000 (422 above).
- `Result` = `{ id, title, snippet_html, score, meta }`. `meta`: glossary `{ slug }`; fiqa `{ post_id, question }`; tenk `{ cik, company, ticker, year, item, item_label, passage, passage_count }`.
- `GET /document/{id}?q=&method=` → `{ id, source, title, text_html, meta, prev_id, next_id, explain: [{ term, tf, score, score_share, expanded }], total_score }` (`prev_id`/`next_id` only for 10-K passages)
- `GET /sources` → one entry per collection: key, name, description, size, years, license, url, used_as
- `GET /companies` → `[{ cik, ticker, name }]` present in the 10-K index
- `GET /evaluation` → `eval/results/summary.json` (404 if not published)
- `GET /health` → `{ status: "ok" }`

Keep `frontend/lib/types.ts` in sync with these shapes. Any API change updates both sides in the same PR.

### Performance budget

- The backend must stay under about **400 MB RAM** with all three indexes loaded (Render free plan is 512 MB). Load indexes memory-mapped.
- Target under 1 second per search on the free server once it is awake.
- Load indexes once at startup, never per request.

### Data

- Never commit anything in `data/`. Commit index files only if each is under 100 MB; otherwise the Render build downloads them.
- 10-K scope is fixed: 2020 filings, S&P 500 companies (by CIK), Items 1, 1A and 7, passages of about 150–200 words with a small overlap.

## Frontend and design

- Screens: Home, Results (with search options and source toggles), Document view (right-side panel driven by `?doc=`), No results, About the data, Evaluation.
- Style with Tailwind utilities; colors, fonts and the type scale come from `frontend/styles/tokens.css` (`@theme`). No hard-coded hex values in components.

  | Token | Value |
  | --- | --- |
  | background | `#FAFAF7` |
  | surface | `#EEF2EE` |
  | border | `#DDE3DD` |
  | text | `#0F1A14` |
  | muted text | `#5C6862` |
  | accent | `#0F7B4F` |
  | highlight | `#BFF0D4` |
  | tag: definition / answers / filings | `#0F7B4F` / `#B45309` / `#1E40AF` |

- Icons: Animate UI lucide icons only, copied into `components/animate-ui/icons/` from `https://animate-ui.com/r/icons-lucide-<name>.json` (base: `@animate-ui/react/icons`). No hand-drawn SVGs or symbol characters (×, ✓). `Button` plays the icon on hover.
- Fonts: Inter (interface), JetBrains Mono (labels, metadata, scores), Cinzel **only** inside `components/Logo.tsx`.
- Logo: "MONETA" in Cinzel Bold capitals, 0.16em letter spacing, over a mint highlighter stroke. Icon: Cinzel "M" in a thin green frame on a mint square.
- Copy: sentence case, plain language, no exclamation marks. Every FiQA answer shows "Opinion, 2009–2017. Not financial advice." Never write copy that recommends buying, selling or holding anything.
- Accessibility: text contrast at least 4.5:1, visible focus states, real `<button>`/`<a>` elements, labels on inputs.

## Working conventions

- Branch per person/feature; open a PR to `main`; another teammate reviews before merge.
- Small PRs. Write what changed and why, and paste metric changes if ranking code changed.
- If a change alters ranking behavior, rerun `05_evaluate.py` and include the before/after numbers.
- Python: type hints on public functions, docstrings on anything in `moneta/`. TypeScript: no `any` in `lib/types.ts`.
- When unsure about scope, check the feature priorities in `docs/PRD.md` section 5 (P0 first, then P1; P2 only if time allows) and ask before building anything marked Cut (accounts, settings page, editing sources, related terms, spelling correction).
