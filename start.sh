#!/usr/bin/env bash
set -e

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

echo "========================================"
echo "  MockInterview"
echo "========================================"
echo ""

command -v python3 >/dev/null 2>&1 || { echo "[X] Python 3.12+ required"; exit 1; }
command -v node >/dev/null 2>&1 || { echo "[X] Node.js 18+ required"; exit 1; }

echo "[1/4] Installing backend dependencies..."
cd "$SCRIPT_DIR/backend"
pip install -r requirements.txt -q

echo "[2/4] Installing frontend dependencies..."
cd "$SCRIPT_DIR/frontend"
npm install --silent

echo "[3/4] Starting backend (port 8080)..."
cd "$SCRIPT_DIR/backend"
python main.py &
BACKEND_PID=$!

echo "[4/4] Starting frontend (port 5173)..."
cd "$SCRIPT_DIR/frontend"
npx vite --port 5173 &
FRONTEND_PID=$!

echo ""
echo "========================================"
echo "  后端: http://localhost:8080"
echo "  前端: http://localhost:5173"
echo "========================================"
echo ""

cleanup() {
    echo "Stopping services..."
    kill $BACKEND_PID $FRONTEND_PID 2>/dev/null
    wait
    echo "Stopped."
}
trap cleanup EXIT INT TERM
wait
