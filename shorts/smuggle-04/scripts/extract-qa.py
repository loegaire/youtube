#!/usr/bin/env python3
"""Extract QA frames from the FINISHED mp4 (one ffmpeg call per frame).

Reads encode-qa-jobs.json ([[shot, seconds], ...]) and writes
<out>/frame_XXXXXX.png + <out>/labels.json for scripts/tile.py.

Usage: python3 scripts/extract-qa.py output/xxe-explained.mp4 eqa
"""
import json
import pathlib
import subprocess
import sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
master = sys.argv[1] if len(sys.argv) > 1 else "output/xxe-explained.mp4"
outdir = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "eqa")
outdir.mkdir(exist_ok=True)
jobs = json.loads((ROOT / "encode-qa-jobs.json").read_text())
labels = []
for i, (shot, t) in enumerate(jobs):
    p = outdir / f"frame_{i:06d}.png"
    # ONE -ss/-i pair per call: multiple pairs all read the first input
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(ROOT / master),
         "-frames:v", "1", str(p)],
        check=True)
    labels.append({"file": p.name, "label": f"shot {shot} t={t}"})
(outdir / "labels.json").write_text(json.dumps(labels))
print(f"{len(labels)} frames -> {outdir}")
