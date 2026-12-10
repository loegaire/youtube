#!/usr/bin/env python3
"""Scene emitter v2: stage plan + captions + narration timing -> scenes/*.tsx.

Each script block becomes ONE Motion Canvas scene that stages the block's
elements once (from stage-plan.json). The block's narration is sliced into
2.0-2.6 s beats; every beat is a `shot(id, (ctx) => { ctx.focus(el, target,
trans) })` call that MOVES THE HIGHLIGHT over the persistent material — no
per-beat mounting, no spoken words on the stage.

Timing comes from captions.srt (the shipped narration), not the script header.
D records are the beat spans, so scene duration === sum(D) of its beats.

Usage:
  emit_scenes_v2.py stage-plan-oauth.json --script <script.md> --captions captions.srt
                    [--src src] [--audio /narration-real.wav] [--out out/beat-manifest.json]
"""
from __future__ import annotations

import argparse
import json
import math
import re
from difflib import SequenceMatcher
from pathlib import Path

from stage_plan import parse_script, parse_srt, norm

# ------------------------------------------------------------------- slicing


def split_words(words, target=2.15, min_d=1.7, max_d=2.45):
    """[(start,end,[words])] — beats near `target`, cut on the word closest to it.

    Clause punctuation within ~0.4 s of the target wins; otherwise the word
    whose start is closest to the target ends the beat. Short tails are folded
    by the caller.
    """
    if not words:
        return []
    segs, i, n = [], 0, len(words)
    while i < n:
        start = words[i][2]
        j = i
        while j + 1 < n and words[j + 1][2] - start < target:
            j += 1
        cands = [k for k in range(i, min(n, j + 2))
                 if min_d * 0.85 <= words[k][2] - start <= max_d]
        if not cands:
            cands = [min(j, n - 1)]

        def score(k: int) -> float:
            d = words[k][2] - start
            sc = abs(d - target)
            if re.search(r"[.,;:!?][\"')\]]?$", words[k][1]):
                sc -= 0.35
            return sc

        cut = min(cands, key=score)
        end = words[cut][2] + 0.14
        if cut + 1 < n:
            end = min(end, words[cut + 1][2])
        segs.append((start, end, words[i:cut + 1]))
        i = cut + 1
    merged = []
    for seg in segs:
        if merged and (seg[1] - seg[0] < 1.6):
            ps, pe, pw = merged[-1]
            if seg[1] - ps <= max_d + 0.35:
                merged[-1] = (ps, seg[1], pw + seg[2])
                continue
        merged.append(seg)
    return merged


def align_blocks(blocks, cues):
    """Per block: (t0, t1, [(norm, orig, t)]) from caption word times."""
    words = []
    for c in cues:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            words.append((norm(w), w, c["start"] + (i + 0.5) * span / len(ws)))
    dlg, spans, pos = [], [], 0
    for b in blocks:
        dw = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((pos, pos + len(dw), b))
        dlg.extend(dw)
        pos += len(dw)
    sm = SequenceMatcher(None, [norm(w) for w in dlg], [w[0] for w in words], autojunk=False)
    d2c = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = bb + off
    out = []
    for d0, d1, blk in spans:
        idxs = [d2c[i] for i in range(d0, d1) if i in d2c]
        if not idxs:
            raise SystemExit(f"block {blk['name']!r} did not align to captions")
        c0, c1 = min(idxs), max(idxs) + 1
        out.append((blk, c0, c1))
    return words, out


# ----------------------------------------------------------------- focus walk

