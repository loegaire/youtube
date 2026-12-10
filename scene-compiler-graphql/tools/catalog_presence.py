#!/usr/bin/env python3
"""Catalog presence audit: for every block, OCR the catalog still and check
that each staged element contributed its title/first-row text to the frame.

    /usr/bin/python3 tools/catalog_presence.py qa-catalog
"""
import json
import re
import sys
from pathlib import Path

from rapidocr_onnxruntime import RapidOCR

ROOT = Path(__file__).resolve().parent.parent
plan = json.loads((ROOT / "stage-plan-graphql.json").read_text())
ocr = RapidOCR()


def lean(s: str) -> str:
    return re.sub(r"[^a-z0-9]", "", s.lower())


def first_text(el: dict) -> str:
    d = el["data"]
    for k in ("title", "caption", "headline", "text", "question", "quote", "error",
              "command", "name", "stamp", "verdict", "label", "zone", "url", "blurb"):
        v = d.get(k)
        if isinstance(v, str) and len(v) > 3:
            return v
    for k in ("lines", "rows", "options", "types", "nodes", "paths", "steps", "probes",
              "events", "sources", "pairs", "chips", "stats", "bars", "actors", "stops"):
        v = d.get(k)
        if isinstance(v, list) and v:
            x = v[0]
            if isinstance(x, dict):
                for kk in ("text", "label", "name", "path", "probe", "claim", "k", "line",
                           "date", "headline", "src", "scope", "step", "title", "n", "value"):
                    if isinstance(x.get(kk), str) and len(x[kk]) > 3:
                        return x[kk]
            elif isinstance(x, str) and len(x) > 3:
                return x
    return ""


d = Path(sys.argv[1] if len(sys.argv) > 1 else "qa-catalog")
files = sorted([p for p in d.glob("frame_*.png")])
for f in files:
    i = int(f.stem.split("_")[1]) // 60 - 0
    i = (int(f.stem.split("_")[1]) - 40) // 60
    if i < 0 or i >= len(plan["blocks"]):
        continue
    blk = plan["blocks"][i]
    res, _ = ocr(str(f))
    text = lean(" ".join(t for _b, t, _c in (res or [])))
    miss = []
    for el in blk["elements"]:
        probe = first_text(el)
        key = lean(probe)[:18]
        if key and key not in text:
            miss.append((el["id"], el["type"], probe[:32]))
    tag = "OK " if not miss else f"{len(miss)} MISSING"
    print(f"B{i + 1:02d} {tag}  {blk['name'][:44]}")
    for m in miss:
        print(f"      {m[0]:8s} {m[1]:16s} {m[2]!r}")
