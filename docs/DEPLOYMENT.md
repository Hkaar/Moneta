# Deploying Moneta

The backend (FastAPI, three bm25s indexes) runs on **Render** (free plan) and the frontend (Next.js) on **Vercel**. They are deployed separately and talk over HTTPS.

```mermaid
flowchart LR
  U[Browser] -->|HTTPS| V[Vercel: Next.js frontend]
  U -->|GET /search, /document, ...| R[Render: FastAPI + indexes]
  GH[GitHub release: indexes.tar.gz] -->|build step downloads| R
```

All data work (download, prepare, build indexes, tune, evaluate) happens on your machine. The server never touches `data/`; it only needs `indexes/`.

## What the server needs

| Needed at runtime | Where it comes from |
|---|---|
| `indexes/<source>/` (docs, offsets, ids, bm25s `default/` and `tuned/`) | the `indexes.tar.gz` release asset, fetched at build time |
| `backend/resources/tuned_params.json`, `synonyms.csv` | committed in git |
| `eval/results/summary.json` (served by `/evaluation`) | committed in git, also inside the tarball |
| TF-IDF files (`indexes/*/tfidf*`) | not needed; evaluation only, left out of the tarball |

`indexes/` is git-ignored: `indexes/tenk/docs.jsonl` alone is over 100 MB. The Render build downloads it from `INDEX_URL` instead.

Measured with the real indexes: tarball **123 MB**, server memory about **280–295 MB** RSS (Render free plan: 512 MB), searches 3–30 ms once awake.

## Before you start

- The repo is pushed to GitHub (Render and Vercel both deploy from it).
- You have run the pipeline locally so `indexes/` exists (`01_download` to `03_build_indexes`, see the README) and `pytest backend/tests` is green.
- If you changed ranking code or data, rerun `05_evaluate.py` and commit `eval/results/` so the Evaluation page shows current numbers.

## 1. Publish the indexes

From the repo root:

```bash
tar czf indexes.tar.gz --exclude='tfidf*' indexes eval/results/summary.json
```

Upload it as a **GitHub release asset** (Releases, Draft a new release, attach `indexes.tar.gz`, publish). Copy the asset's download URL, for example:

```text
https://github.com/<owner>/moneta/releases/download/indexes-v1/indexes.tar.gz
```

The repo must be public, or the URL must be reachable without a login. Any other host with a direct HTTPS link works too (the build streams it with `requests`).

Name releases by index version (`indexes-v1`, `indexes-v2`, ...). A new URL for every rebuild avoids stale caches and makes rollback a one-line change.

## 2. Deploy the API on Render

`render.yaml` in the repo root defines the service, so use a Blueprint:

1. Render dashboard, **New**, **Blueprint**, connect the GitHub repo, pick the branch (`main`).
2. Render reads `render.yaml` and proposes one web service, `moneta-api` (free plan, Python runtime). Fill the two variables it asks for:
   - `INDEX_URL`: the release asset URL from step 1.
   - `CORS_ORIGINS`: the frontend origin(s), comma separated, no trailing slash. Use a placeholder such as `http://localhost:3000` now and set the Vercel URL in step 4.
3. Apply. The first build installs `backend/requirements.txt` and runs `python backend/scripts/fetch_indexes.py`, which downloads and extracts the tarball into `indexes/`.

What the blueprint sets:

| Setting | Value |
|---|---|
| Build command | `pip install -r backend/requirements.txt && python backend/scripts/fetch_indexes.py` |
| Start command | `cd backend && uvicorn api.main:app --host 0.0.0.0 --port $PORT` |
| Health check | `/health` |
| `PYTHON_VERSION` | `3.11.18` |

`fetch_indexes.py` does nothing if `indexes/tenk/docs.jsonl` already exists, and exits with an error if indexes are missing and `INDEX_URL` is not set, so a bad configuration fails the build instead of the first request.

Your API URL is `https://moneta-api.onrender.com` (or the name Render assigns). Check it:

```bash
API=https://moneta-api.onrender.com
curl -s $API/health
curl -s "$API/search?q=buyback&method=synonyms&sources=tenk" | head -c 400   # expanded_terms contains "share repurchase"
curl -s -o /dev/null -w '%{http_code}\n' "$API/search?q=x&method=tfidf"        # 422: tfidf is not served
curl -s $API/sources
```

## 3. Deploy the frontend on Vercel

1. Vercel dashboard, **Add New**, **Project**, import the repo.
2. **Root Directory:** `frontend`. Framework preset: Next.js (build `npm run build`, detected automatically). Node 20 or newer.
3. **Environment variable** (Production and Preview): `NEXT_PUBLIC_API_URL` = your Render URL, no trailing slash, for example `https://moneta-api.onrender.com`.
4. Deploy. Note the production URL, for example `https://moneta.vercel.app`.

`NEXT_PUBLIC_` variables are baked into the bundle at build time. If you change `NEXT_PUBLIC_API_URL`, redeploy the frontend.

