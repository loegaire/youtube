#!/usr/bin/env python3
"""Focus-sync audit — capture + OCR pass (FOCUS-SYNC GATE, scene-compiler.md).

For every beat of the master:
  * frame at the beat's focus moment (80% through the beat window)
  * OCR the stage area (caption band excluded) with boxes
  * locate the focus cue (the #FFD98E highlight rectangle) and OCR inside it

Writes out/focus-audit-ocr.json  (per-beat OCR evidence). Verdicts come from
tools/focus_verdict_trav.py.
"""
from __future__ import annotations

import argparse
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

HERE = Path(__file__).resolve().parent.parent
OCR = RapidOCR()
HILITE = np.array([0xFF, 0xD9, 0x8E], dtype=np.int16)


def ocr_image(img: Image.Image):
    res, _ = OCR(np.asarray(img.convert("RGB")))
    out = []
    for box, txt, conf in (res or []):
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        out.append({
            "txt": str(txt),
            "x0": int(min(xs)), "x1": int(max(xs)),
            "y0": int(min(ys)), "y1": int(max(ys)),
            "conf": float(conf),
        })
    return out


def find_cue(arr: np.ndarray):
    """Locate the highlight rectangle: two dense horizontal #FFD98E rules."""
    d = np.abs(arr.astype(np.int16) - HILITE).sum(axis=2)
    mask = d < 45  # near-exact highlight colour (survives the yuv encode)
    if mask.sum() < 120:
        return None
    ys, xs = np.where(mask)
    rows = np.bincount(ys, minlength=arr.shape[0])
    strong = np.where(rows > max(24, 0.35 * rows.max()))[0]
    if len(strong) < 2:
        return None
    # group contiguous rows: the top and bottom border rules
    groups, cur = [], [strong[0]]
    for y in strong[1:]:
        if y - cur[-1] <= 3:
            cur.append(y)
        else:
            groups.append(cur)
            cur = [y]
    groups.append(cur)
    if len(groups) < 2:
        return None
    y0, y1 = int(groups[0][0]), int(groups[-1][-1])
    sel = xs[(ys >= y0) & (ys <= y1)]
    if len(sel) < 60:
        return None
    x0, x1 = int(sel.min()), int(sel.max())
    # a cue border must enclose a real area, not be a stray rule
    if (x1 - x0) < 60 or (y1 - y0) < 10:
        return None
    return {"x0": x0, "x1": x1, "y0": y0, "y1": y1}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--master", default=str(HERE.parent / "path-traversal/output/path-traversal-explained.mp4"))
    ap.add_argument("--frames", default=str(HERE / "qa-focus/frames"))
    ap.add_argument("--out", default=str(HERE / "out/focus-audit-ocr.json"))
    ap.add_argument("--only", default="")  # comma beat numbers, for probing
    ap.add_argument("--stage-bottom", type=int, default=880)
    args = ap.parse_args()

    data = json.loads((HERE / "out/focus-audit-input.json").read_text())
    frames = Path(args.frames)
    frames.mkdir(parents=True, exist_ok=True)
    only = {int(x) for x in args.only.split(",") if x.strip()}

    recs = []
    for b in data["beats"]:
        if only and b["n"] not in only:
            continue
        t = min(b["t0"] + 0.8 * (b["t1"] - b["t0"]), b["t1"] - 0.08)
        png = frames / f"b{b['n']:03d}.png"
        if not png.exists():
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-ss", f"{t:.3f}", "-i", args.master,
                            "-frames:v", "1", str(png)], check=True)
        img = Image.open(png).convert("RGB")
        stage = img.crop((0, 0, img.width, args.stage_bottom))
        arr = np.asarray(stage)
        cue = find_cue(arr)
        boxes = ocr_image(stage)
        cue_boxes = [x for x in boxes if cue and x["x1"] >= cue["x0"] - 6 and x["x0"] <= cue["x1"] + 6
                     and x["y1"] >= cue["y0"] - 6 and x["y0"] <= cue["y1"] + 6]
        cue_zoom = []
        if cue and cue["x1"] - cue["x0"] >= 80:
            pad = 4
            crop = stage.crop((max(0, cue["x0"] - pad), max(0, cue["y0"] - pad),
                               min(stage.width, cue["x1"] + pad), min(stage.height, cue["y1"] + pad)))
            crop = crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS)
            cue_zoom = [x["txt"] for x in ocr_image(crop)]
        recs.append({
            "n": b["n"], "block": b["block"], "el": b["el"], "el_type": b["el_type"],
            "focus": b["focus"], "reveal": b["reveal"], "shot": b["shot"],
            "t0": b["t0"], "t1": b["t1"], "t": round(t, 3),
            "spoken": b["spoken"], "cap": b["cap"],
            "cue": cue,
            "cue_text": " | ".join(dict.fromkeys([x["txt"] for x in cue_boxes] + cue_zoom)),
            "stage_text": " | ".join(f'{x["txt"]}@{x["x0"]},{x["y0"]}' for x in boxes),
        })
        print(f'{b["n"]:3d} b{b["block"]:02d} {b["el"]}:{b["focus"]:<10} cue={"yes" if cue else "NO "} '
              f'spoken={b["spoken"][:48]!r} cue_text={recs[-1]["cue_text"][:60]!r}', flush=True)

    Path(args.out).write_text(json.dumps(recs, indent=1, ensure_ascii=False))
    print(f"wrote {args.out} ({len(recs)} beats)")


if __name__ == "__main__":
    main()
