#!/usr/bin/env python3
"""Apply the focus-sync mapping to the plan (scene-compiler v3.1).

Chooses, for every beat, the staged gate whose RENDERED text (plan data +
catalog OCR + OCR observed on the shipped master) matches the words spoken in
[beat.t0, beat.t1). Reveals stay one-per-block (plan_audit rule); the cue may
rest on a gate already revealed when that is what the voice names.

  /usr/bin/python3 tools/focus_apply.py [--dry]

Writes stage-plan-race.json (backup stage-plan-race.v3.json on first run) and
out/focus-apply.json (per-beat decision table).
"""
from __future__ import annotations

import argparse
import json
import re
import shutil
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_srt  # noqa: E402
from focus_audit import word_timeline, content_tokens, overlap  # noqa: E402
from focus_resync import gate_text  # noqa: E402


def load_ocr_evidence():
    """gate key -> extra OCR text observed on the shipped master."""
    ev: dict[str, list[str]] = {}
    for p in sorted((ROOT / "out").glob("fa-*.json")) + sorted((ROOT / "out").glob("pa2-*.json")):
        data = json.loads(p.read_text())
        for r in data.get("records", []):
            key = f"{r['block']}:{r['el']}:{r['focus']}"
            txt = (r.get("crop_ocr") or "").strip()
            if txt:
                ev.setdefault(key, []).append(txt)
    return ev


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--plan", default="stage-plan-race.json")
    ap.add_argument("--threshold", type=float, default=0.15)
    ap.add_argument("--overrides", default="out/focus-overrides.json")
    args = ap.parse_args()

    plan_path = ROOT / args.plan
    plan = json.loads(plan_path.read_text())
    man = json.loads((ROOT / "out/beat-manifest.json").read_text())
    cat = json.loads((ROOT / "out/catalog.json").read_text())
    timeline = word_timeline(parse_srt(ROOT / "captions.srt"),
                             json.loads((ROOT / "out/words.json").read_text())["words"])
    ev = load_ocr_evidence()
    cat_ocr = json.loads((ROOT / "out/gate-text.json").read_text()) if (ROOT / "out/gate-text.json").exists() else {}
    holds = json.loads((ROOT / "out/holds.json").read_text()) if (ROOT / "out/holds.json").exists() else {}
    overrides = {}
    op = ROOT / args.overrides
    if op.exists():
        overrides = json.loads(op.read_text())

    table = []
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        els = {e["id"]: e for e in pb["elements"]}
        gates = []
        for e in pb["elements"]:
            info = cat.get(f"{bi}:{e['id']}")
            if not info:
                continue
            for pos, (g, kind) in enumerate((info.get("kinds") or {}).items()):
                txt = gate_text(e, g)
                extra = " ".join(ev.get(f"{bi}:{e['id']}:{g}", []))
                cat_txt = (cat_ocr.get(f"{bi}:{e['id']}:{g}", {}) or {}).get("ocr", "")
                full = (txt + " " + cat_txt + " " + extra).strip()
                gates.append({"el": e["id"], "gate": g, "kind": kind, "pos": pos,
                              "text": full, "keys": content_tokens(full)})
        n = len(mb["beats"])
        chosen = []
        prev_el = None
        authored = overrides.get(str(bi))
        if authored and len(authored) != n:
            raise SystemExit(f"block {bi}: {len(authored)} overrides vs {n} beats")
        for i, b in enumerate(mb["beats"]):
            said = " ".join(w["w"] for w in timeline if b["t0"] <= w["t"] < b["t1"])
            if authored:
                eid, gate = authored[i].split(".", 1)
                g = next((x for x in gates if x["el"] == eid and x["gate"] == gate), None)
                info = cat.get(f"{bi}:{eid}") or {}
                if gate not in (info.get("regions") or {}):
                    raise SystemExit(f"block {bi} beat {i+1}: no region {authored[i]}")
                chosen.append({"beat": i + 1, "said": said, "val": 1.0,
                               "el": eid, "gate": gate,
                               "kind": (g["kind"] if g else "reveal")})
                prev_el = eid
                continue
            toks = content_tokens(said)
            scored = []
            for g in gates:
                hits, sc = overlap(toks, " ".join(g["keys"])) if g["keys"] else ([], 0.0)
                strong = sum(1 for h in hits if len(h) >= 5 or h.isdigit())
                val = sc + 0.08 * strong
                if g["el"] == prev_el:
                    val += 0.03
                scored.append((val, g))
            scored.sort(key=lambda x: (-x[0], x[1]["pos"]))
            best_val, best = scored[0]
            if best_val < args.threshold and prev_el is not None:
                # continuation: stay on the panel the narration is describing
                alt = [s for s in scored if s[1]["el"] == prev_el]
                if alt:
                    best_val, best = alt[0]
            chosen.append({"beat": i + 1, "said": said, "val": round(best_val, 2),
                           "el": best["el"], "gate": best["gate"], "kind": best["kind"]})
            prev_el = best["el"]
        # 2b. a timed hold (quiz countdown) must land on the timer gate: the
        #     emitter splices the 6 s hold into one beat and needs reveal=timer
        hold = holds.get(str(bi))
        if hold:
            h0, h1 = hold
            cand_i = [i for i, b in enumerate(mb["beats"]) if b["t1"] > h0 and b["t0"] < h1]
            i = cand_i[0] if cand_i else min(range(n), key=lambda j: abs((mb["beats"][j]["t0"] + mb["beats"][j]["t1"]) / 2 - (h0 + h1) / 2))
            timer = next((g for g in gates if g["gate"] == "timer"), None)
            if timer:
                chosen[i].update({"el": timer["el"], "gate": "timer", "kind": timer["kind"]})
        # 1. every staged element must be revealed at least once
        from plan_audit_race import gate_match as _gm  # noqa: PLC0415
        gcount = {eid: max(1, sum(1 for g in (cat.get(f"{bi}:{eid}") or {}).get("regions", {})
                                    if _gm(els[eid]["type"], g)))
                  for eid in els}
        for eid in els:
            if any(c["el"] == eid for c in chosen):
                continue
            cands = [g for g in gates if g["el"] == eid]
            if not cands:
                continue
            best = (None, None, -1.0)
            for i in range(n):
                if sum(1 for c in chosen if c["el"] == chosen[i]["el"]) <= 1:
                    continue
                toks = content_tokens(chosen[i]["said"])
                for g in cands:
                    hits, sc = overlap(toks, " ".join(g["keys"])) if g["keys"] else ([], 0.0)
                    val = sc + 0.06 * sum(1 for h in hits if len(h) >= 5 or h.isdigit())
                    if best[2] < val:
                        best = (i, g, val)
            if best[0] is None:
                continue
            i, g, _ = best
            chosen[i].update({"el": eid, "gate": g["gate"], "kind": g["kind"]})
        # 2. capacity: one distinct reveal gate per beat, so an element can hold
        #    at most len(gates) beats. Move the least-fitting surplus beats to
        #    elements that still have spare gates, choosing their best gate.
        while True:
            counts = {eid: sum(1 for c in chosen if c["el"] == eid) for eid in els}
            over = [eid for eid in els if counts[eid] > gcount.get(eid, 0)]
            if not over:
                break
            eid = max(over, key=lambda e: counts[e] - gcount.get(e, 0))
            idxs = [i for i, c in enumerate(chosen) if c["el"] == eid]
            i = min(idxs, key=lambda j: chosen[j]["val"])
            dest = [e for e in els if counts[e] < gcount.get(e, 0) and e != eid]
            if not dest:
                raise SystemExit(f"block {bi}: cannot place beat {i+1}; no element has spare gates")
            said = content_tokens(chosen[i]["said"])
            best = None
            for e in dest:
                for g in gates:
                    if g["el"] != e:
                        continue
                    hits, sc = overlap(said, " ".join(g["keys"])) if g["keys"] else ([], 0.0)
                    val = sc + 0.06 * sum(1 for h in hits if len(h) >= 5 or h.isdigit())
                    if best is None or val > best[0]:
                        best = (val, e, g)
            chosen[i].update({"el": best[1], "gate": best[2]["gate"], "kind": best[2]["kind"]})
        # 3. reveals: a distinct gate of the SAME element per beat; the cue may
        #    rest on a gate already revealed when that is what the voice names
        gate_ids = {(g["el"], g["gate"]) for g in gates}
        used_reveal: set[tuple] = set()
        for i in range(n):
            c = chosen[i]
            key = (c["el"], c["gate"])
            if key in gate_ids and key not in used_reveal:
                used_reveal.add(key)
                c["reveal"] = c["gate"]
                continue
            pool = [g for g in gates if g["el"] == c["el"] and (g["el"], g["gate"]) not in used_reveal]
            if not pool:
                # every reveal gate of this element is already on screen; the
                # cue is re-focusing an existing gate, so the reveal may name
                # any OTHER legal region of the element (a no-op wipe over the
                # already-visible content). plan_audit vets the name via its
                # GATES patterns, so restrict to those.
                from plan_audit_race import gate_match  # noqa: PLC0415
                etype = next(e["type"] for e in els.values() if e["id"] == c["el"])
                pool = [{"gate": g} for g in (cat.get(f"{bi}:{c['el']}") or {}).get("regions", {})
                        if gate_match(etype, g) and (c["el"], g) not in used_reveal]
            if not pool:
                raise SystemExit(f"block {bi} beat {i+1}: {c['el']} out of reveal gates")
            c["reveal"] = pool[0]["gate"]
            used_reveal.add((c["el"], c["reveal"]))
        for c in chosen:
            table.append({"block": bi, **c})
        print(f"block {bi:02d}: " + " ".join(f"{c['el']}.{c['gate']}" for c in chosen[:3]) + " …")

    (ROOT / "out/focus-apply.json").write_text(json.dumps(table, indent=1))
    print(f"decisions={len(table)} -> out/focus-apply.json")
    low = sum(1 for r in table if r["val"] < args.threshold)
    print(f"continuation/low-evidence beats: {low}")

    if args.dry:
        return
    backup = ROOT / "stage-plan-race.v3.json"
    if not backup.exists():
        shutil.copy(plan_path, backup)
    for bi, pb in enumerate(plan["blocks"], 1):
        rows = [r for r in table if r["block"] == bi]
        for k, b in enumerate(pb["beats"]):
            r = rows[k]
            b["el"] = r["el"]
            b["reveal"] = r["reveal"]
            b["focus"] = r["gate"]
            b["kind"] = r["kind"]
    plan_path.write_text(json.dumps(plan, indent=1, ensure_ascii=False))
    print(f"wrote {plan_path} (backup {backup.name})")


if __name__ == "__main__":
    main()
