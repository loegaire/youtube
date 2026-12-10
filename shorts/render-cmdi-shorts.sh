#!/usr/bin/env bash
set -uo pipefail
LOCK=/home/thinh/proj/youtube/.render.lock
say() { echo "[$(date +%H:%M:%S)] $*"; }
for name in cmdi-01-cold cmdi-02-seam cmdi-03-blind cmdi-04-fix cmdi-05-recap; do
  d="/home/thinh/proj/youtube/shorts/$name"; cd "$d" || exit 1
  sed -i 's/--port 90[0-9][0-9]/--port 9025/' package.json
  npm run build > build.log 2>&1 || { say "build failed $name"; continue; }
  npm run build:preview > bp.log 2>&1 || { say "bp failed $name"; continue; }
  fuser -k 9025/tcp 2>/dev/null; sleep 1
  : > preview.log
  nohup npx vite --host 127.0.0.1 --config vite.preview.config.ts --port 9025 --strictPort > preview.log 2>&1 &
  ready=0
  for i in $(seq 1 40); do curl -sf -m 2 -o /dev/null http://127.0.0.1:9025/ && { ready=1; break; }; sleep 1; done
  [ "$ready" = 1 ] || { say "preview down $name"; continue; }
  mkdir -p output
  flock -w 1800 "$LOCK" node scripts/render-from-dev.mjs --url http://127.0.0.1:9025/ \
    --output "$d/output/$name.mp4" --audio "$d/narration-cut.wav" >> render.log 2>&1 \
    && say "rendered $name $(ffprobe -v error -show_entries format=duration -of csv=p=0 output/$name.mp4)" \
    || { say "render failed $name"; tail -3 render.log; }
  fuser -k 9025/tcp 2>/dev/null; sleep 1
done
say "CMDI SHORTS DONE"
