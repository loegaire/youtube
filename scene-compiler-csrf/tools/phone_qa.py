#!/usr/bin/env python3
"""Phone-scale QA: 405x720 letterboxed stills, OCR at native width.

For each time: grab the master frame, measure text extents on the 1920 frame
(left/right overflow), downscale-letterbox to 405x720 and OCR the whole frame
plus the caption band at native 405 px. Reports any text touching the left or
right edge and the widest line.
"""
from __future__ import annotations

import argparse
import re
import subprocess
from pathlib import Path

import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

OCR = RapidOCR()


def ocr(png: Path):
    res, _ = OCR(str(png))
    out = []
    for box, txt, conf in (res or []):
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        out.append({"txt": txt, "x0": min(xs), "x1": max(xs), "y0": min(ys), "y1": max(ys)})
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("master")
    ap.add_argument("--times", default="12,70,130,200,270,340,410,480,550")
    ap.add_argument("--out", default="qa-phone-final")
    args = ap.parse_args()
    out = Path(args.out)
    out.mkdir(parents=True, exist_ok=True)
    times = [float(x) for x in args.times.split(",")]
    print(f"master {args.master}")
    worst = []
    for t in times:
        f = out / f"f_{t:g}.png"
        ph = out / f"ph_{t:g}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", str(t), "-i", args.master,
                        "-frames:v", "1", str(f)], check=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(f), "-vf",
                        "scale=405:-1:flags=lanczos,pad=405:720:0:(720-ih)/2:color=black",
                        str(ph)], check=True)
        full = ocr(f)
        xs0 = min((x["x0"] for x in full), default=0)
        xs1 = max((x["x1"] for x in full), default=0)
        left = [x["txt"] for x in full if x["x0"] < 8]
        right = [x["txt"] for x in full if x["x1"] > 1912]
        # phone: legibility + caption band (y 560..700 of 720)
        im = Image.open(ph).convert("L")
        a = np.asarray(im)
        band = im.crop((0, 400, 405, 480))
        band.save(out / f"cap_{t:g}.png")
        btxt = re.sub(r"\s+", " ", " ".join(x["txt"] for x in ocr(out / f"cap_{t:g}.png"))).strip()
        # text touching phone edges
        pl = [x["txt"] for x in ocr(ph) if x["x0"] < 1.5]
        print(f"t={t:5.0f}  full x {xs0:4.0f}-{xs1:4.0f}  left-edge={left}  right-edge={right}")
        print(f"        phone left-edge={pl}  caption405={btxt[:80]!r}")
        if left or pl:
            worst.append((t, left or pl))
    print("\nedge fragments:", worst if worst else "none")


if __name__ == "__main__":
    main()
