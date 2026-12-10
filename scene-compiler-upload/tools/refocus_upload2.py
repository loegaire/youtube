#!/usr/bin/env python3
"""FOCUS-SYNC assignment (word-timestamp driven, element-decoupled).

For every beat:
  * the REVEAL is the staged gate whose text best matches the words spoken in
    the beat's window (whisper word timestamps), with the authored visual walk
    as a fallback + prior so the stage still builds material in narrative order;
  * the FOCUS (the amber cue) is assigned to whichever already-revealed, visible
    region best matches those same words (`focusEl` may differ from the beat's
    element — the engine reads it).

Every beat still reveals exactly one NEW gate, every element is revealed at
least once, and no gate repeats inside a block (plan_audit's rules).

Usage: refocus_upload2.py [--no-move] [--block N] [--detail] [--apply]
"""
from __future__ import annotations

import argparse
import json
import math
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_audit import word_timeline  # noqa: E402
from focus_lex import material, score as lexscore, gate_text, WIDE  # noqa: E402
from gate_pools import gate_pool  # noqa: E402
from stage_plan import parse_srt  # noqa: E402

SKIP = {"difficulty", "creds", "cta", "banner", "answer", "timer", "scene", "string"}
KINDS = ["reveal", "wipe", "slide", "snap", "sweep", "peel"]


def weight_map(gates_text: list[str], keys: list[str]) -> dict[str, float]:
    df = {}
    for k in keys:
        df[k] = 1 + sum(1 for t in gates_text if re.sub(r"[^a-z0-9.]", "", k) in re.sub(r"[^a-z0-9.]", "", t.lower()))
    return {k: 1.0 / math.log(2 + df[k]) for k in keys}


