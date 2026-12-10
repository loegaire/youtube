#!/usr/bin/env bash
# Usage: sweep.sh <short> <scene-file> <span> <s1,s2,...>
set -uo pipefail
name=$1; scene=$2; span=$3; IFS=, read -ra SV <<< "$4"
cd "/home/thinh/proj/youtube/shorts/$name" || exit 1
fuser -k 9016/tcp 2>/dev/null; sleep 1
nohup npx vite --host 127.0.0.1 --config vite.preview.config.ts --port 9016 --strictPort > preview9016.log 2>&1 &
for i in $(seq 1 40); do curl -sf -m 2 -o /dev/null http://127.0.0.1:9016/ && break; sleep 1; done
for s in "${SV[@]}"; do
  python3 - "$scene" "$s" <<'PY'
import pathlib, re, sys
f = pathlib.Path(sys.argv[1]); s = sys.argv[2]
t = f.read_text()
t = re.sub(r'<Node scale=\{[0-9.]+\} x=\{-?[0-9.]+\} y=', f'<Node scale={{{s}}} x={{0}} y=', t, count=1)
f.write_text(t)
PY
  npm run build > build.log 2>&1
  sleep 2
  python3 - "$name" "$span" "$s" <<'PY'
import subprocess, sys, io
from PIL import Image
name, span, s = sys.argv[1], float(sys.argv[2]), sys.argv[3]
frames = [int(span*0.2*30), int(span*0.5*30), int(span*0.8*30)]
subprocess.run(["node","scripts/capture-frames.mjs","--url","http://127.0.0.1:9016/",
                "--frames",",".join(map(str,frames)),"--out",f"sw-{s}"],capture_output=True)
worst=0; det=[]
for f in frames:
    try: im = Image.open(f"sw-{s}/frame_{f:06d}.png")
    except OSError: continue
    g = im.convert("L"); w,h = g.size; px = g.load()
    l = sum(1 for y in range(h) for x in range(4) if px[x,y] > 40)
    r = sum(1 for y in range(h) for x in range(w-4,w) if px[x,y] > 40)
    worst = max(worst, l, r); det.append(f"{l}/{r}")
print(f"S={s}: worst_edge={worst} per-frame L/R={det}")
PY
done
fuser -k 9016/tcp 2>/dev/null
