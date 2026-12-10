#!/usr/bin/env python3
"""Merge focus-audit shards (fa-*.json / pa5-*.json) into one report and print
the per-block MATCH / MISMATCH / NO-FOCUS table.

Usage: focus_merge.py out/pa5-*.json --out out/focus-audit-v31.json
"""
import argparse
import glob
import json
from pathlib import Path

ap = argparse.ArgumentParser()
ap.add_argument("pattern")
ap.add_argument("--out", default="out/focus-audit-merged.json")
args = ap.parse_args()

records = []
for p in sorted(glob.glob(str(Path(args.pattern).parent / Path(args.pattern).name))):
    records += json.loads(Path(p).read_text()).get("records", [])
records.sort(key=lambda r: (r["block"], r["beat"]))
tot = {v: sum(1 for r in records if r["verdict"] == v) for v in ("MATCH", "MISMATCH", "NO-FOCUS")}
rows = []
for b in sorted({r["block"] for r in records}):
    rs = [r for r in records if r["block"] == b]
    rows.append({"block": b, "beats": len(rs),
                 **{v: sum(1 for r in rs if r["verdict"] == v) for v in ("MATCH", "MISMATCH", "NO-FOCUS")}})
print(f"{'block':>5} {'beats':>5} {'MATCH':>5} {'MISMATCH':>8} {'NO-FOCUS':>8}")
for r in rows:
    print(f"{r['block']:>5} {r['beats']:>5} {r['MATCH']:>5} {r['MISMATCH']:>8} {r['NO-FOCUS']:>8}")
print(f"{'TOTAL':>5} {len(records):>5} {tot['MATCH']:>5} {tot['MISMATCH']:>8} {tot['NO-FOCUS']:>8}")
Path(args.out).write_text(json.dumps({"beats": len(records), "verdicts": tot, "blocks": rows, "records": records}, indent=1))
print("->", args.out)
