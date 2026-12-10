#!/usr/bin/env python3
"""Triage the focus audit: one line per non-MATCH beat with the evidence needed
to decide fix-vs-document. Reads out/focus-audit.json."""
import json
import sys
from collections import Counter
from pathlib import Path

path = Path(sys.argv[1] if len(sys.argv) > 1 else "out/focus-audit.json")
r = json.loads(path.read_text())
print("beats", r["beats"], r["verdicts"])
bases = Counter(x["basis"].split(" (")[0] for x in r["records"])
print("bases", dict(bases))
for rec in r["records"]:
    if rec["verdict"] == "MATCH":
        continue
    print(f"B{rec['block']:02d}.{rec['beat']:02d} {rec['verdict']:9s} {rec['focusEl']}:{rec['focus']:<12s} score={rec['score']:.2f} {rec['basis'][:52]}")
    print(f"    say : {rec['spoken'][:88]}")
    print(f"    crop: {rec['crop_ocr'][:96]!r}")
    if rec.get("crop_ocr_3x"):
        print(f"    3x  : {rec['crop_ocr_3x'][:96]!r}")
    if rec.get("near_hits"):
        print(f"    near: {rec['near_hits']} | {rec['near_ocr'][:96]!r}")
    if rec.get("available"):
        print(f"    avail: {rec['available'][:3]}")
