#!/usr/bin/env bash
set -uo pipefail
for spec in "deser-03-detect:89.6" "deser-04-fix:96.77" "deser-02-lab:152.5" "deser-01-cookie:155.47"; do
  name=${spec%%:*}; span=${spec##*:}
  cd "/home/thinh/proj/youtube/shorts/$name" || exit 1
  fuser -k 9014/tcp 2>/dev/null; sleep 1
  nohup npx vite --host 127.0.0.1 --config vite.preview.config.ts --port 9014 --strictPort > preview9014.log 2>&1 &
  for i in $(seq 1 40); do curl -sf -m 2 -o /dev/null http://127.0.0.1:9014/ && break; sleep 1; done
  python3 - "$name" "$span" <<'PY'
import subprocess, sys
from PIL import Image
name, span = sys.argv[1], float(sys.argv[2])
frames = [int(span*30*f) for f in (0.15, 0.45, 0.8)]
subprocess.run(["node","scripts/capture-frames.mjs","--url","http://127.0.0.1:9014/",
                "--frames",",".join(map(str,frames)),"--out","qa-restage"],capture_output=True)
for f in frames:
    p = f"qa-restage/frame_{f:06d}.png"
    try: im = Image.open(p)
    except OSError: continue
    im.resize((405,720), Image.Resampling.LANCZOS).save(p.replace(".png","-phone.png"))
print(name, "probed", frames)
PY
done
fuser -k 9014/tcp 2>/dev/null
echo PROBE4 DONE
