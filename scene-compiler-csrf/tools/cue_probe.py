#!/usr/bin/env python3
"""Coverage probe on PREVIEW stills (no render): OCR the top-70% stage crop the
same way qa_coverage.py does, print which cues still miss an entity.

  /usr/bin/python3 tools/cue_probe.py --cues 16,23,27,45 [--times t1,t2,...]
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, "/home/thinh/.hermes/skills/youtube-video-pipeline/scripts")
import qa_coverage as qc  # noqa: E402

from rapidocr_onnxruntime import RapidOCR  # noqa: E402

OCR = RapidOCR()


def ocr_png(p: Path) -> str:
    im = Image.open(p).convert("L")
    crop = im.crop((0, 0, im.width, int(im.height * 0.70)))
    res, _ = OCR(np.asarray(crop))
    return re.sub(r"\s+", " ", " ".join(x[1] for x in (res or []))).strip().lower()


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--cues", default="")
    ap.add_argument("--times", default="")
    ap.add_argument("--url", default="http://127.0.0.1:9037/")
    ap.add_argument("--out", default="qa-cueprobe")
    args = ap.parse_args()
    out = ROOT / args.out
    out.mkdir(exist_ok=True)

    cues = qc.parse_srt(str(ROOT / "captions.srt"))
    todo = []
    if args.times:
        for t in [float(x) for x in args.times.split(",") if x.strip()]:
            todo.append((None, t))
    for i in [int(x) for x in args.cues.split(",") if x.strip()]:
        c = cues[i]
        span = max(0.4, c["end"] - c["start"])
        for f in (0.2, 0.5, 0.8):
            todo.append((i, c["start"] + span * f))
    frames = sorted({round(t * 60) for _i, t in todo})
    r = subprocess.run(["node", "scripts/capture-frames.mjs", "--url", args.url,
                        "--frames", ",".join(str(f) for f in frames), "--out", str(out)],
                       cwd=ROOT, capture_output=True, text=True, timeout=900)
    if r.returncode != 0:
        print(r.stdout[-800:], r.stderr[-800:])
        raise SystemExit("capture failed")
    findings = {}
    for p in sorted(out.glob("frame_*.png")):
        n = int(re.search(r"frame_(\d+)", p.name).group(1))
        findings[n] = ocr_png(p)
    by_cue: dict[int, list[str]] = {}
    for i, t in todo:
        f = round(t * 60)
        txt = findings.get(f, "")
        if i is None:
            print(f"t={t:7.2f} | {txt[:190]}")
            continue
        c = cues[i]
        by_cue.setdefault(i, []).append(txt)
        print(f"cue {i:02d} t={t:7.2f} frame_missing="
              f"{sorted(e for e in qc.entities(c['text']) if not qc.on_screen(e, txt))}"
              f" | {txt[:110]}")
    print()
    for i, texts in by_cue.items():
        c = cues[i]
        all_text = " ".join(texts)          # qa_coverage joins the cue's frames
        ents = qc.entities(c["text"])
        missing = sorted(e for e in ents if not qc.on_screen(e, all_text))
        print(f"CUE {i:02d} -> {'PASS' if not missing else 'FAIL ' + str(missing)}")


if __name__ == "__main__":
    main()
