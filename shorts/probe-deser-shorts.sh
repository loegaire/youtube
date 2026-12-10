#!/usr/bin/env bash
# Probe (preview, port 9016) then render each deserialization Short whose source changed.
set -uo pipefail
SHORTS=/home/thinh/proj/youtube/shorts
LOCK=/home/thinh/proj/youtube/.render.lock
say() { echo "[$(date +%H:%M:%S)] $*"; }

for name in "$@"; do
  d="$SHORTS/$name"; cd "$d" || exit 1
  npm run build > build.log 2>&1 || { say "build failed $name"; continue; }
  fuser -k 9016/tcp 2>/dev/null; sleep 1
  : > preview9016.log
  nohup npx vite --host 127.0.0.1 --config vite.preview.config.ts --port 9016 --strictPort > preview9016.log 2>&1 &
  ready=0
  for i in $(seq 1 40); do curl -sf -m 2 -o /dev/null http://127.0.0.1:9016/ && { ready=1; break; }; sleep 1; done
  [ "$ready" = 1 ] || { say "preview down $name"; tail -3 preview9016.log; continue; }
  say "preview up $name"
  mkdir -p qa-short
  python3 - "$name" <<'PY'
import subprocess, sys, json, io
from PIL import Image
name = sys.argv[1]
SPANS = {"deser-01-cookie":155.47,"deser-02-lab":152.5,"deser-03-detect":89.6,"deser-04-fix":96.77,"deser-05-recap":39.1}
span = SPANS[name]
frames = [int(span*0.2*30), int(span*0.5*30), int(span*0.8*30)]
subprocess.run(["node","scripts/capture-frames.mjs","--url","http://127.0.0.1:9016/",
                "--frames",",".join(map(str,frames)),"--out","qa-short"], capture_output=True)
worst = (0,0,0); lines = []
for f in frames:
    p = f"qa-short/frame_{f:06d}.png"
    try:
        im = Image.open(p)
    except OSError:
        continue
    g = im.convert("L"); w,h = g.size; px = g.load()
    l = sum(1 for y in range(h) for x in range(4) if px[x,y] > 40)
    r = sum(1 for y in range(h) for x in range(w-4,w) if px[x,y] > 40)
    worst = max(worst, (max(l,r), l, r))
    small = im.resize((405,720), Image.Resampling.LANCZOS)
    small.save(p.replace(".png","-phone.png"))
print(f"{name} edgeL/R={worst[1]}/{worst[2]} worst={worst[0]}")
PY
  fuser -k 9016/tcp 2>/dev/null; sleep 1
done
say "PROBE DONE"
