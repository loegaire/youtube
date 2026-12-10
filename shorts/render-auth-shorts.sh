#!/usr/bin/env bash
# Render every deserialization Short (template v2) sequentially.
# One preview per short on 9010; each render inside flock .render.lock.
set -uo pipefail
SHORTS=/home/thinh/proj/youtube/shorts
LOCK=/home/thinh/proj/youtube/.render.lock
LIST="auth-01-bypass auth-02-enum auth-03-reset auth-04-mfa auth-05-recap"

say() { echo "[$(date +%H:%M:%S)] $*"; }

for name in $LIST; do
  d="$SHORTS/$name"
  say "=== $name"
  cd "$d" || exit 1
  npm run build > build.log 2>&1 || { say "build failed"; exit 1; }
  npm run build:preview > build-preview.log 2>&1 || { say "preview build failed"; exit 1; }
  fuser -k 9010/tcp 2>/dev/null || true
  sleep 1
  : > preview.log
  nohup npm run preview:serve > preview.log 2>&1 &
  ready=0
  for i in $(seq 1 40); do
    if curl -sf -m 2 -o /dev/null http://127.0.0.1:9010/; then ready=1; break; fi
    sleep 1
  done
  [ "$ready" = 1 ] || { say "preview did not come up for $name"; tail -5 preview.log; continue; }
  mkdir -p output
  flock -w 1800 "$LOCK" node scripts/render-from-dev.mjs \
    --url http://127.0.0.1:9010/ \
    --output "$d/output/$name.mp4" \
    --audio "$d/narration-cut.wav" >> render.log 2>&1 \
    || { say "render failed for $name"; tail -5 render.log; continue; }
  say "rendered $(ffprobe -v error -show_entries format=duration -of csv=p=0 "output/$name.mp4" 2>/dev/null)"
  fuser -k 9010/tcp 2>/dev/null || true
  sleep 1
done
say "ALL SHORTS DONE"
