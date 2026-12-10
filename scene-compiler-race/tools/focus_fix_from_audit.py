#!/usr/bin/env python3
"""One-shot: retarget the beats the master focus audit flagged, using the
reviewed OCR evidence (gate catalog + observed crops). Writes out/focus-overrides.json.
"""
import glob
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from focus_audit import content_tokens, overlap  # noqa: E402

plan = json.loads((ROOT / "stage-plan-race.json").read_text())
records = []
for p in glob.glob(str(ROOT / "out/ma-*.json")):
    records += json.loads(Path(p).read_text())["records"]
by = {(r["block"], r["beat"]): r for r in records}
gt = json.loads((ROOT / "out/gate-text.json").read_text())
obs: dict[str, list[str]] = {}
for r in records:
    if r.get("crop_ocr"):
        obs.setdefault(f"{r['block']}:{r['el']}:{r['focus']}", []).append(r["crop_ocr"])


def gtxt(bi, el, g):
    t = (gt.get(f"{bi}:{el}:{g}", {}) or {}).get("ocr", "")
    return (t + " " + " ".join(obs.get(f"{bi}:{el}:{g}", []))).strip()


ov = {}
flagged = changed = 0
for bi, pb in enumerate(plan["blocks"], 1):
    seq = []
    for k, b in enumerate(pb["beats"], 1):
        tgt = f"{b['el']}.{b['focus']}"
        r = by.get((bi, k))
        if r and r["verdict"] == "MISMATCH":
            flagged += 1
            toks = content_tokens(r["spoken"])
            best = (r["score"], tgt)
            for key in gt:
                bb, el, g = key.split(":", 2)
                if int(bb) != bi:
                    continue
                txt = gtxt(bi, el, g)
                if not txt:
                    continue
                _, sc = overlap(toks, txt)
                if sc > best[0]:
                    best = (sc, f"{el}.{g}")
            if best[1] != tgt:
                tgt = best[1]
                changed += 1
        seq.append(tgt)
    ov[str(bi)] = seq
(ROOT / "out/focus-overrides.json").write_text(json.dumps(ov, indent=1))
print(f"mismatch beats={flagged} changed={changed}")
