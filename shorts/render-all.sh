#!/usr/bin/env bash
# Render the four smuggling shorts sequentially (each needs its own 9010 preview).
set -u
for name in smuggle-01 smuggle-02 smuggle-03 smuggle-04; do
  d="/home/thinh/proj/youtube/shorts/$name"
  cd "$d" || exit 1
  pkill -f "vite --host 127.0.0.1 --config vite.preview.config.ts --port 9010" 2>/dev/null
  sleep 1
  npm run build > build.log 2>&1 || { echo "BUILD FAIL $name"; exit 1; }
  npm run build:preview > build-preview.log 2>&1 || { echo "PREVIEW BUILD FAIL $name"; exit 1; }
  (npm run preview:serve > preview.log 2>&1 &)
  sleep 4
  mkdir -p output
  echo ">> rendering $name"
  node scripts/render-from-dev.mjs --url http://127.0.0.1:9010/ \
    --output "$d/output/$name.mp4" --audio "$d/narration-cut.wav" > render.log 2>&1
  echo ">> $name exit=$? $(ffprobe -v error -show_entries format=duration -of csv=p=0 "$d/output/$name.mp4" 2>/dev/null)"
done
pkill -f "vite --host 127.0.0.1 --config vite.preview.config.ts --port 9010" 2>/dev/null
echo RENDER_ALL_DONE
