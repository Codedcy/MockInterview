#!/usr/bin/env bash

SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo ""
echo "  =============================================="
echo "    MockInterview - Starting..."
echo "  =============================================="
echo ""

# ---- Find Python ----
echo -n "  [1] Python: "
PYTHON=""
for cmd in python3 python; do
    if command -v $cmd &>/dev/null; then
        PYTHON=$cmd
        break
    fi
done
if [ -z "$PYTHON" ]; then
    echo -e "${RED}not found${NC}"
    echo "  Install Python 3.12+: https://www.python.org/downloads/"
    exit 1
fi
$PYTHON --version 2>&1 || true

# ---- Check Node ----
echo -n "  [2] Node.js: "
if ! command -v node &>/dev/null; then
    echo -e "${RED}not found${NC}"
    echo "  Install Node.js 18+: https://nodejs.org/"
    exit 1
fi
node --version 2>&1 || true

# ---- Check API Key ----
echo -n "  [3] API Key: "
# Try to read from .env file if env var not set
if [ -z "${DEEPSEEK_API_KEY}" ] && [ -f "$SCRIPT_DIR/backend/.env" ]; then
    export DEEPSEEK_API_KEY=$(grep -oP 'DEEPSEEK_API_KEY=\K.*' "$SCRIPT_DIR/backend/.env" 2>/dev/null | head -1)
fi
# Try to read from Windows registry (setx) if still not set
if [ -z "${DEEPSEEK_API_KEY}" ]; then
    WIN_KEY=$(cmd //c "echo %DEEPSEEK_API_KEY%" 2>/dev/null | tr -d '\r\n' | grep -v '^%')
    [ -n "$WIN_KEY" ] && export DEEPSEEK_API_KEY="$WIN_KEY"
fi
if [ -z "${DEEPSEEK_API_KEY}" ]; then
    echo -e "${YELLOW}not set (LLM calls will fail)${NC}"
    echo "        Set via: export DEEPSEEK_API_KEY=sk-xxx"
    echo "        Or write to: backend/.env"
else
    echo -e "${GREEN}configured${NC}"
fi

# ---- Backend deps ----
echo "  [4] Installing backend dependencies..."
cd "$SCRIPT_DIR/backend"
pip install -r requirements.txt -q 2>&1 || {
    pip install -r requirements.txt
}
echo "       Done."

# ---- Frontend deps ----
echo "  [5] Installing frontend dependencies..."
cd "$SCRIPT_DIR/frontend"
npm install --silent 2>&1 || {
    npm install
}
echo "       Done."

# ---- Kill existing processes on target ports (restart-safe) ----
echo "  [6] Freeing ports 8080 and 5173..."

kill_port() {
    local port=$1
    local pids
    # Try lsof first (macOS/Linux), then fuser, then ss
    if command -v lsof &>/dev/null; then
        pids=$(lsof -ti :$port 2>/dev/null)
    elif command -v fuser &>/dev/null; then
        pids=$(fuser $port/tcp 2>/dev/null)
    elif command -v ss &>/dev/null; then
        pids=$(ss -tlnp "sport = :$port" 2>/dev/null | grep -oP 'pid=\K\d+')
    fi
    if [ -n "$pids" ]; then
        echo "       Killing PID(s) on port $port: $pids"
        kill $pids 2>/dev/null
        sleep 1
        kill -9 $pids 2>/dev/null
    else
        echo "       Port $port is free"
    fi
}

kill_port 8080
kill_port 5173

# ---- Start backend ----
echo "  [7] Starting backend on http://localhost:8080 ..."
cd "$SCRIPT_DIR/backend"
export DEEPSEEK_API_KEY
$PYTHON main.py &
BACKEND_PID=$!

# ---- Start frontend ----
echo "  [8] Starting frontend on http://localhost:5173 ..."
cd "$SCRIPT_DIR/frontend"
npx vite --port 5173 &
FRONTEND_PID=$!

sleep 2

echo ""
echo "  =============================================="
echo "    Backend   http://localhost:8080  (pid $BACKEND_PID)"
echo "    Frontend  http://localhost:5173  (pid $FRONTEND_PID)"
echo "  =============================================="
echo ""
echo "  Press Ctrl+C to stop."

cleanup() {
    echo ""
    echo "  Stopping..."
    kill $BACKEND_PID 2>/dev/null
    kill $FRONTEND_PID 2>/dev/null
    wait 2>/dev/null
    echo "  Done."
}
trap cleanup INT TERM
wait
