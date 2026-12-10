#!/usr/bin/env bash
set -uo pipefail
LOCK=/home/thinh/proj/youtube/.render.lock
say() { echo "[$(date +%H:%M:%S)] $*"; }
for name in pp-01-json pp-02-lab pp-03-detect pp-04-fix pp-05-recap; do
  d="/home/thinh/proj/youtube/shorts/$name"; cd "$d" || exit 1
  npm run build > build.log 2>&1 || { say "build failed $name"; continue; }
  npm run build:preview > bp.log 2>&1 || { say "bp failed $name"; continue; }
  fuser -k 9019/tcp 2>/dev/null; sleep 1
  : > preview.log
  nohup npx vite --host 127.0.0.1 --config vite.preview.config.ts --port 9019 --strictPort > preview.log 2>&1 &
  ready=0
  for i in $(seq 1 40); do curl -sf -m 2 -o /dev/null http://127.0.0.1:9019/ && { ready=1; break; }; sleep 1; done
  [ "$ready" = 1 ] || { say "preview down $name"; tail -3 preview.log; continue; }
  mkdir -p output
  flock -w 1800 "$LOCK" node scripts/render-from-dev.mjs --url http://127.0.0.1:9019/ \
    --output "$d/output/$name.mp4" --audio "$d/narration-cut.wav" >> render.log 2>&1 \
    && say "rendered $name $(ffprobe -v error -show_entries format=duration -of csv=p=0 output/$name.mp4)" \
    || { say "render failed $name"; tail -3 render.log; }
  fuser -k 9019/tcp 2>/dev/null; sleep 1
done
say "PP SHORTS DONE"
