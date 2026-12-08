#!/usr/bin/env bash
# One-time setup for Moneta: Python 3.11+ venv, backend deps, indexes, frontend deps, .env.local.
# Usage: ./setup.sh [--build-indexes]
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
API_PORT="${API_PORT:-8000}"
BUILD_INDEXES=0

for arg in "$@"; do
  case "$arg" in
    --build-indexes) BUILD_INDEXES=1 ;;
    -h|--help)
      echo "Usage: ./setup.sh [--build-indexes]"
      exit 0
      ;;
    *)
      echo "Unknown option: $arg" >&2
      echo "Usage: ./setup.sh [--build-indexes]" >&2
      exit 1
      ;;
  esac
done

PYTHON_BIN=""
for cand in python3.11 python3 python; do
  if command -v "$cand" >/dev/null 2>&1; then
    if "$cand" -c 'import sys; raise SystemExit(0 if sys.version_info >= (3, 11) else 1)' 2>/dev/null; then
      PYTHON_BIN="$cand"
      break
    fi
  fi
done
if [[ -z "$PYTHON_BIN" ]]; then
  echo "missing Python 3.11+: install Python 3.11+ and re-run ./setup.sh" >&2
  exit 1
fi

VENV_DIR="$ROOT/.venv"
if [[ ! -d "$VENV_DIR" ]]; then
  echo "Creating .venv..."
  "$PYTHON_BIN" -m venv "$VENV_DIR"
fi
VENV_PY="$VENV_DIR/bin/python"
if [[ ! -x "$VENV_PY" ]]; then
  echo "missing venv python at $VENV_PY (remove .venv and re-run ./setup.sh)" >&2
  exit 1
fi

if ! "$VENV_PY" -m pip --version >/dev/null 2>&1; then
  "$VENV_PY" -m ensurepip --default-pip
fi
"$VENV_PY" -m pip install -r "$ROOT/backend/requirements.txt"

if [[ ! -f "$ROOT/indexes/tenk/docs.jsonl" ]]; then
  if [[ "$BUILD_INDEXES" -eq 1 ]]; then
    "$VENV_PY" "$ROOT/backend/scripts/01_download.py"
    "$VENV_PY" "$ROOT/backend/scripts/02_prepare.py"
    "$VENV_PY" "$ROOT/backend/scripts/03_build_indexes.py"
  else
    "$VENV_PY" "$ROOT/backend/scripts/fetch_indexes.py"
  fi
fi

command -v node >/dev/null 2>&1 || { echo "missing node: install Node 20+ and re-run ./setup.sh" >&2; exit 1; }
command -v npm >/dev/null 2>&1 || { echo "missing npm: install Node 20+ (with npm) and re-run ./setup.sh" >&2; exit 1; }

if [[ ! -d "$ROOT/frontend/node_modules" ]]; then
  (cd "$ROOT/frontend" && npm install)
fi

if [[ ! -f "$ROOT/frontend/.env.local" ]]; then
  echo "NEXT_PUBLIC_API_URL=http://localhost:$API_PORT" > "$ROOT/frontend/.env.local"
fi

echo "Setup complete. Next: ./run.sh"