## 4. Connect the two

Set `CORS_ORIGINS` on Render to the exact Vercel origin and let it redeploy:

```text
CORS_ORIGINS=https://moneta.vercel.app
```

- Several origins: comma separated (`https://moneta.vercel.app,https://moneta-git-main-you.vercel.app`).
- Origins must match exactly: scheme, host, no path, no trailing slash. The API only allows `GET`.
- Vercel preview deployments get their own URLs. Add the ones you want to test, or test previews against a local API instead.

## 5. Check the whole thing

Open the Vercel URL and walk through it:

1. Home loads and the status reads "index ready | 3 sources". The first tour starts automatically.
2. Search "why do companies buy back stock": three panels, highlighted terms, "3 of N results".
3. Open a filing result: the "Why did this match?" table appears and its total equals the card's score.
4. Search options, "+ synonyms", then search "buyback": a "share repurchase" chip appears.
5. A panel's "View all N" pages through results; `zxqv stonks` shows the empty state.
6. About the data shows sizes (`400 terms`, `57,638 answers`, `450 companies`) and Evaluation shows the published numbers.

If the browser console shows a CORS error, `CORS_ORIGINS` does not match the page's origin exactly (see Troubleshooting).

## Free plan behaviour

- Render free services **sleep after about 15 minutes without traffic**. The first request afterwards waits while the service restarts and maps the indexes, typically up to a minute. The frontend shows "The server is waking up. This can take about a minute." after 6 seconds, so this is expected, not an outage.
- Warm the service before a demo by opening `/health` a minute or two beforehand. A free uptime pinger hitting `/health` every 10 minutes keeps it awake if you need that, but it uses the free instance hours.
- Memory is the main limit: keep to about 400 MB. Indexes are memory-mapped and loaded once at startup; do not add per-request loading.

## Updating

| Change | What to do |
|---|---|
| Code only (backend or frontend) | Push to `main`. Render and Vercel redeploy on their own. |
| Rebuilt indexes or retuned parameters | Rebuild locally (`03_build_indexes.py --force`), commit `backend/resources/tuned_params.json`, repack and publish a new release (`indexes-v2`), set the new `INDEX_URL` on Render and trigger a deploy. Each build starts from a clean checkout, so the build step downloads the new tarball. |
| New evaluation numbers | Run `05_evaluate.py`, commit `eval/results/summary.json`. Redeploy the API (it reads the file from the repo). |
| Moneta-20 labels | Export the labeling sheet to `eval/labels/moneta20_labels.csv`, run `04_make_pools.py --to-qrels`, then `05_evaluate.py`, then commit `eval/qrels/moneta20.qrels` and `eval/results/`. |

Roll back by pointing `INDEX_URL` at the previous release, or with Render's and Vercel's one-click rollback to an earlier deploy. Keep old releases until the new one is confirmed.

## Troubleshooting

| Symptom | Likely cause and fix |
|---|---|
| Build fails with `indexes/ missing and INDEX_URL not set` | `INDEX_URL` is empty. Set it in the Render dashboard (Environment). |
| Build fails downloading the index | The release asset is private or the URL is wrong. Open it in a private window; it must download without login. |
| Service starts, then dies at boot with a missing-file error | The tarball lacks a source folder. Repack from the repo root so paths start with `indexes/`, and include all three sources. |
| Out of memory (restarts under load) | Check you did not repack with extra files (TF-IDF is excluded on purpose) and that only one worker runs (`uvicorn` without `--workers`). |
| Browser shows "Could not reach the search server." | API asleep (wait and press Try again), wrong `NEXT_PUBLIC_API_URL` (redeploy the frontend after fixing), or API down (check `/health`). |
| Console says blocked by CORS policy | `CORS_ORIGINS` differs from the page origin: trailing slash, `http` vs `https`, or a preview URL not listed. |
| Evaluation page says "Results are not published yet." | `/evaluation` returned 404: `eval/results/summary.json` is missing in the deployed repo. Commit it and redeploy. |
| `pip install` fails on Render | Python version mismatch. Keep `PYTHON_VERSION=3.11.18`; the pinned requirements target 3.11. |
| Frontend build fails on Vercel | Root Directory is not `frontend`, or Node is older than 20. |

## Run the production build locally

```bash
./run.sh --build        # API on :8000, production Next.js build on :3000
```

To test the Render setup without Render, serve a tarball and run the build step against an empty checkout:

```bash
python -m http.server 9000 &          # in the folder holding indexes.tar.gz
MONETA_ROOT=/tmp/moneta-check INDEX_URL=http://localhost:9000/indexes.tar.gz \
  python backend/scripts/fetch_indexes.py
```

Then start the API with `MONETA_INDEX_DIR=/tmp/moneta-check/indexes MONETA_EVAL_DIR=/tmp/moneta-check/eval` to confirm the tarball alone is enough to serve searches.