def wscore(keys: list[str], hits: list[str], w: dict[str, float]) -> float:
    if not keys:
        return 0.0
    tot = sum(w.get(k, 1.0) for k in dict.fromkeys(keys))
    got = sum(w.get(k, 1.0) for k in hits)
    base = got / tot if tot else 0.0
    # the audit's raw ratio still has to clear its own 0.2 floor
    raw = len(set(hits)) / min(len(set(keys)), 5)
    return min(base, raw)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", default="stage-plan-upload.json")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--elems", default="out/focus-elems.json")
    ap.add_argument("--words", default="out/words.json")
    ap.add_argument("--captions", default="captions.srt")
    ap.add_argument("--block", type=int, default=0)
    ap.add_argument("--no-move", action="store_true", help="keep the authored reveal, only move the focus")
    ap.add_argument("--detail", action="store_true")
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--out", default="focus-map.json")
    args = ap.parse_args()

    plan_path = Path(args.plan)
    plan = json.loads(plan_path.read_text())
    manifest = json.loads(Path(args.manifest).read_text())
    elems = json.loads(Path(args.elems).read_text()) if Path(args.elems).exists() else {}
    words = json.loads(Path(args.words).read_text())["words"]
    caps = parse_srt(Path(args.captions))
    tl = word_timeline(caps, words)

    focus_map = {}
    stats = {"MATCH": 0, "LOW": 0, "NONE": 0, "beats": 0, "moved": 0}
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], manifest["blocks"]), 1):
        if args.block and bi != args.block:
            continue
        by_id = {e["id"]: e for e in pb["elements"]}
        gates = []  # (el_id, gate, authored_rank)
        rank = 0
        for e in pb["elements"]:
            regs = (elems.get(f"{bi}:{e['id']}") or {}).get("regions") or {}
            for g in gate_pool(e):
                if g in SKIP:
                    continue
                if regs and g not in regs and g not in WIDE:
                    continue
                gates.append((e["id"], g, rank))
                rank += 1
        gtext = {f"{e}:{g}": gate_text(by_id[e], g, (elems.get(f"{bi}:{e}") or {}).get("regions") or {})
                 for e, g, _ in gates}
        n = len(mb["beats"])
        spoken, keys, vis, macro = [], [], [], []
        for k, beat in enumerate(mb["beats"]):
            sp = " ".join(w["w"] for w in tl if beat["t0"] <= w["t"] < beat["t1"])
            spoken.append(sp)
            keys.append(material(sp))
            pbeat = pb["beats"][k]
            visible = set(pbeat.get("visible") or by_id.keys())
            visible.add(pbeat["el"])
            vis.append(visible)
            macro.append(pbeat.get("shot") == "macro")

        # ---- 1. reveal assignment -------------------------------------------
        scores = {}  # (k, el, gate) -> score
        for k in range(n):
            if not keys[k]:
                continue
            w = weight_map(list(gtext.values()), keys[k])
            for e, g, rk in gates:
                hits, raw = lexscore(keys[k], gtext[f"{e}:{g}"])
                s = wscore(keys[k], hits, w) if hits else 0.0
                if s > 0:
                    scores[(k, e, g)] = s
        assigned = [None] * n
        used: set[tuple[str, str]] = set()
        if not args.no_move:
            # A) coverage first: every element gets exactly one reveal, at the
            #    free beat where its material matches the words best.
            best_for_el: dict[str, tuple[float, int, str]] = {}
            top: dict[str, float] = {}
            for (k, e, g), s in scores.items():
                top[e] = max(top.get(e, 0.0), s)
            for (k, e, g), s in scores.items():
                if s < max(0.2, 0.6 * top[e]):
                    continue
                # EARLIEST strong match: material must be on stage when first named
                if e not in best_for_el or k < best_for_el[e][1]:
                    best_for_el[e] = (s, k, g)
            for (k, e, g), s in scores.items():
                if e not in best_for_el and s > 0:
                    best_for_el[e] = (s, k, g)
            for e, (s, k, g) in sorted(best_for_el.items(), key=lambda kv: -kv[1][0]):
                if assigned[k] is not None or (e, g) in used:
                    continue
                assigned[k] = (e, g)
                used.add((e, g))
            # A2) elements whose best beat was taken: take the free beat with
            #     their best remaining score (coverage is mandatory).
            for e in by_id:
                if any(a and a[0] == e for a in assigned):
                    continue
                opts = [(s, k, g) for (k, e2, g), s in scores.items() if e2 == e and assigned[k] is None]
                opts.sort(reverse=True)
                if opts:
                    _, k, g = opts[0]
                    assigned[k] = (e, g)
                    used.add((e, g))
            # B) remaining beats take THEIR OWN best still-free gate (a beat's
            #    cue must never be starved by another beat's tie).
            best_of_beat = {}
            for (k, e, g), s in scores.items():
                if assigned[k] is not None or (e, g) in used or s < 0.12:
                    continue
                if k not in best_of_beat or s > best_of_beat[k][0]:
                    best_of_beat[k] = (s, e, g)
            for k in sorted(best_of_beat, key=lambda kk: -best_of_beat[kk][0]):
                s, e, g = best_of_beat[k]
                if assigned[k] is not None or (e, g) in used:
                    continue
                assigned[k] = (e, g)
                used.add((e, g))
        # C) fallback for anything still open: authored reveal, else authored
        #    order among elements not yet revealed, else any free gate.
        for k in range(n):
            if assigned[k] is not None:
                continue
            want = (pb["beats"][k]["el"], pb["beats"][k]["reveal"])
            have = {a[0] for a in assigned if a}
            free = [x for x in gates if (x[0], x[1]) not in used]
            pick = next((x for x in free if (x[0], x[1]) == want), None)
            if pick is None:
                pick = next((x for x in free if x[0] not in have), None) or (free[0] if free else None)
            if pick is None:
                pick = want
            assigned[k] = (pick[0], pick[1])
            used.add((pick[0], pick[1]))
        # D) last resort: an element still unrevealed takes a reveal from a
        #    beat whose element is already revealed elsewhere (coverage is a
        #    hard plan_audit rule).
        if not args.no_move:
            counts = {}
            for a in assigned:
                if a:
                    counts[a[0]] = counts.get(a[0], 0) + 1
            for e in by_id:
                if any(a and a[0] == e for a in assigned):
                    continue
                donors = [k for k, a in enumerate(assigned) if a and counts.get(a[0], 0) > 1]
                donors.sort(key=lambda k: scores.get((k, assigned[k][0], assigned[k][1]), 0.0))
                for k in donors:
                    free_g = [g for (e2, g, _r) in gates if e2 == e and (e2, g) not in used]
                    if not free_g:
                        continue
                    used.discard(assigned[k])
                    counts[assigned[k][0]] -= 1
                    assigned[k] = (e, free_g[0])
                    used.add((e, free_g[0]))
                    counts[e] = counts.get(e, 0) + 1
                    break

        reveal_at = {}
        for k in range(n):
            reveal_at[tuple(assigned[k])] = k

        # ---- 2. focus assignment --------------------------------------------
        for k in range(n):
            pbeat = pb["beats"][k]
            was = (pbeat["el"], pbeat["reveal"])
            own = tuple(assigned[k])
            keyw = keys[k]
            w = weight_map(list(gtext.values()), keyw)
            cands = []
            for (e, g), rk in reveal_at.items():
                if rk > k:
                    continue
                if e not in vis[k]:
                    continue
                if macro[k] and e != own[0]:
                    continue
                if not keyw:
                    continue
                hits, raw = lexscore(keyw, gtext[f"{e}:{g}"])
                s = wscore(keyw, hits, w) if hits else 0.0
                bonus = 0.03 if (e, g) == own else (0.01 if e == own[0] else 0.0)
                cands.append((s + bonus, s, e, g, hits))
            cands.sort(key=lambda x: (-x[0], x[1]))
            if keyw and cands and cands[0][1] > 0:
                _, s, fe, fg, hits = cands[0]
            else:
                s, fe, fg, hits = 0.0, own[0], own[1], []
            stats["beats"] += 1
            if not keyw:
                stats["NONE"] += 1
                verdict = "NO-MATERIAL"
            elif hits and len(set(hits)) / min(len(set(keyw)), 5) >= 0.2:
                stats["MATCH"] += 1
                verdict = "MATCH"
            else:
                stats["LOW"] += 1
                verdict = "LOW"
            if (fe, fg) != own:
                stats["moved"] += 1
            focus_map[f"{bi}:{k+1}"] = {"el": fe, "gate": fg, "score": round(s, 2),
                                        "spoken": spoken[k], "hits": hits}
            if args.detail and (not args.block or bi == args.block):
                mark = "*" if (fe, fg) != own else " "
                print(f"b{bi:02d}.{k+1:02d}{mark} reveal {own[0]}:{own[1]:<10s} focus {fe}:{fg:<12s} "
                      f"s={s:.2f} {verdict:<11s} {spoken[k][:58]}")
            pbeat["el"], pbeat["reveal"] = own
            pbeat["focus"] = fg
            if fe != own[0]:
                pbeat["focusEl"] = fe
            else:
                pbeat.pop("focusEl", None)
            if not args.no_move and own != was:
                g = fg
                if own[1] == "stamp" or own[1].startswith("count."):
                    pbeat["kind"] = "stamp" if own[1] == "stamp" else "count"
                else:
                    pbeat["kind"] = KINDS[(bi * 7 + k) % len(KINDS)]

    print(f"assign {stats}")
    Path(args.out).write_text(json.dumps(focus_map, indent=1))
    if args.apply:
        plan_path.write_text(json.dumps(plan, indent=1, ensure_ascii=False))
        print(f"applied -> {plan_path}")


if __name__ == "__main__":
    main()