def pick_focus(beats, elements):
    """Assign every beat a highlighted region of the staged material.

    Three passes:
      1. ORDERED WINDOWS — the Dance build and the recap declare `ordered`
         elements; their targets are reserved in declared order across evenly
         spaced beat windows, so nodes light left-to-right instead of camping.
      2. COVERAGE — every remaining target gets at least one beat, so no part
         of the scene is dead.
      3. WALK — leftover beats take the best lexical `when` match with recency
         penalties; ordered targets unlock only after their reserved beat.

    Acts ride along with the chosen target.
    """
    cands = []
    for el in elements:
        for f in el.get("focus") or []:
            cands.append({
                "el": el["id"], "target": f["t"], "act": f.get("act"),
                "when": set(re.findall(r"[a-z0-9_]+", (f.get("when") or "").lower())),
            })
    if not cands:
        raise SystemExit("block has no focus candidates")
    n = len(beats)
    beat_words = [set(re.findall(r"[a-z0-9_]+", b["text"].lower())) for b in beats]
    # inverse document frequency: distinctive material ("pkce", "wildcard",
    # "ceo", "traversal") outranks generic glue ("oauth", "token", "client").
    all_when = set().union(*(c["when"] for c in cands)) if cands else set()
    df = {w: sum(1 for bw in beat_words if w in bw) for w in all_when}
    idf = {w: math.log((n + 1) / (1 + df[w])) + 0.2 for w in all_when}
    scores = [[sum(idf.get(w, 0) for w in (c["when"] & beat_words[i])) for c in cands]
              for i in range(n)]
    # optional story-phase prior: an element declared for the first third of the
    # block outranks a lexically-equal element declared for the last third.
    phase = {el["id"]: el.get("phase") for el in elements}
    for i in range(n):
        for j, c in enumerate(cands):
            ph = phase.get(c["el"])
            if ph and ph[0] <= (i / max(1, n - 1)) <= ph[1]:
                scores[i][j] += 1.4
    assigned: list[int | None] = [None] * n

    # 1. ordered targets, spread over evenly spaced windows.
    ordered = {
        el["id"]: [j for j, c in enumerate(cands) if c["el"] == el["id"]]
        for el in elements if (el.get("data") or {}).get("ordered")
    }
    for eid, seq in ordered.items():
        m = max(1, len(seq))
        for k, j in enumerate(seq):
            lo = (k * n) // m
            hi = max(lo, ((k + 1) * n) // m - 1)
            free = [i for i in range(lo, hi + 1) if assigned[i] is None]
            if not free:
                free = [i for i in range(n) if assigned[i] is None]
            if not free:
                break
            best_i = max(free, key=lambda i: (scores[i][j], -i))
            assigned[best_i] = j

    # 2. greedy best-match: take the highest-scoring (beat,target) pairs first,
    #    never using the same target twice. With targets >= beats this assigns
    #    each beat distinct material chosen by content, not by position.
    used = {j for j in assigned if j is not None}
    pairs = sorted(((scores[i][j], i, j) for i in range(n) for j in range(len(cands))),
                   key=lambda t: (-t[0], t[1], t[2]))
    for sc, i, j in pairs:
        if sc <= 0:
            break
        if assigned[i] is None and j not in used:
            assigned[i] = j
            used.add(j)

    # 2b. every element with focus material must appear at least once.
    for el in elements:
        js = [j for j, c in enumerate(cands) if c["el"] == el["id"]]
        if not js or any(a in js for a in assigned):
            continue
        best = (None, None, -1e9)
        for j in js:
            for i in range(n):
                if assigned[i] is None and scores[i][j] > best[2]:
                    best = (i, j, scores[i][j])
        if best[0] is not None:
            assigned[best[0]] = best[1]
            used.add(best[1])

    # 2c. any beats still free (more beats than targets left): spread the
    #     remaining targets near their proportional position.
    free = [i for i in range(n) if assigned[i] is None]
    rest = [j for j in range(len(cands)) if j not in used]
    for k, j in enumerate(rest):
        if not free:
            break
        expected = n * (j + 1) / (len(cands) + 1)
        i = min(free, key=lambda q: abs(q - expected))
        assigned[i] = j
        free.remove(i)
        used.add(j)

    unlock = {j: i for i, j in enumerate(assigned) if j is not None}

    # 3. walk the remaining beats (with a per-target cap so no actor camps).
    last_used = {el["id"]: -99 for el in elements}
    used_count = {j: sum(1 for a in assigned if a == j) for j in range(len(cands))}
    cap = max(1, round(n * 0.3))
    prev_el, prev_t = None, None
    out = []
    for i, b in enumerate(beats):
        if assigned[i] is not None:
            best = cands[assigned[i]]
        else:
            allowed = []
            for j, c in enumerate(cands):
                if c["el"] in ordered and i < unlock.get(j, n):
                    continue
                if used_count[j] >= cap:
                    continue
                allowed.append((j, c))
            if not allowed:
                allowed = [(j, c) for j, c in enumerate(cands)
                           if not (c["el"] in ordered and i < unlock.get(j, n))]
            bw = beat_words[i]
            best, best_j, best_score = None, -1, -1e9
            for j, c in allowed:
                score = scores[i][j]
                if c["el"] == prev_el:
                    score -= 0.55
                if c["target"] == prev_t:
                    score -= 0.9
                if i - last_used[c["el"]] <= 1:
                    score -= 0.35
                score -= 0.55 * used_count[j]
                if score > best_score:
                    best, best_j, best_score = c, j, score
            if best_score <= 0:
                best = min(allowed, key=lambda jc: (last_used[jc[1]["el"]], jc[0]))[1]
        best_j = cands.index(best)
        # never sit on the same material twice in a row: if the pick repeats the
        # previous beat's (element,target) and another candidate exists, take the
        # next-best alternative. Every beat must advance the stage.
        if out and best["el"] == out[-1]["el"] and best["target"] == out[-1]["target"]:
            alts = []
            if assigned[i] is None:
                alts = [t for t in allowed
                        if not (t[1]["el"] == best["el"] and t[1]["target"] == best["target"])]
            if not alts:
                alts = [(j, c) for j, c in enumerate(cands)
                        if not (c["el"] == best["el"] and c["target"] == best["target"])]
            if alts:
                best_j, best = max(alts, key=lambda jc: scores[i][jc[0]])
        used_count[best_j] = used_count.get(best_j, 0) + 1
        prev_el, prev_t = best["el"], best["target"]
        last_used[best["el"]] = i
        if best["target"].startswith("line."):
            trans = "sweep"
        elif best["target"] == "box":
            trans = "pulse"
        elif out and best["el"] != out[-1]["el"]:
            trans = "push"
        else:
            trans = "glide"
        out.append({"el": best["el"], "target": best["target"], "trans": trans,
                    "act": best.get("act")})
    return out


# ---------------------------------------------------------------------- emit

def ts(x) -> str:
    return json.dumps(x, ensure_ascii=False)


def emit_scene(path: Path, idx: int, total: int, block: dict, beats: list[dict],
               series: str) -> str:
    ids = [f"b{i + 1:03d}" for i in range(len(beats))]
    D = {k: round(b["t1"] - b["t0"], 3) for k, b in zip(ids, beats)}
    CAPS = {k: b["text"] for k, b in zip(ids, beats)}
    SPEC = {"elements": [{k: el[k] for k in ("id", "type", "slot", "data")}
                         for el in block["elements"]]}
    lines = [
        f"// GENERATED by tools/emit_scenes_v2.py — block {idx + 1}/{total}, "
        f"{len(beats)} beats, Part {block['part']}.",
        "// Staged once from stage-plan.json; beats move the highlight. Do not hand-edit.",
        'import { makeScene2D } from "@motion-canvas/2d";',
        "import {",
        "  Backdrop,",
        "  BeatRunner,",
        "  CaptionRail,",
        "  Stage,",
        "  type FocusTransition,",
        "  type StageSpec,",
        '} from "../components";',
        "",
        f"const SPEC: StageSpec = {ts(SPEC)};",
        "",
        f"const D: Record<string, number> = {ts(D)};",
        "",
        f"const CAPS: Record<string, string> = {ts(CAPS)};",
        "",
        f"const FOCUS: Record<string, [string, string, FocusTransition, string | null]> = {ts({k: [b['focus']['el'], b['focus']['target'], b['focus']['trans'], b['focus'].get('act') or None] for k, b in zip(ids, beats)})};",
        "",
        "export default makeScene2D(function* (view) {",
        "  const cap = new CaptionRail();",
        "  const stage = new Stage(SPEC);",
        "  view.add(",
        "    <>",
        f'      <Backdrop tag="Part {block["part"]}" index="{idx + 1:02d} / {total:02d}" series="{series}" />',
        "      {stage}",
        "      {cap}",
        "    </>,",
        "  );",
        "  const runner = new BeatRunner(stage, cap, D, CAPS);",
        "  const shot = (id: string, body: (ctx: any) => void) => runner.shot(id, body);",
        "  (window as any).__stageDump = () => stage.dumpText();",
        "  (window as any).__stageMissing = () => stage.missing;",
        "  (window as any).__stageDebug = () => stage.debug();",
    ]
    for k in ids:
        lines.append(
            f'  yield* shot("{k}", (ctx) => {{ const [el, target, trans, act] = FOCUS["{k}"]; ctx.focus(el, target, trans, act); }});'
        )
    lines.append("});")
    path.write_text("\n".join(lines) + "\n", encoding="utf-8")
    return path.name


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("--script", required=True)
    ap.add_argument("--captions", required=True)
    ap.add_argument("--src", default="src")
    ap.add_argument("--audio", default="/narration-real.wav")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--target", type=float, default=2.15)
    ap.add_argument("--duration", type=float, default=None, help="master narration duration (s)")
    args = ap.parse_args()

    plan = json.loads(Path(args.plan).read_text(encoding="utf-8"))
    parts, blocks = parse_script(Path(args.script))
    cues = parse_srt(Path(args.captions))
    if len(plan["blocks"]) != len(blocks):
        raise SystemExit(f"{len(plan['blocks'])} plan blocks vs {len(blocks)} script blocks")
    runtime = args.duration if args.duration else (cues[-1]["end"] if cues else blocks[-1]["h1"])
    words, aligned = align_blocks(blocks, cues)

    # beats per block: equal time divisions (~2.2 s), snapped to word starts
    allbeats = []
    for pb, (sb, c0, c1) in zip(plan["blocks"], aligned):
        ws = words[c0:c1]
        b_t0 = max(0.0, ws[0][2] - 0.2)
        b_t1 = (runtime if pb is plan["blocks"][-1] else ws[-1][2] + 0.3)
        dur = b_t1 - b_t0
        n = max(2, round(dur / args.target))
        bounds = [b_t0]
        for k in range(1, n):
            want = b_t0 + dur * k / n
            near = min(ws, key=lambda w: abs(w[2] - want))
            bounds.append(near[2] if abs(near[2] - want) <= 0.55 else want)
        bounds.append(b_t1)
        beats = []
        for a, z in zip(bounds[:-1], bounds[1:]):
            inside = [w for w in ws if a <= w[2] < z]
            if not inside:
                inside = [min(ws, key=lambda w: abs(w[2] - (a + z) / 2))]
            text = " ".join(w[1] for w in inside).strip()
            beats.append({"t0": a, "t1": z, "text": text, "block": sb["name"]})
        focus = pick_focus(beats, pb["elements"])
        for b, f in zip(beats, focus):
            b["focus"] = f
        allbeats.append((pb, sb, beats))

    flat = [b for _, _, bs in allbeats for b in bs]
    for i in range(len(flat) - 1):
        boundary = round(min(flat[i]["t1"], flat[i + 1]["t0"]), 3)
        if boundary <= flat[i]["t0"]:
            boundary = round((flat[i]["t0"] + flat[i + 1]["t0"]) / 2, 3)
        flat[i]["t1"] = boundary
        flat[i + 1]["t0"] = boundary
    flat[0]["t0"] = 0.0
    flat[-1]["t1"] = round(runtime, 3)

    src = Path(args.src)
    scenes = src / "scenes"
    scenes.mkdir(parents=True, exist_ok=True)
    for old in scenes.glob("*.tsx"):
        old.unlink()

    names = []
    pos = 0
    for i, (pb, sb, beats) in enumerate(allbeats):
        n = len(beats)
        # refresh the contiguous boundaries into this block's beat list
        for j, b in enumerate(beats):
            b["t0"], b["t1"] = flat[pos + j]["t0"], flat[pos + j]["t1"]
        pos += n
        slug = re.sub(r"[^a-z0-9]+", "-", sb["zone"].lower()).strip("-")
        name = f"{i + 1:02d}-part{sb['part']}-{slug}.tsx"
        emit_scene(scenes / name, i, len(allbeats), pb, beats, plan.get("series", "OAUTH EXPLAINED"))
        names.append(name)

    imports = "\n".join(
        f'import s{i + 1:02d} from "./scenes/{n[:-4]}?scene";' for i, n in enumerate(names)
    )
    project = (
        "// GENERATED by tools/emit_scenes_v2.py — do not hand-edit.\n"
        'import { makeProject } from "@motion-canvas/core";\n'
        + imports + "\n\n"
        "export default makeProject({\n"
        f"  scenes: [{', '.join(f's{i + 1:02d}' for i in range(len(names)))}],\n"
        f'  audio: "{args.audio}",\n'
        "});\n"
    )
    (src / "project.ts").write_text(project, encoding="utf-8")

    manifest = []
    for (pb, sb, beats) in allbeats:
        manifest.append({
            "block": sb["name"], "part": sb["part"], "zone": sb["zone"],
            "elements": [{"id": e["id"], "type": e["type"], "slot": e["slot"]} for e in pb["elements"]],
            "beats": [{"id": f"b{j + 1:03d}", "t0": round(b["t0"], 3), "t1": round(b["t1"], 3),
                       "d": round(b["t1"] - b["t0"], 3), "text": b["text"], **b["focus"]}
                      for j, b in enumerate(beats)],
        })
    mp = Path(args.manifest)
    mp.parent.mkdir(parents=True, exist_ok=True)
    mp.write_text(json.dumps({"runtime": runtime, "scenes": manifest}, indent=1), encoding="utf-8")

    total_d = sum(b["t1"] - b["t0"] for b in flat)
    durs = [bs[-1]["t1"] - bs[0]["t0"] for _, _, bs in allbeats]
    print(f"scenes={len(names)} beats={len(flat)} total={total_d:.3f}s runtime={runtime:.3f}s "
          f"density={len(flat) / runtime:.3f}/s")
    print(f"beats/scene min/avg/max = {min(len(b) for _, _, b in allbeats)}/"
          f"{sum(len(b) for _, _, b in allbeats) / len(allbeats):.1f}/{max(len(b) for _, _, b in allbeats)}")
    print(f"scene duration min/avg/max = {min(durs):.1f}/{sum(durs) / len(durs):.1f}/{max(durs):.1f}s")
    print(f"beat range = {min(b['t1'] - b['t0'] for b in flat):.2f}-{max(b['t1'] - b['t0'] for b in flat):.2f}s")
    print(f"wrote {src / 'project.ts'}, {len(names)} scene files, {mp}")


if __name__ == "__main__":
    main()
