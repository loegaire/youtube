#!/usr/bin/env python3
"""Focus-sync audit — capture + OCR pass (FOCUS-SYNC GATE, scene-compiler.md).

For every beat of the master:
  * frame at the beat's focus moment (80% through the beat window)
  * OCR the stage area (caption band excluded) with boxes
  * locate the focus cue (the #FFD98E highlight rectangle) and OCR inside it

Writes out/focus-audit-ocr-host.json (per-beat OCR evidence). Verdicts come
from tools/focus_verdict2_host.py (the refined rule).
"""
from __future__ import annotations

import argparse
import json
import subprocess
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
    """Locate the highlight rectangle: two dense horizontal #FFD98E rules.
    Falls back to the mask's percentile bbox when the rule-pair test fails
    (a cue whose lower edge is partly covered by panel art still has a clean
    bounding rectangle)."""
    d = np.abs(arr.astype(np.int16) - HILITE).sum(axis=2)
    mask = d < 45  # near-exact highlight colour (survives the yuv encode)
    if mask.sum() < 120:
        return None
    ys, xs = np.where(mask)
    rows = np.bincount(ys, minlength=arr.shape[0])
    strong = np.where(rows > max(24, 0.35 * rows.max()))[0]
    if len(strong) >= 2:
        groups, cur = [], [strong[0]]
        for y in strong[1:]:
            if y - cur[-1] <= 3:
                cur.append(y)
            else:
                groups.append(cur)
                cur = [y]
        groups.append(cur)
        if len(groups) >= 2:
            y0, y1 = int(groups[0][0]), int(groups[-1][-1])
            sel = xs[(ys >= y0) & (ys <= y1)]
            if len(sel) >= 60:
                x0, x1 = int(sel.min()), int(sel.max())
                if (x1 - x0) >= 60 and (y1 - y0) >= 10:
                    return {"x0": x0, "x1": x1, "y0": y0, "y1": y1}
    x0, x1 = int(np.percentile(xs, 0.3)), int(np.percentile(xs, 99.7))
    y0, y1 = int(np.percentile(ys, 0.3)), int(np.percentile(ys, 99.7))
    if x1 - x0 < 40 or y1 - y0 < 8:
        return None
    return {"x0": x0, "x1": x1, "y0": y0, "y1": y1}


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--master", default=str(HERE / "output/http-host-header-explained.mp4"))
    ap.add_argument("--frames", default=str(HERE / "qa-focus/frames"))
    ap.add_argument("--out", default=str(HERE / "out/focus-audit-ocr-host.json"))
    ap.add_argument("--input", default=str(HERE / "out/focus-audit-input.json"))
    ap.add_argument("--only", default="")  # comma beat numbers, for probing
    ap.add_argument("--stage-bottom", type=int, default=880)
    args = ap.parse_args()

    data = json.loads(Path(args.input).read_text())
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
        if cue and cue["x1"] - cue["x0"] >= 40:
            pad = 8
            crop = stage.crop((max(0, cue["x0"] - pad), max(0, cue["y0"] - pad),
                               min(stage.width, cue["x1"] + pad), min(stage.height, cue["y1"] + pad)))
            # rapidocr's detector scales a frame down to max ~960 px, so a wide
            # low crop (a card blurb, a stage row) loses its 17-20 px text and
            # reads as nothing. Tile wide crops and fatten each tile so the text
            # lands at ~2.5x native, where the detector finds it.
            h = max(1, crop.height)
            # pass 1: one fattened copy (fast; enough for normal-size cues)
            up = min(3.0, max(2.0, 150.0 / h))
            q = crop.resize((int(crop.width * up), int(crop.height * up)), Image.LANCZOS)
            cue_zoom = [b["txt"] for b in ocr_image(q)]
            if not cue_zoom:
                # pass 2: tile a wide/low-contrast crop so the detector keeps
                # the 15-20 px text (it downscales frames to max ~960 px)
                up = min(6.0, max(2.0, 400.0 / h))
                step = max(240, int(1500 / up))
                x0 = 0
                while x0 < crop.width:
                    tile = crop.crop((x0, 0, min(crop.width, x0 + step), crop.height))
                    q = tile.resize((int(tile.width * up), int(tile.height * up)), Image.LANCZOS)
                    cue_zoom += [b["txt"] for b in ocr_image(q)]
                    if x0 + step >= crop.width:
                        break
                    x0 += step - 40
        recs.append({
            "n": b["n"], "block": b["block"], "el": b["el"], "el_type": b.get("el_type", ""),
            "focus": b["focus"], "reveal": b["reveal"], "shot": b["shot"],
            "t0": b["t0"], "t1": b["t1"], "t": round(t, 3),
            "spoken": b["spoken"], "cap": b["cap"],
            "cue": cue,
            "cue_text": " | ".join(dict.fromkeys([x["txt"] for x in cue_boxes] + cue_zoom)),
            "stage_text": " | ".join(f'{x["txt"]}@{x["x0"]},{x["y0"]}' for x in boxes),
        })
        print(f'{b["n"]:3d} b{b["block"]:02d} {b["el"]}:{b["focus"]:<10} '
              f'cue={"yes" if cue else "NO "} spoken={b["spoken"][:44]!r} '
              f'cue_text={recs[-1]["cue_text"][:56]!r}', flush=True)

    Path(args.out).write_text(json.dumps(recs, indent=1, ensure_ascii=False))
    print(f"wrote {args.out} ({len(recs)} beats)")


if __name__ == "__main__":
    main()
