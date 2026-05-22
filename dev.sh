#!/bin/bash
# Hot-reload dev mode: run in TWO terminals
# Terminal 1: bash dev.sh backend
# Terminal 2: bash dev.sh frontend

ROOT="$(cd "$(dirname "$0")" && pwd)"

case "$1" in
  backend)
    echo "Starting backend at http://localhost:8000"
    cd "$ROOT/backend"
    python3 -m uvicorn main:app --host 0.0.0.0 --port 8000 --reload
    ;;
  frontend)
    echo "Starting frontend dev server at http://localhost:5173"
    cd "$ROOT/frontend"
    yarn dev
    ;;
  *)
    echo "Usage:"
    echo "  bash dev.sh backend    # API server with auto-reload"
    echo "  bash dev.sh frontend   # Vite dev server with HMR"
    echo ""
    echo "Or for production (single command):"
    echo "  bash start.sh"
    ;;
esac
