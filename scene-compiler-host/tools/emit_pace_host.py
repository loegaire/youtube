#!/usr/bin/env python3
"""PACE emitter for the HTTP Host header build: chunky 3-4 s beats, ONE staged
object per beat, progressive stage (max 3 elements visible).

Model (references/scene-compiler.md, PACE MANDATE):

  * beat windows are cut from the REAL word timestamps (out/words.json) on the
    audio-plan block windows, at natural pauses / sentence ends, so the whole
    grid still sums to the narration duration to the frame;
  * the two 6 s quiz countdowns (blocks 7 and 14) stay ONE beat each — the only
    silent holds in the track — documented in out/holds.json;
  * every beat stages ONE element: its remaining gates animate in a short
    stagger (~1.2 s), then HOLD for the rest of the beat (nothing new appears);
  * `visible` keeps at most 3 recently introduced elements: the focused one at
    full ink, the others at 55 % context ink;
  * focus is assigned from the words spoken inside the beat window
    (tools/focus_sync.py), so the amber cue frames what the narrator names;
  * one reveal per (element, gate), every staged element revealed at least once.

Writes src/stage/blocks/blockNN.ts, src/scenes/NNN-*.tsx, src/project.ts,
out/beat-manifest.json and rewrites the plan's beats.

Run: python3 tools/emit_pace_host.py [--dry]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))

import focus_sync as FS  # noqa: E402
from focus_lex import gate_text as lex_gate_text, material, score as lex_score  # noqa: E402

FPS = 60
Q = lambda t: round(t * FPS) / FPS  # noqa: E731
SHOT_CYCLE = ["wide", "push-l", "push-r", "top", "drift", "bottom", "push-l", "wide"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep",
              "count": "pulse"}
STAGE_KEEP = 3          # focused object + 2 context objects (PACE MANDATE)
MAX_GATES_PER_BEAT = 4  # staggered build that finishes inside ~1.2 s


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:28]


def sentence_ends(words):
    return {w["end"] for w in words if re.search(r"[.?!;:]$", w["w"].strip())}


def split_span(words, a, b, target=3.5, lo=2.7, hi=4.3):
    """Cut [a,b] into chunky beats at pauses / sentence ends, clamped to the band."""
    ends = sentence_ends(words)
    cands = []
    for i, w in enumerate(words):
        nxt = words[i + 1] if i + 1 < len(words) else None
        gap = (nxt["start"] - w["end"]) if nxt else 1.0
        t = w["end"] + min(0.5, max(0.0, gap / 2))
        if not (a + lo <= t <= b - lo):
            continue
        bonus = 0.45 if gap >= 0.55 else 0.25 if gap >= 0.3 else 0.1 if gap >= 0.16 else 0.0
        if w["end"] in ends:
            bonus += 0.5
        cands.append((t, bonus))
    cands = sorted(set(cands))
    out, cur, guard = [], a, 0
    while b - cur > hi and guard < 200:
        guard += 1
        goal = cur + target
        pool = [c for c in cands if cur + lo <= c[0] <= cur + hi]
        if pool:
            best = min(pool, key=lambda c: abs(c[0] - goal) - c[1])
            out.append((cur, best[0]))
            cur = best[0]
            continue
        wb = [w["end"] for w in words if cur + lo <= w["end"] <= cur + hi]
        if wb:
            t = min(wb, key=lambda x: abs(x - goal))
            out.append((cur, t))
            cur = t
        else:
            out.append((cur, cur + target))
            cur += target
    out.append((cur, b))
    # merge a runt into its neighbour
    merged = []
    for seg in out:
        if merged and seg[1] - seg[0] < lo and merged[-1][1] - merged[-1][0] + seg[1] - seg[0] <= hi + 0.6:
            merged[-1] = (merged[-1][0], seg[1])
        else:
            merged.append(seg)
    if len(merged) > 1 and merged[0][1] - merged[0][0] < lo and \
            merged[0][1] - merged[0][0] + merged[1][1] - merged[1][0] <= hi + 0.6:
        merged = [(merged[0][0], merged[1][1])] + merged[2:]
    return merged


def window_words(words, a, b):
    return [w for w in words if a - 0.02 <= w["start"] < b]


def beat_count(dur, n_gates, target=3.45, lo=3.0, hi=3.95, floor=2.55):
    """3-4 s beats, but never fewer beats than the gates need at 4 per beat.

    The 4-gates-per-beat cap is the PACE "one object settles, then the next
    starts" stagger; a block whose gate count does not fit its duration band
    gets the extra beats rather than a 5-gate burst.
    """
    n = max(2, round(dur / target), -(-n_gates // 4))
    while dur / n > hi:
        n += 1
    while dur / n < lo and n > 2 and (n - 1) >= -(-n_gates // 4) and dur / (n - 1) >= floor:
        n -= 1
    return n


def tile(a, b, words, n):
    """Cut [a,b] into n near-equal beats, each boundary snapped to a real pause.

    A boundary lands on the end of the word closest to the ideal grid point
    within +-0.45 s, preferring a gap after that word (a natural breath), so
    beats do not cut mid-clause and no runt tail is left over.
    """
    dur = b - a
    ends = sentence_ends(words)
    cands = []
    for i, w in enumerate(words):
        nxt = words[i + 1] if i + 1 < len(words) else None
        gap = (nxt["start"] - w["end"]) if nxt else 1.0
        if gap < 0.12 and w["end"] not in ends:
            continue
        t = w["end"] + min(0.28, gap / 2)
        if a + 1e-6 < t < b - 1e-6:
            cands.append((t, (0.45 if gap >= 0.45 else 0.2 if gap >= 0.25 else 0.0)
                          + (0.3 if w["end"] in ends else 0.0)))
    bounds = [a]
    for k in range(1, n):
        want = a + dur * k / n
        pool = [c for c in cands if bounds[-1] + 0.6 < c[0] < b - 0.6]
        best = min(pool, key=lambda c: abs(c[0] - want) - c[1]) if pool else None
        t = best[0] if best and abs(best[0] - want) <= 0.45 else want
        bounds.append(t)
    bounds.append(b)
    # enforce monotone with a min span: the word snap (up to +-0.45 s) can
    # crowd a neighbour below the 2.55 s band on a short block.
    min_span = min(2.55, max(1.2, dur / n * 0.92))
    for i in range(1, len(bounds) - 1):
        bounds[i] = max(bounds[i], bounds[i - 1] + min_span)
        bounds[i] = min(bounds[i], bounds[-1] - min_span * (len(bounds) - 1 - i))
    return [(bounds[i], bounds[i + 1]) for i in range(len(bounds) - 1)]


def element_order(block, prev_beats):
    """Narrative order: first appearance in the authored (v4) beat sequence."""
    order = []
    for b in prev_beats:
        eid = b.get("el")
        if eid and eid not in order:
            order.append(eid)
    for e in block["elements"]:
        if e["id"] not in order:
            order.append(e["id"])
    return order


def allocate_beats(block, order, gate_map, n, hold_slot=None):
    """Turn n beat slots into per-beat (element, gates[], extra[]) in flow order."""
    slots = n - (1 if hold_slot is not None else 0)
    if slots < 1:
        raise SystemExit(f"{block['name']}: no slots")
    seq = [(eid, g, kd) for eid in order for g, kd in gate_map[eid]]
    if not seq:
        raise SystemExit(f"{block['name']}: no gates")
    # element units: consecutive gates of one element; each unit needs >=1 beat
    units, cur = [], []
    for item in seq:
        if cur and cur[-1][0] != item[0]:
            units.append(cur)
            cur = []
        cur.append(item)
    if cur:
        units.append(cur)

    def need(u):
        return -(-len(u) // MAX_GATES_PER_BEAT)

    while len(units) > 1 and sum(need(u) for u in units) > slots:
        i = min(range(len(units) - 1), key=lambda j: len(units[j]) + len(units[j + 1]))
        units[i] = units[i] + units[i + 1]
        del units[i + 1]

    alloc = [need(u) for u in units]
    while sum(alloc) < slots:
        cand = [i for i, u in enumerate(units) if alloc[i] < len(u)]
        if not cand:
            break
        i = max(cand, key=lambda j: len(units[j]) / alloc[j])
        alloc[i] += 1
    while sum(alloc) > slots:
        i = max(range(len(units)), key=lambda j: alloc[j])
        alloc[i] -= 1

    plan = []
    for u, k in zip(units, alloc):
        idx = 0
        cap = max(MAX_GATES_PER_BEAT, -(-len(u) // k))
        for j in range(k):
            left_beats, left_gates = k - j, len(u) - idx
            take = max(1, min(cap, -(-left_gates // left_beats), left_gates))
            chunk = u[idx:idx + take]
            idx += take
            by_el = []
            for eid, g, kd in chunk:
                if by_el and by_el[-1][0] == eid:
                    by_el[-1][1].append((g, kd))
                else:
                    by_el.append([eid, [(g, kd)]])
            prime_el, prime_gates = by_el[0]
            extra = [{"el": e, "reveals": [[g, kd] for g, kd in gs]} for e, gs in by_el[1:]]
            plan.append((prime_el, prime_gates, extra))
    assert len(plan) == slots, (len(plan), slots, block["name"])
    # coverage proof: every element's every gate appears exactly once
    used = set()
    for el, gs, exs in plan:
        used |= {(el, g) for g, _k in gs}
        for ex in exs:
            used |= {(ex["el"], g) for g, _k in ex["reveals"]}
    want = {(eid, g) for eid in order for g, _k in gate_map[eid]}
    if used != want:
        raise SystemExit(f"{block['name']}: gates lost {sorted(want - used)[:6]}")
    if hold_slot is not None:
        plan.insert(hold_slot, ("quiz", [], []))
    return plan



def assign_focus(block, beats, caps, regions_map=None, own_bonus=0.12, same_bonus=0.04):
    """Point each beat's amber cue at the region that carries the spoken words.

    The FOCUS-SYNC gate measures "does the cue carry the material the narrator
    names" with tools/focus_lex.py (spelled payloads, digit groups, OCR-tolerant
    matching). Assignment uses the SAME metric over every gate that is on stage
    and already revealed, so the cue lands on the element the sentence talks
    about even when this beat's NEW material sits elsewhere.

      * candidates: gates revealed on or before this beat, on elements visible
        this beat (PACE: at most 3 elements live at once);
      * the beat's own reveal wins ties (+own_bonus); staying on the same panel
        wins the next tie (+same_bonus);
      * no candidate matches -> keep the beat's own reveal gate.
    """
    els = {e["id"]: e for e in block["elements"]}
    revealed = {eid: [] for eid in els}
    prev_focus_el = None
    for i, b in enumerate(beats):
        eid = b["el"]
        for g, _k in (b.get("reveals") or [[b["reveal"], b["kind"]]]):
            if g not in revealed[eid]:
                revealed[eid].append(g)
        for ex in b.get("extra") or []:
            if ex["el"] in revealed:
                for g, _k in ex["reveals"]:
                    if g not in revealed[ex["el"]]:
                        revealed[ex["el"]].append(g)

        want = material(caps[i]) if i < len(caps) else []
        vis = [e for e in (b.get("visible") or [eid]) if e in els]
        best = (eid, b["reveal"], 0.0)
        # candidates: every gate revealed so far on ANY element — the sentence is
        # what decides, and a panel that has already appeared may be brought back
        # into the visible set for one beat (PACE: 2-3 objects at a time)
        for v in els:
            regs = (regions_map or {}).get(v) or {}
            for g in revealed[v]:
                sc = lex_score(want, lex_gate_text(els[v], g))[1] if want else 0.0
                if sc <= 0.0:
                    continue
                r = regs.get(g) or {}
                # a cue on a 15 px-high sliver cannot be read at phone scale, so
                # a slightly larger region wins the tie
                area = (r.get("w") or 200) * (r.get("h") or 24)
                sc += min(0.02, area / 2_000_000)
                if v == eid and g == b["reveal"]:
                    sc += own_bonus
                if v == prev_focus_el:
                    sc += same_bonus
                if v in vis:
                    sc += 0.01
                if sc > best[2] + 1e-9:
                    best = (v, g, sc)
        fe, fg = best[0], best[1]
        if best[2] <= 0.0:
            fe, fg = eid, b["reveal"]      # nothing on stage names it
        b["focus"] = fg
        if fe != eid:
            b["focusEl"] = fe
        else:
            b.pop("focusEl", None)
        prev_focus_el = fe
    return beats


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--dry", action="store_true")
    ap.add_argument("--plan", default=str(HERE / "stage-plan-host.json"))
    args = ap.parse_args()

    plan_path = Path(args.plan)
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    audio = json.loads((HERE / "out/audio-plan.json").read_text())
    words = json.loads((HERE / "out/words.json").read_text())["words"]
    elems = json.loads((HERE / "out/focus-elems.json").read_text())
    holds = {int(k): v for k, v in json.loads((HERE / "out/holds.json").read_text()).items()}
    ov_path = HERE / "out/focus-override.json"
    overrides = json.loads(ov_path.read_text()) if ov_path.exists() else {}
    total_runtime = float(audio["total"])

    # gate inventory from the running component build (authoritative: only gates
    # the component really registers are revealable, in registration order)
    gate_map = {}
    for bi, pb in enumerate(plan["blocks"], 1):
        for e in pb["elements"]:
            rec = elems.get(f"{bi}:{e['id']}") or {}
            gates = list(rec.get("gates") or [])
            kinds = rec.get("kinds") or {}
            if not gates:
                raise SystemExit(f"block {bi} {e['id']}: no registered gates in focus-elems")
            # the quiz countdown `timer` gate belongs to the HOLD beat only
            gates = [g for g in gates if g != "timer"]
            gate_map[(bi, e["id"])] = [(g, kinds.get(g, "reveal")) for g in gates]

    src = HERE / "src"
    bdir = src / "stage" / "blocks"
    bdir.mkdir(parents=True, exist_ok=True)
    for old in bdir.glob("*.ts"):
        old.unlink()
    scenes = src / "scenes"
    for old in list(scenes.glob("*.tsx")) + list(scenes.glob("*.meta")):
        old.unlink()

    names, per_block, flat = [], [], []
    pos = 0
    for bi, (pb, ab) in enumerate(zip(plan["blocks"], audio["blocks"]), 1):
        if ab["block"] != bi:
            raise SystemExit("audio-plan block order mismatch")
        t0, t1 = Q(ab["t0"]), Q(ab["t1"])
        wslice = [w for w in words if t0 - 0.05 <= w["start"] and w["end"] <= t1 + 0.5]
        hold = holds.get(bi)
        locked = None
        if hold:
            h0, h1 = Q(hold[0]), Q(hold[1])
            ng = sum(len(gate_map[(bi, e["id"])]) for e in pb["elements"])
            # the countdown beat is one slot; each side is tiled on its own so
            # neither side inherits the other's short tail
            share_pre = (h0 - t0) / (t1 - t0)
            n_pre = beat_count(h0 - t0, round(ng * share_pre) or 1)
            n_post = beat_count(t1 - h1, max(1, ng - round(ng * share_pre)))
            if n_pre + 1 + n_post < -(-ng // 4):
                n_post += 1
            pre = tile(t0, h0, wslice, n_pre)
            post = tile(h1, t1, wslice, n_post)
            segs = pre + [(h0, h1)] + post
            locked = len(pre)
        else:
            ng = sum(len(gate_map[(bi, e["id"])]) for e in pb["elements"])
            segs = tile(t0, t1, wslice, beat_count(t1 - t0, ng))
        wins = [(Q(a), Q(b)) for a, b in segs]
        for i in range(len(wins) - 1):
            wins[i] = (wins[i][0], wins[i + 1][0])
        wins[0] = (t0, wins[0][1])
        wins[-1] = (wins[-1][0], t1)

        caps = [" ".join(w["w"] for w in window_words(wslice, a, b)).strip() for a, b in wins]
        # narrative order from the authored beat sequence, then leftovers
        order = element_order(pb, pb["beats"])
        gm = {eid: gate_map[(bi, eid)] for eid in order}
        slots = allocate_beats(pb, order, gm, len(wins), locked)

        beats = []
        prev_el = None
        for k, ((a, b), (eid, gates, extra)) in enumerate(zip(wins, slots)):
            if eid == "quiz" and not gates:
                beats.append({"el": "quiz", "reveal": "timer", "focus": "timer",
                              "kind": "count", "shot": "wide", "trans": "pulse"})
                prev_el = "quiz"
                continue
            primary = gates[0][0]
            kind = gates[0][1]
            trans = KIND_TRANS.get(kind, "glide")
            if prev_el is not None and eid != prev_el and trans != "sweep":
                trans = "push"
            prev_el = eid
            rec = {"el": eid, "reveal": primary,
                   "reveals": [[g, kd] for g, kd in gates],
                   "kind": kind, "shot": SHOT_CYCLE[k % len(SHOT_CYCLE)], "trans": trans}
            rec["extra"] = extra
            beats.append(rec)
        for k, (a, b) in enumerate(wins):
            beats[k]["id"] = f"b{k + 1:02d}"
            beats[k]["t0"] = round(a, 3)
            beats[k]["t1"] = round(b, 3)
            beats[k]["cap"] = caps[k]

        # progressive stage FIRST: at most STAGE_KEEP elements live at once
        introduced = []
        for k, b in enumerate(beats):
            if b["el"] not in introduced:
                introduced.append(b["el"])
            keep = [e for e in introduced if e != b["el"]][-max(0, STAGE_KEEP - 1):]
            b["visible"] = keep + [b["el"]]

        # focus from the words spoken inside each beat window (over the stage
        # the viewer actually has: this beat's visible set)
        assign_focus(pb, beats, caps,
                     regions_map={eid: (elems.get(f"{bi}:{eid}") or {}).get("regions") or {}
                                  for eid in order})
        # OCR-verified overrides: tools/refocus_ocr_host.py measured the RENDERED
        # crop for every candidate region; a cue whose pixels carry the spoken
        # words beats one that only carries them in the data.
        for k, ov in (overrides.get(str(bi)) or {}).items():
            j = int(k) - 1
            if 0 <= j < len(beats):
                beats[j]["focus"] = ov["gate"]
                if ov["el"] != beats[j]["el"]:
                    beats[j]["focusEl"] = ov["el"]
                else:
                    beats[j].pop("focusEl", None)
        # the cue may frame another visible element (focusEl from the words); an
        # element outside `visible` renders at opacity 0, so keep it on stage
        for b in beats:
            fe = b.get("focusEl")
            if fe and fe not in b["visible"]:
                b["visible"] = (b["visible"][:STAGE_KEEP - 1]
                                if len(b["visible"]) >= STAGE_KEEP else b["visible"]) + [fe]
        for i in range(len(beats) - 1):
            beats[i]["t1"] = beats[i + 1]["t0"]
        flat.extend(beats)
        per_block.append((pb, beats))

        block_id = f"block{bi:02d}"
        el_json = json.dumps([{k2: e[k2] for k2 in ("id", "type", "frame", "data")}
                              for e in pb["elements"]], ensure_ascii=False, indent=2)
        ts = [
            f"// GENERATED by tools/emit_pace_host.py — {block_id}, {len(beats)} chunky beats, Part {pb['part']}.",
            'import type { BlockSpec } from "../../components";',
            "",
            "export const BLOCK: BlockSpec = {",
            f"  idx: {bi}, part: {pb['part']}, zone: {json.dumps(pb['zone'])}, name: {json.dumps(pb['name'])}, layout: {json.dumps(pb['layout'])}, context: {json.dumps(pb.get('context', ''))},",
            f"  elements: {el_json},",
            f"  beats: {json.dumps(beats, ensure_ascii=False, indent=2)},",
            "};",
            "",
        ]
        (bdir / f"{block_id}.ts").write_text("\n".join(ts), encoding="utf-8")

        for k, b in enumerate(beats):
            num = pos + k + 1
            name = f"{num:03d}-b{bi:02d}-{slug(b['el'])}-{slug(b['reveal'])}.tsx"
            lines = [
                f"// beat {num} · {block_id} · {b['el']}:{b['reveal']} · {b['t1'] - b['t0']:.2f}s",
                'import { makeBeatScene } from "../components";',
                f'import {{ BLOCK }} from "../stage/blocks/{block_id}";',
                "",
                f'export default makeBeatScene(BLOCK, {k}, {len(plan["blocks"])}, {json.dumps(plan.get("series", "HTTP HOST HEADER EXPLAINED"))});',
                "",
            ]
            (scenes / name).write_text("\n".join(lines), encoding="utf-8")
            names.append(name)
        pos += len(beats)

    durs = [b["t1"] - b["t0"] for b in flat]
    print(f"blocks={len(plan['blocks'])} beats={len(flat)} runtime={total_runtime:.3f}s "
          f"density={len(flat) / total_runtime:.3f}/s")
    print(f"beat dur min/avg/max = {min(durs):.2f}/{sum(durs) / len(durs):.2f}/{max(durs):.2f}s")
    print(f"sum(D) = {sum(durs):.3f} s (audio {total_runtime:.3f}, delta {sum(durs) - total_runtime:+.3f})")
    per = [len(b.get("reveals") or [b["reveal"]]) for b in flat]
    print(f"gates per beat: min {min(per)} avg {sum(per) / len(per):.2f} max {max(per)}")
    short = [(i + 1, round(b["t1"] - b["t0"], 2), b["el"], b["reveal"])
             for i, b in enumerate(flat) if b["t1"] - b["t0"] < 2.5]
    if short:
        print(f"SHORT beats (<2.5 s): {len(short)} {short[:12]}")
    vis = {}
    for b in flat:
        vis[len(b["visible"])] = vis.get(len(b["visible"]), 0) + 1
    print(f"visible-set sizes: {dict(sorted(vis.items()))}")
    print("  " + " ".join(f"{bi:02d}:{len(bs)}({(bs[0]['t1'] - bs[0]['t0']):.2f}s)"
                          for bi, (pb, bs) in enumerate(per_block, 1)))
    if args.dry:
        return

    if not args.dry:
        imports = "\n".join(f'import s{i + 1:03d} from "./scenes/{n[:-4]}?scene";' for i, n in enumerate(names))
        project = (
            "// GENERATED by tools/emit_pace_host.py — do not hand-edit.\n"
            'import { makeProject } from "@motion-canvas/core";\n'
            + imports + "\n\n"
            "export default makeProject({\n"
            f"  scenes: [{', '.join(f's{i + 1:03d}' for i in range(len(names)))}],\n"
            '  audio: "narration-real.wav",\n'
            "});\n"
        )
        (src / "project.ts").write_text(project, encoding="utf-8")

        man = {
            "runtime": total_runtime, "scenes": len(names), "beats": len(flat),
            "blocks": [{
                "block": pb["name"], "part": pb["part"], "zone": pb["zone"], "layout": pb["layout"],
                "elements": [{"id": e["id"], "type": e["type"], "frame": e["frame"]} for e in pb["elements"]],
                "beats": bs,
            } for pb, bs in per_block],
        }
        (HERE / "out/beat-manifest.json").write_text(
            json.dumps(man, indent=1, ensure_ascii=False), encoding="utf-8")

        for pb, bts in per_block:
            pb["beats"] = [{k2: b[k2] for k2 in ("el", "reveal", "focus", "focusEl", "kind", "shot",
                                                 "trans", "cap", "t0", "t1", "reveals", "extra",
                                                 "visible") if k2 in b} for b in bts]
        plan["version"] = 5
        plan["standard"] = (
            "PACE MANDATE: beats 3-4 s (~0.29/s), ONE focus object at a time (max 3 "
            "elements visible, the others at 55% context ink), sequential reveals that "
            "complete and hold, documented silent finish holds (out/holds.json). Focus is "
            "word-timestamp driven (tools/focus_sync.py)."
        )
        plan_path.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
        print(f"applied -> {plan_path.name}, out/beat-manifest.json, {len(names)} scenes")


if __name__ == "__main__":
    main()
