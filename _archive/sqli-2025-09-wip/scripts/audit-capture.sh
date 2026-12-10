#!/usr/bin/env bash
# One-shot visual QA: serve the audit page, launch headless Chrome, capture
# keyframes, tear everything down. Self-contained so nothing needs to survive
# between tool invocations.
#
# Usage: ./scripts/audit-capture.sh '<plan-json>' <outdir>
set -euo pipefail
cd "$(dirname "$0")/.."

PLAN="${1:?plan json required}"
OUTDIR="${2:?outdir required}"
CHROME_LOG=/tmp/sqli-chrome.log
VITE_LOG=/tmp/sqli-vite.log

cleanup() {
  [[ -n "${VITE_PID:-}" ]] && kill "$VITE_PID" 2>/dev/null || true
  pkill -f "remote-debugging-port=9333" 2>/dev/null || true
}
trap cleanup EXIT

# 1. audit dev server on 127.0.0.1 (vite default binds ::1 only)
npx vite --host 127.0.0.1 --config vite.preview.config.ts --port 5173 >"$VITE_LOG" 2>&1 &
VITE_PID=$!
for i in $(seq 1 20); do
  curl -sf -o /dev/null http://127.0.0.1:5173/ && break
  sleep 0.5
done
curl -sf -o /dev/null http://127.0.0.1:5173/ || {
  echo "vite failed to start"
  cat "$VITE_LOG"
  exit 1
}
echo "vite up (pid $VITE_PID)"

# 2. headless chrome with the audit page open
google-chrome --headless=new --disable-gpu --remote-debugging-port=9333 \
  --window-size=1920,1080 --no-first-run --disable-dev-shm-usage \
  "http://127.0.0.1:5173/" >"$CHROME_LOG" 2>&1 &
CHROME_PID=$!
for i in $(seq 1 30); do
  curl -sf -o /dev/null http://127.0.0.1:9333/json/version && break
  sleep 1
done
curl -sf -o /dev/null http://127.0.0.1:9333/json/version || {
  echo "chrome failed to start"
  tail -20 "$CHROME_LOG"
  exit 1
}
echo "chrome up (pid $CHROME_PID)"

# 3. capture
node scripts/capture-keyframes.mjs "$PLAN" "$OUTDIR"
