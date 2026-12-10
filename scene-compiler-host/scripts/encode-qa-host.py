#!/usr/bin/env python3
"""Encode QA for the HTTP Host Header master: 45%/90% through a beat sample,
contact sheets + phone-scale 405x720 legibility set."""
import argparse
import json
import pathlib
import subprocess

from PIL import Image

ROOT = pathlib.Path("/home/thinh/proj/youtube/scene-compiler-host")
MASTER = ROOT / "output/http-host-header-explained.mp4"
QA = ROOT / "qa-encode"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--every", type=int, default=6)
    ap.add_argument("--phone", type=int, default=9)
    args = ap.parse_args()

    man = json.loads((ROOT / "out/beat-manifest.json").read_text())
    beats = [(bi, b) for bi, bl in enumerate(man["blocks"]) for b in bl["beats"]]
    picks = []
    seen = set()
    for i, (bi, b) in enumerate(beats):
        first = bi not in seen
        seen.add(bi)
        if first or i % args.every == 0:
            picks.append((i, bi, b))

    QA.mkdir(exist_ok=True)
    rows = []
    for n, (i, bi, b) in enumerate(picks):
        for frac in (0.45, 0.90):
            t = b["t0"] + (b["t1"] - b["t0"]) * frac
            out = QA / f"e{i:03d}_{int(frac*100)}.png"
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(MASTER),
                            "-frames:v", "1", str(out)], check=True)
            rows.append({"beat": i, "block": bi + 1, "t": round(t, 3), "png": str(out)})

    # contact sheets, 6 per sheet at 480x270
    pngs = [r["png"] for r in rows]
    for s in range(0, len(pngs), 6):
        chunk = pngs[s:s + 6]
        sheet = Image.new("RGB", (3 * 480, 2 * 270), (10, 13, 11))
        for k, p in enumerate(chunk):
            sheet.paste(Image.open(p).resize((480, 270)), ((k % 3) * 480, (k // 3) * 270))
        sheet.save(QA / f"sheet{s//6:02d}.png")

    # phone scale: one frame early, middle, late in the master
    dur = beats[-1][1]["t1"]
    for k in range(args.phone):
        t = 12 + (dur - 24) * k / max(1, args.phone - 1)
        full = QA / f"phone_full_{k}.png"
        out = QA / f"phone_{k}.png"
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", str(MASTER),
                        "-frames:v", "1", str(full)], check=True)
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(full), "-vf",
                        "scale=405:-1,pad=405:720:(ow-iw)/2:(oh-ih)/2:color=0x0a0d0b",
                        str(out)], check=True)

    (QA / "jobs.json").write_text(json.dumps(rows, indent=1))
    print(f"frames={len(rows)} sheets={(len(pngs)+5)//6} phone={args.phone}")


if __name__ == "__main__":
    main()
