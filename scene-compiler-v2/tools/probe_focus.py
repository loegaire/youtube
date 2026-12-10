#!/usr/bin/env python3
"""Quick preview probe: build a scene subset, capture beat frames, check that
the amber focus box sits inside the focused element's transformed frame and
read what it covers. Usage: probe_focus.py <n_scenes> <port> [beats...]"""
import json
import re
import subprocess
import sys
import time
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
sys.path.insert(0, str(HERE / "tools"))
from focus_audit import cue_box, ocr  # noqa: E402
from focus_geom import pose  # noqa: E402

n = int(sys.argv[1]) if len(sys.argv) > 1 else 40
port = int(sys.argv[2]) if len(sys.argv) > 2 else 9041
man = json.loads((HERE / "out/beat-manifest.json").read_text())
beats = [(bi, b) for bi, blk in enumerate(man["blocks"], 1) for b in blk["beats"]]
sel = [(bi, b) for bi, b in beats if (len(sys.argv) <= 3 or str(b["id"]) in sys.argv[3:])]
sel = [x for x in sel if x[1]["t0"] * 60 < n * 2.2 * 60][:40]

project = HERE / "src/project.ts"
full = project.read_text()
imports = [l for l in full.splitlines() if l.startswith("import s")]
ids = [re.match(r"import (s\d+)", l).group(1) for l in imports]
project.write_text(
    "// TEMP probe project\nimport { makeProject } from \"@motion-canvas/core\";\n"
    + "\n".join(imports[:n])
    + "\n\nexport default makeProject({\n  scenes: [" + ", ".join(ids[:n])
    + "],\n  audio: \"../narration-real.wav\",\n});\n"
)
r = subprocess.run(["npm", "run", "build"], cwd=HERE, capture_output=True, text=True)
if r.returncode != 0:
    print(r.stdout[-800:], r.stderr[-800:])
    project.write_text(full)
    raise SystemExit("build failed")

srv = subprocess.Popen(["npx", "vite", "--host", "127.0.0.1", "--config", "vite.preview.config.ts",
                        "--port", str(port), "--strictPort"], cwd=HERE,
                       stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
time.sleep(3)
out = HERE / "qa-focus" / f"probe-{port}"
frames = [round((b["t0"] + 0.58 * (b["t1"] - b["t0"])) * 60) for _, b in sel]
try:
    subprocess.run(["node", str(HERE / "../oauth/scripts/capture-frames.mjs"), "--url",
                    f"http://127.0.0.1:{port}/", "--frames", ",".join(map(str, frames)),
                    "--out", str(out)], cwd=HERE, check=True)
finally:
    srv.terminate()
    project.write_text(full)

for (bi, b), f in zip(sel, frames):
    png = out / f"frame_{str(f).zfill(6)}.png"
    if not png.exists():
        print(b["id"], "NO FRAME")
        continue
    els = man["blocks"][bi - 1]["elements"]
    fr = {e["id"]: e["frame"] for e in els}[b["el"]]
    sc, px, py = pose(b, els)
    ex0 = (fr["x"] - fr["w"] / 2) * sc + px + 960
    ex1 = (fr["x"] + fr["w"] / 2) * sc + px + 960
    ey0 = (fr["y"] - fr["h"] / 2) * sc + py + 540
    ey1 = (fr["y"] + fr["h"] / 2) * sc + py + 540
    box = cue_box(png)
    if not box:
        print(f"{b['id']} {b['el']}:{b['reveal']:<12} NO CUE BOX  (element {ex0:.0f},{ey0:.0f}-{ex1:.0f},{ey1:.0f})")
        continue
    inside = ex0 - 8 <= box[0] and box[2] <= ex1 + 8 and ey0 - 8 <= box[1] and box[3] <= ey1 + 8
    txt, conf = ocr(png, box)
    print(f"{b['id']} {b['el']}:{b['reveal']:<12} box={box} el=({ex0:.0f},{ey0:.0f},{ex1:.0f},{ey1:.0f}) "
          f"{'INSIDE' if inside else 'OUTSIDE'} ocr='{txt[:60]}'")
