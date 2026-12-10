#!/usr/bin/env python3
"""Encode QA: extract frames from the FINISHED master at 45%/90% through a
sample of beats (every Nth beat + the first beat of every block), tile contact
sheets, and write the phone-scale set (405x720) for legibility checks.

Usage: encode-qa.py [--every 5] [--phone 9]
"""
import argparse
import json
import pathlib
import subprocess

from PIL import Image

ROOT = pathlib.Path("/home/thinh/proj/youtube/scene-compiler-race")
MASTER = ROOT / "output/race-conditions-explained.mp4"
QA = ROOT / "qa-encode"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--every", type=int, default=5)
    ap.add_argument("--phone", type=int, default=9)
    args = ap.parse_args()

    man = json.loads((ROOT / "out/beat-manifest.json").read_text())
    beats = [(bi, b) for bi, bl in enumerate(man["blocks"]) for b in bl["beats"]]
    picks = []
    seen_blocks = set()
    for i, (bi, b) in enumerate(beats):
        first = bi not in seen_blocks
        seen_blocks.add(bi)
        if first or i % args.every == 0:
            picks.append((i, bi, b))

    QA.mkdir(exist_ok=True)
    rows = []
    for n, (i, bi, b) in enumerate(picks):
        for frac in (0.45, 0.90):
            t = b["t0"] + (b["t1"] - b["t0"]) * frac
            p = QA / f"e{i:03d}_{int(frac*100)}.png"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(MASTER),
                            "-frames:v", "1", str(p)], check=False)
            rows.append((i, bi, frac, t, str(p)))
    print(f"extracted {len(rows)} encode frames from {len(picks)} beats")

    # contact sheets: 6 per sheet (2x3), downscaled 640x360
    tiles = [r for r in rows if pathlib.Path(r[4]).exists()]
    for s in range(0, len(tiles), 6):
        sheet = Image.new("RGB", (1280, 1080))
        for k, r in enumerate(tiles[s:s + 6]):
            im = Image.open(r[4]).resize((640, 360))
            sheet.paste(im, ((k % 2) * 640, (k // 2) * 360))
        out = QA / f"sheet{s//6:02d}.png"
        sheet.save(out)
        print("sheet", out)

    # phone scale: N evenly spread frames, 405x720 (top-70% stage + caption band)
    ph = QA / "phone"
    ph.mkdir(exist_ok=True)
    step = max(1, len(beats) // args.phone)
    for k in range(args.phone):
        b = beats[min(len(beats) - 1, k * step)][1]
        t = b["t0"] + (b["t1"] - b["t0"]) * 0.6
        f = ph / f"phone{k:02d}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(MASTER),
                        "-frames:v", "1", "-vf", "scale=405:-1,pad=405:720:(ow-iw)/2:(oh-ih)/2:color=#0A0D0B", str(f)], check=False)
    print("phone frames:", len(list(ph.glob('*.png'))))


if __name__ == "__main__":
    main()
