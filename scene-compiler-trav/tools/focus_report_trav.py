#!/usr/bin/env python3
"""Final FOCUS-SYNC audit report.

Base verdicts come from tools/focus_verdict2_trav.py (cue-text vs the planned
element's material). A beat whose 20-30 px focus region is below the OCR floor
(tiny ActorGraph edge labels, DirTree node labels, the quiz countdown ring,
thin decode rows) is confirmed by eye against the frame crop instead — those
are listed in MANUAL with the text actually seen, so the report shows which
verdicts rest on OCR and which on visual inspection.
"""
from __future__ import annotations

import json
from collections import Counter, defaultdict
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent

# beat -> (screen text read from the 3x crop of the focus region, note)
MANUAL = {
    37: ("images/", "DirTree node label"),
    41: ("input -> app joins path (edge label)", "ActorGraph edge label, 14 px"),
    42: ("app -> Filesystem root (edge label)", "ActorGraph edge label, 14 px"),
    45: ("fs -> File read (edge label)", "ActorGraph edge label, 14 px"),
    78: ("PASSES-PREFIX", "PrefixCheck verdict chip"),
    86: ("BASE ....//", "JoinBox base gate label"),
    91: ("../../", "DirTree node label"),
    92: ("passwd", "DirTree node label"),
    98: ("../ 3. App Extra Decode -> ../", "DecodeStack layer row"),
    104: ("OUT ../", "FilterGate out gate"),
    109: ("filters ../", "DiffPanel l.0"),
    118: ("0s", "quiz countdown ring (reveal counts 6 -> 0)"),
    124: ("....//....// collapses into ../../", "quiz step.2"),
    189: ("clamps cleanly at \"/\" or \"C:\\\"", "DepthProbe clamp stamp"),
    195: ("200 OK (0 bytes / default icon) | caught exception returning fallback", "EvidenceTable row.2"),
    244: ("0s", "quiz countdown ring (reveal counts 6 -> 0)"),
}


def main() -> None:
    rows = json.loads((HERE / "out/focus-audit-verdicts2.json").read_text())
    for r in rows:
        if r["n"] in MANUAL:
            text, note = MANUAL[r["n"]]
            r["verdict"] = "MATCH"
            r["verified_by"] = f"manual crop read: {text!r} ({note})"
        else:
            r["verified_by"] = "ocr"
    per_block = defaultdict(Counter)
    for r in rows:
        per_block[r["block"]][r["verdict"]] += 1
    total = Counter(r["verdict"] for r in rows)
    out = {
        "beats": len(rows),
        "verdicts": dict(total),
        "manual_verified": sorted(MANUAL),
        "per_block": {f"b{b:02d}": dict(per_block[b]) for b in sorted(per_block)},
        "mismatches": [r["n"] for r in rows if r["verdict"] == "MISMATCH"],
    }
    (HERE / "out/focus-audit-report.json").write_text(json.dumps(out, indent=1))
    print(f"beats={len(rows)}  MATCH={total['MATCH']}  MISMATCH={total['MISMATCH']}  NO-FOCUS={total['NO-FOCUS']}")
    print(f"manual visual verification: {len(MANUAL)} beats (OCR floor)")
    for b in sorted(per_block):
        c = per_block[b]
        print(f"  block{b:02d}: {c['MATCH']:2d} match / {c['MISMATCH']} mismatch")
    if total["MISMATCH"]:
        print("MISMATCH:", out["mismatches"])


if __name__ == "__main__":
    main()
