#!/usr/bin/env bash
set -uo pipefail
SHORTS=/home/thinh/proj/youtube/shorts
LOCK=/home/thinh/proj/youtube/.render.lock
say() { echo "[$(date +%H:%M:%S)] $*"; }
for name in auth-03-reset auth-04-mfa auth-05-recap; do
  d="$SHORTS/$name"; cd "$d" || exit 1
  npm run build > build.log 2>&1 || { say "build failed $name"; continue; }
  npm run build:preview > build-preview.log 2>&1 || { say "bp failed $name"; continue; }
  fuser -k 9010/tcp 2>/dev/null; sleep 2
  : > preview.log
  nohup npm run preview:serve > preview.log 2>&1 &
  ready=0
  for i in $(seq 1 40); do curl -sf -m 2 -o /dev/null http://127.0.0.1:9010/ && { ready=1; break; }; sleep 1; done
  [ "$ready" = 1 ] || { say "preview down $name"; tail -3 preview.log; continue; }
  say "preview up $name"
  flock -w 1800 "$LOCK" node scripts/render-from-dev.mjs --url http://127.0.0.1:9010/ \
    --output "$d/output/$name.mp4" --audio "$d/narration-cut.wav" >> render.log 2>&1 \
    && say "rendered $name $(ffprobe -v error -show_entries format=duration -of csv=p=0 output/$name.mp4)" \
    || { say "render failed $name"; tail -3 render.log; }
  fuser -k 9010/tcp 2>/dev/null; sleep 1
done
say "REST DONE"
