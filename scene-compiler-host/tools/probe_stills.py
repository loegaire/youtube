#!/usr/bin/env python3
"""Dev-only still probe: render a small window of scenes to PNG and OCR them.

Usage:
  python3 tools/probe_stills.py --times 88,92 --tag b03

Writes qa-probe/<tag>/t_<time>.png plus t_<time>.txt (rapidocr stage-crop text)
and prints the text. Builds a temporary project.ts containing only the scenes
covering the requested times, then restores the full project.ts.

Requires the preview server on http://127.0.0.1:9032/ and `node` playwright.
"""
from __future__ import annotations

import argparse
import json
import os
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from rapidocr_onnxruntime import RapidOCR  # noqa: E402

OCR = RapidOCR()


def ocr_file(png: Path, crop_top: float = 0.70) -> str:
    img = Image.open(png).convert("L")
    if crop_top < 1.0:
        h = img.height
        img = img.crop((0, 0, img.width, int(h * crop_top)))
    tmp = png.with_suffix(".crop.png")
    img.save(tmp)
    res, _ = OCR(str(tmp))
    txt = re.sub(r"\s+", " ", " ".join(x[1] for x in (res or []))).strip().lower()
    tmp.unlink(missing_ok=True)
    return txt


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--times", required=True)
    ap.add_argument("--tag", default="probe")
    ap.add_argument("--margin", type=int, default=1)
    ap.add_argument("--keep-project", action="store_true")
    args = ap.parse_args()
    times = [float(x) for x in args.times.split(",")]

    manifest = json.loads((HERE / "out/beat-manifest.json").read_text())
    beats = [b for blk in manifest["blocks"] for b in blk["beats"]]
    idx = []
    for t in times:
        i = next((k for k, b in enumerate(beats) if b["t0"] <= t < b["t1"]), len(beats) - 1)
        idx.append(i)
    start = max(0, min(idx) - args.margin)
    end = min(len(beats), max(idx) + args.margin + 1)
    t0 = beats[start]["t0"]

    project_path = HERE / "src/project.ts"
    full = project_path.read_text()
    lines = [l for l in full.splitlines() if l.startswith("import s")]
    ids = [re.match(r"import (s\d+)", l).group(1) for l in lines]
    chunk = (
        "// TEMP probe project written by tools/probe_stills.py\n"
        'import { makeProject } from "@motion-canvas/core";\n'
        + "\n".join(lines[start:end])
        + f"\n\nexport default makeProject({{\n  scenes: [{', '.join(ids[start:end])}],\n"
        '  audio: "../narration-real.wav",\n});\n'
    )
    out = HERE / "qa-probe" / args.tag
    out.mkdir(parents=True, exist_ok=True)
    try:
        project_path.write_text(chunk)
        r = subprocess.run(["npm", "run", "build"], cwd=HERE, capture_output=True, text=True)
        if r.returncode != 0:
            print(r.stdout[-2000:])
            print(r.stderr[-2000:])
            raise SystemExit("build failed")
        frames = [round((t - t0) * 60) for t in sorted(times)]
        r = subprocess.run(
            ["node", "scripts/capture-frames.mjs", "--url", os.environ.get("PREVIEW_URL", "http://127.0.0.1:9036/"),
             "--frames", ",".join(str(f) for f in frames), "--out", str(out)],
            cwd=HERE, capture_output=True, text=True, timeout=420,
        )
        if r.returncode != 0:
            print(r.stdout[-1500:]); print(r.stderr[-1500:])
            raise SystemExit("capture failed")
        # rename frame_NNNNNN.png to t_<time>.png in order
        saved = sorted(out.glob("frame_*.png"))
        for t, png in zip(sorted(times), saved):
            dst = out / f"t_{t:g}.png"
            png.replace(dst)
            txt = ocr_file(dst)
            (out / f"t_{t:g}.txt").write_text(txt)
            print(f"== t={t:g}s  ({dst.name})")
            print("   ", txt)
    finally:
        if not args.keep_project:
            project_path.write_text(full)


if __name__ == "__main__":
    main()
