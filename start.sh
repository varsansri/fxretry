#!/bin/bash
set -e
ROOT="$(cd "$(dirname "$0")" && pwd)"

echo ""
echo "  ⟳  FxRetry — Manual Backtester"
echo ""

# Install backend deps
pip3 install fastapi uvicorn python-multipart --quiet

# Install frontend deps
if [ ! -d "$ROOT/frontend/node_modules" ]; then
  echo "Installing frontend dependencies (first run)..."
  cd "$ROOT/frontend" && yarn install
fi

# Build frontend
echo "Building frontend..."
cd "$ROOT/frontend" && yarn build

# Start server
echo ""
echo "  → Open http://localhost:8000 in your browser"
echo "  → Press Ctrl+C to stop"
echo ""
cd "$ROOT/backend" && python3 -m uvicorn main:app --host 0.0.0.0 --port 8000
