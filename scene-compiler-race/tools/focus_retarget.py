#!/usr/bin/env python3
"""Second-round FOCUS retarget (v3.1) — exact per-block assignment.

Every beat is assigned a gate whose RENDERED text (catalog OCR + observed crop
OCR from earlier audits) carries the words spoken in that beat, subject to the
two structural constraints plan_audit enforces:

  * every staged element owns at least one beat;
  * an element owns at most as many beats as it has gates (distinct reveal
    gate per beat).

Solved as a small MILP per block (scipy.optimize.milp). The objective is the
audit's own MISMATCH rule plus a tie-break that prefers the highest-scoring
gate:

    MISMATCH if score < 0.2 and block-best >= score + 0.3   (weight 1000)

Writes out/focus-overrides-v3.json and out/focus-retarget.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import Bounds, LinearConstraint, milp
from scipy.sparse import lil_matrix

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from focus_audit import content_tokens, overlap, word_timeline  # noqa: E402
from stage_plan import parse_srt  # noqa: E402
from plan_audit_race import gate_match  # noqa: E402

AUDIT_FILES = ("out/focus-audit-v31-final.json", "out/ma-1.json", "out/ma-5.json",
               "out/ma-9.json", "out/ma-13.json", "out/mb-1.json", "out/mb-5.json",
               "out/mb-9.json", "out/mb-13.json")


def main() -> None:
    plan = json.loads((ROOT / "stage-plan-race.json").read_text())
    man = json.loads((ROOT / "out/beat-manifest.json").read_text())
    gt = json.loads((ROOT / "out/gate-text.json").read_text())
    cat = json.loads((ROOT / "out/catalog.json").read_text())
    timeline = word_timeline(parse_srt(ROOT / "captions.srt"),
                             json.loads((ROOT / "out/words.json").read_text())["words"])
    obs: dict[str, list[str]] = {}
    for f in AUDIT_FILES:
        p = ROOT / f
        if not p.exists():
            continue
        for r in json.loads(p.read_text())["records"]:
            if r.get("crop_ocr"):
                obs.setdefault(f"{r['block']}:{r['el']}:{r['focus']}", []).append(r["crop_ocr"])

    def text_of(key: str) -> str:
        val = gt.get(key) or {}
        return ((val.get("ocr") or "") + " " + " ".join(obs.get(key, []))).strip()

    ov: dict[str, list[str]] = {}
    report = []
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        els = [e["id"] for e in pb["elements"]]
        regions = {e["id"]: set((cat.get(f"{bi}:{e['id']}") or {}).get("regions", {}))
                   for e in pb["elements"]}
        kinds = {e["id"]: set((cat.get(f"{bi}:{e['id']}") or {}).get("kinds") or {})
                 for e in pb["elements"]}
        gates = []
        for key in gt:
            b, el, g = key.split(":", 2)
            if int(b) != bi or el not in regions or g not in regions[el]:
                continue
            gates.append((key, el, g))
        if not gates:
            raise SystemExit(f"block {bi}: no gates")
        n, m = len(mb["beats"]), len(gates)
        toks = [content_tokens(" ".join(w["w"] for w in timeline if b["t0"] <= w["t"] < b["t1"]))
                for b in mb["beats"]]
        cap = {}
        for e in pb["elements"]:
            cap[e["id"]] = sum(1 for g in regions[e["id"]] if gate_match(e["type"], g))
        score = np.array([[overlap(toks[i], text_of(gates[j][0]))[1] for j in range(m)]
                          for i in range(n)])
        best = score.max(axis=1)
        mm = (score < 0.2) & (best[:, None] >= score + 0.3)
        cost = 1000.0 * mm + (1.0 - score)

        V = n * m
        c = cost.reshape(-1)
        A = lil_matrix((n + 2 * len(els), V))
        lb, ub = [], []
        for i in range(n):
            for j in range(m):
                A[i, i * m + j] = 1
            lb.append(1); ub.append(1)
        row = n
        for e in els:
            for i in range(n):
                for j in range(m):
                    if gates[j][1] == e:
                        A[row, i * m + j] = 1
            lb.append(1); ub.append(cap[e])
            row += 1
        for e in els:
            for i in range(n):
                for j in range(m):
                    if gates[j][1] == e:
                        A[row, i * m + j] = 1
            lb.append(0); ub.append(cap[e])
            row += 1
        res = milp(c, constraints=LinearConstraint(A.tocsr(), lb, ub),
                   integrality=np.ones(V), bounds=Bounds(0, 1))
        if not res.success:
            raise SystemExit(f"block {bi}: MILP failed: {res.message}")
        x = res.x.reshape(n, m)
        pick = [int(np.argmax(x[i])) for i in range(n)]
        seq = [f"{gates[j][1]}.{gates[j][2]}" for j in pick]
        ov[str(bi)] = seq
        bad = [i + 1 for i in range(n) if mm[i, pick[i]]]
        report.append({"block": bi, "beats": n, "predicted_mismatch": len(bad),
                       "mismatch_beats": bad})
        print(f"block {bi:02d} beats={n} predicted-mismatch={len(bad)} {bad}")

    (ROOT / "out/focus-overrides-v3.json").write_text(json.dumps(ov, indent=1))
    tot = sum(r["predicted_mismatch"] for r in report)
    (ROOT / "out/focus-retarget.json").write_text(
        json.dumps({"blocks": report, "predicted_mismatch": tot}, indent=1))
    print(f"predicted mismatches: {tot} -> out/focus-overrides-v3.json")


if __name__ == "__main__":
    main()
