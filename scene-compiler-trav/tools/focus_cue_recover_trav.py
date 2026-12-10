#!/usr/bin/env python3
"""Re-detect the focus cue from already-captured frames and re-OCR its box.

The first detector required a row to be dense with #FFD98E pixels; a wide cue
whose top rule is broken by panel content (or a very thin row region) can fall
under that threshold even though the border is on screen. This pass finds the
longest horizontal highlight RUNS (a border rule) instead, groups them into the
top/bottom edges of the cue, and re-OCRs the crop at 2x.
"""
from __future__ import annotations

import json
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
        out.append({"txt": str(txt), "x0": int(min(xs)), "x1": int(max(xs)),
                    "y0": int(min(ys)), "y1": int(max(ys)), "conf": float(conf)})
    return out


def find_cue_runs(arr: np.ndarray):
    d = np.abs(arr.astype(np.int16) - HILITE).sum(axis=2)
    mask = d < 60
    if mask.sum() < 80:
        return None
    rows = []
    for y in range(140, mask.shape[0]):
        xs = np.where(mask[y])[0]
        if len(xs) < 18:
            continue
        # longest consecutive run in this row
        best, cur, start, bs = 0, 1, xs[0], xs[0]
        for a, b in zip(xs, xs[1:]):
            if b - a <= 2:
                cur += 1
            else:
                if cur > best:
                    best, bs = cur, start
                cur, start = 1, b
        if cur > best:
            best, bs = cur, start
        if best >= 18:
            rows.append((y, bs, bs + best))
    if not rows:
        return None
    ys = sorted({r[0] for r in rows})
    groups, cur = [], [ys[0]]
    for y in ys[1:]:
        if y - cur[-1] <= 4:
            cur.append(y)
        else:
            groups.append(cur)
            cur = [y]
    groups.append(cur)
    if len(groups) < 2:
        return None
    y0, y1 = groups[0][0], groups[-1][-1]
    xs_all = np.where(mask[y0:y1 + 1].any(axis=0))[0]
    x0, x1 = int(xs_all.min()), int(xs_all.max())
    if x1 - x0 < 20 or y1 - y0 < 6:
        return None
    return {"x0": x0, "x1": x1, "y0": y0, "y1": y1}


def main() -> None:
    frames = Path(sys.argv[1] if len(sys.argv) > 1 else HERE / "qa-focus2/frames")
    path = Path(sys.argv[2] if len(sys.argv) > 2 else HERE / "out/focus-audit-ocr2.json")
    recs = json.loads(path.read_text())
    only = {int(x) for x in (sys.argv[3].split(",") if len(sys.argv) > 3 else []) if x}
    fixed = 0
    for r in recs:
        if only and r["n"] not in only:
            continue
        png = frames / f"b{r['n']:03d}.png"
        img = Image.open(png).convert("RGB")
        stage = img.crop((0, 0, img.width, 880))
        arr = np.asarray(stage)
        cue = find_cue_runs(arr)
        if not cue:
            r["cue"] = None
            r["cue_text"] = ""
            continue
        texts = []
        pad = 5
        crop = stage.crop((max(0, cue["x0"] - pad), max(0, cue["y0"] - pad),
                           min(stage.width, cue["x1"] + pad), min(stage.height, cue["y1"] + pad)))
        crop = crop.resize((crop.width * 2, crop.height * 2), Image.LANCZOS)
        texts = [x["txt"] for x in ocr_image(crop)]
        boxes = ocr_image(stage)
        inner = [x["txt"] for x in boxes
                 if x["x1"] >= cue["x0"] - 6 and x["x0"] <= cue["x1"] + 6
                 and x["y1"] >= cue["y0"] - 6 and x["y0"] <= cue["y1"] + 6]
        merged = list(dict.fromkeys(inner + texts))
        if not r.get("cue"):
            fixed += 1
        r["cue"] = cue
        r["cue_text"] = " | ".join(merged)
        r["stage_text"] = " | ".join(f'{x["txt"]}@{x["x0"]},{x["y0"]}' for x in boxes)
    path.write_text(json.dumps(recs, indent=1, ensure_ascii=False))
    still = sum(1 for r in recs if not r.get("cue"))
    print(f"cue recovered on {fixed} beats; still undetected: {still}")


if __name__ == "__main__":
    main()
