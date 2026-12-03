#!/usr/bin/env bash
# Run Moneta locally: FastAPI backend (default :8000) and Next.js frontend (default :3000).
# Usage: ./run.sh [--build]     --build serves the production frontend build instead of `next dev`.
# Env:   API_PORT, WEB_PORT
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_PORT="${API_PORT:-8000}"
WEB_PORT="${WEB_PORT:-3000}"
MODE=dev
[[ "${1:-}" == "--build" ]] && MODE=build

[[ -d "$ROOT/.venv" ]] || { echo "missing .venv: python -m venv .venv && pip install -r backend/requirements.txt" >&2; exit 1; }
[[ -f "$ROOT/indexes/tenk/docs.jsonl" ]] || { echo "missing indexes/: run backend/scripts/01..03 (see README) or fetch_indexes.py" >&2; exit 1; }
# shellcheck disable=SC1091
source "$ROOT/.venv/bin/activate"

[[ -d "$ROOT/frontend/node_modules" ]] || (cd "$ROOT/frontend" && npm install)
[[ -f "$ROOT/frontend/.env.local" ]] || echo "NEXT_PUBLIC_API_URL=http://localhost:$API_PORT" > "$ROOT/frontend/.env.local"

pids=()
cleanup() { trap - INT TERM EXIT; kill "${pids[@]}" 2>/dev/null || true; wait 2>/dev/null || true; }
trap cleanup INT TERM EXIT

(cd "$ROOT/backend" && exec uvicorn api.main:app --port "$API_PORT") &
pids+=($!)

# wait for the API (it loads the indexes at startup)
for _ in $(seq 1 60); do
  curl -fs "http://localhost:$API_PORT/health" >/dev/null 2>&1 && break
  kill -0 "${pids[0]}" 2>/dev/null || { echo "API failed to start" >&2; exit 1; }
  sleep 1
done

cd "$ROOT/frontend"
if [[ "$MODE" == build ]]; then
  NEXT_PUBLIC_API_URL="http://localhost:$API_PORT" npm run build
  npm run start -- --port "$WEB_PORT" &
else
  npm run dev -- --port "$WEB_PORT" &
fi
pids+=($!)

echo "API: http://localhost:$API_PORT   App: http://localhost:$WEB_PORT   (Ctrl+C stops both)"
wait -n
