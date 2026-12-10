#!/usr/bin/env bash
set -uo pipefail
SHORTS=/home/thinh/proj/youtube/shorts
LOCK=/home/thinh/proj/youtube/.render.lock
say() { echo "[$(date +%H:%M:%S)] $*"; }
port=9015
for name in auth-02-enum auth-03-reset auth-01-bypass; do
  d="$SHORTS/$name"; cd "$d" || exit 1
  npm run build > build.log 2>&1 || { say "build failed $name"; port=$((port+1)); continue; }
  nohup npx vite --host 127.0.0.1 --config vite.preview.config.ts --port $port --strictPort > preview-$port.log 2>&1 &
  ready=0
  for i in $(seq 1 40); do curl -sf -m 2 -o /dev/null "http://127.0.0.1:$port/" && { ready=1; break; }; sleep 1; done
  [ "$ready" = 1 ] || { say "preview down $name"; port=$((port+1)); continue; }
  say "preview $port up for $name"
  flock -w 1800 "$LOCK" node scripts/render-from-dev.mjs --url "http://127.0.0.1:$port/" \
    --output "$d/output/$name.mp4" --audio "$d/narration-cut.wav" >> render.log 2>&1 \
    && say "rendered $name $(ffprobe -v error -show_entries format=duration -of csv=p=0 output/$name.mp4)" \
    || { say "render failed $name"; tail -3 render.log; }
  fuser -k $port/tcp 2>/dev/null; port=$((port+1)); sleep 1
done
say "THREE DONE"
