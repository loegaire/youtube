#!/usr/bin/env python3
"""PACE emitter: chunky beats (3-4 s), ONE staged OBJECT per beat, progressive stage.

Model (references/scene-compiler.md, PACE MANDATE):
  * beats are cut on real word pauses into 2.6-4.4 s chunks (quiz countdowns stay
    one 6 s beat = the only silent holds in the narration);
  * each beat stages ONE element: its remaining gates animate in a short
    stagger (~1.2 s), then HOLD for the rest of the beat (nothing new appears);
    a block's beats are allocated to its elements in narrative order, so the
    story advances one object at a time;
  * `visible` keeps at most STAGE_KEEP recently introduced elements — the
    focused one at full ink, the others at 55 % context ink, everything older
    cleared. That is the "max 2-3 visible elements" rule.

Writes src/stage/blocks/blockNN.ts, src/scenes/NNN-*.tsx, src/project.ts,
out/beat-manifest.json, and replaces the plan's beats with the emitted ones.

Run: python3 tools/emit_pace_csrf.py
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
import focus_sync as FS  # noqa: E402

FPS = 60
Q = lambda t: round(t * FPS) / FPS  # noqa: E731
SHOT_CYCLE = ["wide", "push-l", "push-r", "top", "drift", "bottom", "push-l", "wide"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep",
              "count": "pulse"}
STAGE_KEEP = 3          # focus + 2 context objects (PACE MANDATE)
MAX_GATES_PER_BEAT = 4  # a staggered build that finishes inside ~1.2 s


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:28]


def sentence_ends(words):
    return {w["end"] for w in words if re.search(r"[.?!;:]$", w["w"].strip())}


def split_span(words, a, b, target=3.5, lo=2.6, hi=4.4):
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
    merged = []
    for seg in out:
        if merged and seg[1] - seg[0] < lo and merged[-1][1] - merged[-1][0] + seg[1] - seg[0] <= hi + 0.6:
            merged[-1] = (merged[-1][0], seg[1])
        else:
            merged.append(seg)
    if len(merged) > 1 and merged[0][1] - merged[0][0] < lo and \
            merged[0][1] - merged[0][0] + merged[1][1] - merged[1][0] <= hi + 0.6:
        merged = [(merged[0][0], merged[1][1])] + merged[2:]
    # runts that could not be merged (neighbour already at the ceiling) are
    # re-cut together with that neighbour around the pair's middle; if a word
    # boundary still leaves a runt, merge the pair regardless (a 5-6 s beat is
    # acceptable, a sub-2.6 s flash is not).
    for _ in range(4):
        runt = next((i for i, (a, b) in enumerate(merged) if b - a < lo and len(merged) > 1), None)
        if runt is None:
            break
        j = runt - 1 if runt > 0 else runt + 1
        a2 = min(merged[runt][0], merged[j][0])
        b2 = max(merged[runt][1], merged[j][1])
        mid = (a2 + b2) / 2
        wb = [w["end"] for w in words if a2 + lo <= w["end"] <= b2 - lo]
        t = min(wb, key=lambda x: abs(x - mid)) if wb else mid
        lo_i, hi_i = sorted((runt, j))
        if t - a2 < lo or b2 - t < lo:
            merged[lo_i:hi_i + 1] = [(a2, b2)]
            continue
        merged[lo_i:hi_i + 1] = [(a2, t), (t, b2)]
    return merged


def window_words(words, a, b):
    return [w for w in words if a - 0.02 <= w["start"] < b]


def element_order(block):
    """Narrative order: first appearance in the authored (v3) beat sequence."""
    order = []
    for b in block["beats"]:
        eid = b.get("el")
        if eid and eid not in order:
            order.append(eid)
    for e in block["elements"]:
        if e["id"] not in order:
            order.append(e["id"])
    return order


def allocate_beats(block, n, hold_slot=None):
    """Turn n beat slots into per-beat (el, gates[], extra) in narrative order.

    The block's gates are laid out element by element in flow order and cut into
    n-1..n chunks (<=MAX_GATES_PER_BEAT gates each, >=1). A chunk normally holds
    one element's gates (ONE object per beat); a chunk that crosses an element
    boundary carries the next element as `extra`, which is the beat where the
    viewer sees two objects (allowed: max 2-3 visible). Every gate is used once.
    """
    order = element_order(block)
    steps = {e["id"]: [tuple(s) for s in e["steps"]] for e in block["elements"]}
    slots = n - (1 if hold_slot is not None else 0)
    if slots < 1:
        raise SystemExit(f"{block['name']}: no slots")

    seq = [(eid, g, kd) for eid in order for g, kd in steps[eid]]
    if not seq:
        raise SystemExit(f"{block['name']}: no gates")
    # element units: consecutive gates of one element; a unit needs >=1 beat
    units, cur = [], []
    for item in seq:
        if cur and cur[-1][0] != item[0]:
            units.append(cur)
            cur = []
        cur.append(item)
    if cur:
        units.append(cur)

    need = lambda u: -(-len(u) // MAX_GATES_PER_BEAT)  # noqa: E731
    while len(units) > 1 and sum(need(u) for u in units) > slots:
        # merge the cheapest pair (fewest combined gates)
        i = min(range(len(units) - 1), key=lambda j: len(units[j]) + len(units[j + 1]))
        units[i] = units[i] + units[i + 1]
        del units[i + 1]
    if sum(need(u) for u in units) > slots:
        # a single element wider than one beat can carry: raise the cap for it
        MAX = max(len(u) for u in units)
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
        for j in range(k):
            left_beats, left_gates = k - j, len(u) - idx
            take = max(1, -(-left_gates // left_beats))
            take = min(take, max(MAX_GATES_PER_BEAT, -(-len(u) // k)), left_gates)
            chunk = u[idx:idx + take]
            idx += take
            by_el: list[list] = []
            for eid, g, kd in chunk:
                if by_el and by_el[-1][0] == eid:
                    by_el[-1][1].append((g, kd))
                else:
                    by_el.append([eid, [(g, kd)]])
            prime_el, prime_gates = by_el[0]
            extra = [{"el": e, "reveals": [[g, kd] for g, kd in gs]} for e, gs in by_el[1:]]
            plan.append((prime_el, prime_gates, extra))
    assert len(plan) == slots, (len(plan), slots, block["name"])
    for eid in order:                              # coverage proof
        seen = {g for el, gs, ex in plan if el == eid for g, _k in gs}
        for ex in [x for el, gs, exs in plan for x in exs]:
            if ex["el"] == eid:
                seen |= {g for g, _k in ex["reveals"]}
        want = {g for g, _k in steps[eid]}
        if seen != want:
            raise SystemExit(f"{block['name']}/{eid}: gates lost {sorted(want - seen)}")
    if hold_slot is not None:
        plan.insert(hold_slot, ("quiz", [], []))
    return plan


def main() -> None:
    plan_path = HERE / "stage-plan-csrf.json"
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    audio = json.loads((HERE / "out/audio-plan.json").read_text())
    words = json.loads((HERE / "out/words.json").read_text())["words"]
    holds = {int(k): v for k, v in json.loads((HERE / "out/holds.json").read_text()).items()
             if str(k).isdigit()}
    total_runtime = float(audio["total"])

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
    # the quiz countdown `timer` gate belongs to the hold beat only
    for pb in plan["blocks"]:
        for e in pb["elements"]:
            e["steps"] = [st for st in e["steps"] if st[0] != "timer"]
    for bi, (pb, ab) in enumerate(zip(plan["blocks"], audio["blocks"]), 1):
        t0, t1 = Q(ab["t0"]), Q(ab["t1"])
        wslice = [w for w in words if t0 - 0.05 <= w["start"] and w["end"] <= t1 + 0.5]
        hold = holds.get(bi)
        locked = None
        if hold:
            h0, h1 = Q(hold[0]), Q(hold[1])
            pre = split_span(wslice, t0, h0)
            post = split_span(wslice, h1, t1)
            segs = pre + [(h0, h1)] + post
            locked = len(pre)
        else:
            segs = split_span(wslice, t0, t1)
        wins = [(Q(a), Q(b)) for a, b in segs]
        for i in range(len(wins) - 1):
            wins[i] = (wins[i][0], wins[i + 1][0])
        wins[0] = (t0, wins[0][1])
        wins[-1] = (wins[-1][0], t1)

        caps = [" ".join(w["w"] for w in window_words(wslice, a, b)).strip() for a, b in wins]
        plan_slots = allocate_beats(pb, len(wins), locked)

        beats = []
        prev_el = None
        for k, ((a, b), (eid, gates, extra)) in enumerate(zip(wins, plan_slots)):
            if eid == "quiz" and not gates:
                beats.append({"el": "quiz", "reveal": "timer", "reveals": [["timer", "count"]],
                              "kind": "count", "shot": "wide", "trans": "pulse"})
                prev_el = "quiz"
                continue
            primary = gates[0][0]
            kind = gates[0][1]
            trans = KIND_TRANS.get(kind, "glide")
            if prev_el is not None and eid != prev_el and trans != "sweep":
                trans = "push"
            prev_el = eid
            rec = {
                "el": eid, "reveal": primary, "reveals": [[g, kd] for g, kd in gates],
                "kind": kind, "shot": SHOT_CYCLE[k % len(SHOT_CYCLE)], "trans": trans,
            }
            if extra:
                rec["extra"] = [{"el": ex["el"], "reveals": [[g, kd] for g, kd in ex["reveals"]]}
                                for ex in extra]
            beats.append(rec)
        for k, (a, b) in enumerate(wins):
            beats[k]["id"] = f"b{k + 1:02d}"
            beats[k]["t0"] = round(a, 3)
            beats[k]["t1"] = round(b, 3)
            beats[k]["cap"] = caps[k]
        FS.assign(pb, beats, caps)

        # progressive stage: at most STAGE_KEEP elements live at once. The
        # beat's staged object AND the element its amber cue frames must both be
        # live (a cue over an invisible panel frames blank canvas). The block's
        # ANCHOR (its first staged element - the lab / source card the block is
        # set in) stays on stage as dimmed context for the whole block, so the
        # viewer never loses the setting and the anchor's material keeps
        # covering the words that name it.
        anchor = element_order(pb)[0] if pb["elements"] else beats[0]["el"]
        prev_focus: list[str] = []
        for k, b in enumerate(beats):
            cue_el = b.get("focusEl") or b["el"]
            head = [cue_el] if cue_el == b["el"] else [cue_el, b["el"]]
            head = [anchor] + [e for e in head if e != anchor]
            keep = [e for e in reversed(prev_focus) if e not in head][:max(0, STAGE_KEEP - len(head))]
            b["visible"] = head + keep
            prev_focus.append(b["el"])
        for i in range(len(beats) - 1):
            beats[i]["t1"] = beats[i + 1]["t0"]
        flat.extend(beats)
        per_block.append((pb, beats))

        block_id = f"block{bi:02d}"
        ts = [
            f"// GENERATED by tools/emit_pace_csrf.py — {block_id}, {len(beats)} chunky beats, Part {pb['part']}.",
            'import type { BlockSpec } from "../../components";',
            "",
            f"export const BLOCK: BlockSpec = {{",
            f"  idx: {bi}, part: {pb['part']}, zone: {json.dumps(pb['zone'])}, name: {json.dumps(pb['name'])}, layout: {json.dumps(pb['layout'])}, context: {json.dumps(pb.get('context', ''))},",
            f"  elements: {json.dumps([{k: e[k] for k in ('id', 'type', 'frame', 'data')} for e in pb['elements']], ensure_ascii=False, indent=2)},",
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
                f'export default makeBeatScene(BLOCK, {k}, {len(plan["blocks"])}, {json.dumps(plan.get("series", "CSRF EXPLAINED"))});',
                "",
            ]
            (scenes / name).write_text("\n".join(lines), encoding="utf-8")
            names.append(name)
        pos += len(beats)

    imports = "\n".join(f'import s{i + 1:03d} from "./scenes/{n[:-4]}?scene";' for i, n in enumerate(names))
    project = (
        "// GENERATED by tools/emit_pace_csrf.py — do not hand-edit.\n"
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
    (HERE / "out/beat-manifest.json").write_text(json.dumps(man, indent=1, ensure_ascii=False),
                                                encoding="utf-8")

    for pb, bts in per_block:
        pb["beats"] = [{k2: b[k2] for k2 in ("id", "el", "reveal", "focus", "focusEl", "kind",
                                             "shot", "trans", "cap", "t0", "t1", "reveals",
                                             "visible", "extra") if k2 in b}
                       for b in bts]
    plan_path.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

    durs = [b["t1"] - b["t0"] for b in flat]
    print(f"scenes={len(names)} beats={len(flat)} runtime={total_runtime:.3f}s "
          f"density={len(flat) / total_runtime:.3f}/s")
    print(f"beat dur min/avg/max = {min(durs):.2f}/{sum(durs) / len(durs):.2f}/{max(durs):.2f}s")
    print(f"sum(D) = {sum(durs):.3f} s (audio {total_runtime:.3f}, delta {sum(durs) - total_runtime:+.3f})")
    per = [len(b["reveals"]) for b in flat]
    print(f"gates per beat: min {min(per)} avg {sum(per) / len(per):.2f} max {max(per)}")


if __name__ == "__main__":
    main()
