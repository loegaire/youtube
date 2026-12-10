#!/usr/bin/env python3
"""Dev-only coverage probe: reproduce qa_coverage.py's per-cue check on stills
captured from the preview player, without rendering the master.

For every caption cue it samples the same 20/50/80% times, OCRs the top-70%
stage crop with the same rapidocr model, and applies qa_coverage.entities() /
on_screen(). Chunked so the 261-scene project never OOMs one tab.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SKILL = Path("/home/thinh/.hermes/skills/youtube-video-pipeline/scripts")
sys.path.insert(0, str(SKILL))
sys.path.insert(0, str(HERE / "tools"))

import numpy as np  # noqa: E402
from PIL import Image  # noqa: E402
from rapidocr_onnxruntime import RapidOCR  # noqa: E402
import qa_coverage as qc  # noqa: E402

OCR = RapidOCR()
CROP = 0.70


def ocr_png(png: Path) -> str:
    img = Image.open(png).convert("L")
    h = img.height
    img = img.crop((0, 0, img.width, int(h * CROP)))
    tmp = png.with_suffix(".crop.png")
    img.save(tmp)
    res, _ = OCR(str(tmp))
    txt = re.sub(r"\s+", " ", " ".join(x[1] for x in (res or []))).strip().lower()
    tmp.unlink(missing_ok=True)
    return txt


def build_chunk(start: int, end: int, full: str, lines: list[str], ids: list[str]):
    chunk = (
        "// TEMP coverage-probe project\n"
        'import { makeProject } from "@motion-canvas/core";\n'
        + "\n".join(lines[start:end])
        + f"\n\nexport default makeProject({{\n  scenes: [{', '.join(ids[start:end])}],\n"
        '  audio: "../oauth/narration-real.wav",\n});\n'
    )
    (HERE / "src/project.ts").write_text(chunk)
    r = subprocess.run(["npm", "run", "build"], cwd=HERE, capture_output=True, text=True)
    if r.returncode != 0:
        print(r.stdout[-1500:]); print(r.stderr[-1500:])
        raise SystemExit("build failed")


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--chunk", type=int, default=55)
    ap.add_argument("--out", default="qa-probe/cov")
    ap.add_argument("--cues", default="")
    ap.add_argument("--fresh", action="store_true")
    args = ap.parse_args()
    out = HERE / args.out
    out.mkdir(parents=True, exist_ok=True)

    manifest = json.loads((HERE / "out/beat-manifest.json").read_text())
    beats = [b for blk in manifest["blocks"] for b in blk["beats"]]
    cues = qc.parse_srt(str(HERE / "captions.srt"))
    only = {int(x) for x in args.cues.split(",") if x.strip()} if args.cues else None

    project_path = HERE / "src/project.ts"
    full = project_path.read_text()
    lines = [l for l in full.splitlines() if l.startswith("import s")]
    ids = [re.match(r"import (s\d+)", l).group(1) for l in lines]

    # sample times per cue
    todo = []
    for i, c in enumerate(cues):
        if only and i not in only:
            continue
        span = max(0.4, c["end"] - c["start"])
        todo.append((i, c, [round(c["start"] + span * f, 2) for f in (0.2, 0.5, 0.8)]))
    times = sorted({t for _, _, ts in todo for t in ts})
    # map time -> scene index
    sidx = {}
    for t in times:
        sidx[t] = next((k for k, b in enumerate(beats) if b["t0"] <= t < b["t1"]), len(beats) - 1)

    # chunks over scene indices; each chunk keeps its own t0 for frame math
    findings = {}
    try:
        for cstart in range(0, len(beats), args.chunk):
            cend = min(len(beats), cstart + args.chunk)
            sel = [t for t in times if cstart <= sidx[t] < cend]
            if not sel:
                continue
            t0 = beats[cstart]["t0"]
            build_chunk(cstart, cend, full, lines, ids)
            frames = [round((t - t0) * 60) for t in sel]
            r = subprocess.run(
                ["node", "../oauth/scripts/capture-frames.mjs", "--url", "http://127.0.0.1:9032/",
                 "--frames", ",".join(str(f) for f in frames), "--out", str(out)],
                cwd=HERE, capture_output=True, text=True, timeout=900,
            )
            if r.returncode != 0:
                print(r.stdout[-800:]); print(r.stderr[-800:])
                raise SystemExit("capture failed")
            saved = sorted(out.glob("frame_*.png"))
            # capture names by frame number; rebuild map frame->t
            byframe = {}
            for png in saved:
                n = int(re.search(r"frame_(\d+)", png.name).group(1))
                byframe[n] = png
            for t in sel:
                fr = round((t - t0) * 60)
                png = byframe.get(fr)
                if not png:
                    print("MISSING frame", t); continue
                dst = out / f"t_{t:.2f}.png"
                if args.fresh or not dst.exists():
                    png.replace(dst)
                findings[t] = ocr_png(dst) if dst.exists() else ""
            # remove leftovers
            for png in out.glob("frame_*.png"):
                png.unlink()
            print(f"[chunk scenes {cstart + 1}-{cend}] captured {len(sel)} stills")
    finally:
        project_path.write_text(full)

    # score
    fails = 0
    for i, c, ts in todo:
        ents = qc.entities(c["text"])
        all_text = " ".join(findings.get(t, "") for t in ts)
        missing = sorted(e for e in ents if not qc.on_screen(e, all_text))
        words = len(c["text"].split())
        bad = bool(ents and missing and words >= 4)
        if bad:
            fails += 1
            print(f"FAIL {i:2d} [{c['start']:.2f}-{c['end']:.2f}] missing={missing}")
            print(f"      {c['text'][:70]}")
        elif missing:
            print(f"warn {i:2d} missing={missing}")
    print(f"\nprobe: {len(todo) - fails}/{len(todo)} cues pass")
    (out / "probe_report.json").write_text(json.dumps(
        {str(k): v for k, v in findings.items()}, indent=1))


if __name__ == "__main__":
    main()
