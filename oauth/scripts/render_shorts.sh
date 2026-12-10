#!/usr/bin/env bash
# Render every v2 short sequentially, each inside the shared render lock,
# each on its own preview port (restarted per short: a stale dist renders
# the previous build).
set -uo pipefail
cd /home/thinh/proj/youtube/shorts
i=0
for d in oauth2-01-coldopen oauth2-02-valetkey oauth2-03-implicit-vs-pkce oauth2-04-quiz-replay oauth2-05-locking-down oauth2-06-forced-linking; do
  port=$((9041+i)); i=$((i+1))
  echo "=== $d on :$port ==="
  fuser -k ${port}/tcp >/dev/null 2>&1
  sleep 1
  ( cd "$d" && nohup npx vite --host 127.0.0.1 --config vite.preview.config.ts --port $port --strictPort > preview.log 2>&1 & )
  sleep 6
  code=$(curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:$port/)
  echo "preview http $code"
  mkdir -p "$d/output"
  ( cd "$d" && flock /home/thinh/proj/youtube/.render.lock node scripts/render-from-dev.mjs \
      --url "http://localhost:$port/" \
      --output "/home/thinh/proj/youtube/shorts/$d/output/$d.mp4" \
      --fps 30 --audio "/home/thinh/proj/youtube/shorts/$d/narration-cut.wav" > render.log 2>&1 )
  echo "render exit $?"
  ls -l "$d/output/$d.mp4" 2>/dev/null
  fuser -k ${port}/tcp >/dev/null 2>&1
done
echo "ALL DONE"
