#!/usr/bin/env python3
"""Parallel final audit: cue-box crop OCR across 8 workers, then verdicts."""
import json
import sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent


def work(args):
    png, box = args
    from PIL import Image
    import re
    from rapidocr_onnxruntime import RapidOCR
    ocr = RapidOCR()
    im = Image.open(png).convert("RGB")
    x0, y0, x1, y1 = box
    pad = max(6, int((y1 - y0) * 0.3))
    c = im.crop((max(0, x0 - pad), max(0, y0 - pad), min(im.width, x1 + pad), min(im.height, y1 + pad)))
    if c.width < 20 or c.height < 10:
        return ""
    best = ""
    for up in (2, 3):
        d = c.resize((c.width * up, c.height * up), Image.LANCZOS)
        import os
        t = Path(f"/tmp/pa_{os.getpid()}.png")
        d.save(t)
        res, _ = ocr(str(t))
        s = re.sub(r"\s+", " ", " ".join(a for _, a, _ in (res or []))).strip().lower()
        if len(s) > len(best):
            best = s
        if len(best) >= 10:
            break
    return best


def main():
    tag = sys.argv[1] if len(sys.argv) > 1 else "final"
    sys.path.insert(0, str(HERE / "tools"))
    from focus_audit import cue_box
    rows = json.loads((HERE / "qa-focus/post/verdicts.json").read_text())
    jobs, idx = [], []
    for i, r in enumerate(rows):
        png = HERE / f"qa-focus/{tag}/frames/f_{i:06d}.png"
        box = cue_box(png)
        jobs.append((str(png), box))
        idx.append((i, box))
    with ProcessPoolExecutor(max_workers=8) as ex:
        texts = list(ex.map(work, [(j, b) for j, b in jobs if b], chunksize=4))
    it = iter(texts)
    out = []
    for i, (r, (j, box)) in enumerate(zip(rows, jobs)):
        txt = next(it) if box else ""
        out.append({**r, "box": box, "ocr": txt})
    (HERE / f"qa-focus/{tag}/ocr-parallel.json").write_text(json.dumps(out, ensure_ascii=False))
    print("done", len(out))


if __name__ == "__main__":
    main()
