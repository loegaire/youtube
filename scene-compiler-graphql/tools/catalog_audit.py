#!/usr/bin/env python3
"""Catalog geometry audit: OCR every catalog still, flag text that touches the
frame edge (clipping), and text boxes that overlap each other badly.

    /usr/bin/python3 tools/catalog_audit.py qa-catalog
"""
import sys
from pathlib import Path

from rapidocr_onnxruntime import RapidOCR

ocr = RapidOCR()
d = Path(sys.argv[1] if len(sys.argv) > 1 else "qa-catalog")
files = sorted([p for p in d.glob("*.png") if not p.name.startswith("sheet")])
for f in files:
    res, _ = ocr(str(f))
    boxes = []
    for box, txt, conf in (res or []):
        xs = [p[0] for p in box]
        ys = [p[1] for p in box]
        boxes.append((min(xs), min(ys), max(xs), max(ys), txt, float(conf)))
    edge = [b for b in boxes if b[0] < 8 or b[2] > 1912]
    low = [b for b in boxes if b[5] < 0.5 and len(b[4]) > 3]
    # overlap between distinct text boxes (>40% of the smaller area)
    ov = []
    for i in range(len(boxes)):
        for j in range(i + 1, len(boxes)):
            a, b = boxes[i], boxes[j]
            ix = max(0, min(a[2], b[2]) - max(a[0], b[0]))
            iy = max(0, min(a[3], b[3]) - max(a[1], b[1]))
            if ix <= 0 or iy <= 0:
                continue
            inter = ix * iy
            amin = max(1, (a[2] - a[0]) * (a[3] - a[1]))
            bmin = max(1, (b[2] - b[0]) * (b[3] - b[1]))
            if inter / min(amin, bmin) > 0.4:
                ov.append((a[4][:18], b[4][:18]))
    print(f"{f.name}: boxes={len(boxes)} edge={len(edge)} lowconf={len(low)} overlaps={len(ov)}")
    for e in edge[:3]:
        print("   EDGE", e[4][:40])
    for o in ov[:4]:
        print("   OVERLAP", o)
