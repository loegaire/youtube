#!/usr/bin/env python3
"""Scene emitter v4-CSRF: one scene file per BEAT, focus from word time.

Reads the v4 stage plan (explicit beats, explicit element frames), aligns each
block to the shipped captions, splits the block into exactly len(beats) slices
at word boundaries, and writes:

  src/stage/blocks/blockNN.ts   — BlockSpec (elements + timed beats)
  src/scenes/NNN-bNN-kk-....tsx — one 6-line scene per beat
  src/project.ts                — imports every scene

Nothing is rendered here.
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
from difflib import SequenceMatcher
from pathlib import Path

from stage_plan import parse_script, parse_srt, norm
from focus_sync import assign as assign_focus, assign_beats


def align(blocks, cues):
    words = []
    for c in cues:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            words.append((norm(w), w, c["start"] + (i + 0.5) * span / len(ws)))
    dlg, spans, pos = [], [], 0
    for b in blocks:
        dw = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((pos, pos + len(dw)))
        dlg += dw
        pos += len(dw)
    sm = SequenceMatcher(None, [norm(w) for w in dlg], [w[0] for w in words], autojunk=False)
    d2c = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = bb + off
    out = []
    for d0, d1 in spans:
        idx = [d2c[i] for i in range(d0, d1) if i in d2c]
        if not idx:
            raise SystemExit("block did not align")
        out.append((words, min(idx), max(idx) + 1))
    return out


def slug(s: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:28]


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan")
    ap.add_argument("--script", required=True)
    ap.add_argument("--captions", required=True)
    ap.add_argument("--src", default="src")
    ap.add_argument("--audio", default="/narration-real.wav")
    ap.add_argument("--tail-pad", choices=["auto", "off"], default="auto",
                    help="extend the last block to the probed audio duration")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--holds", default=None, help="out/holds.json: block -> [start,end]")
    args = ap.parse_args()

    plan = json.loads(Path(args.plan).read_text(encoding="utf-8"))
    _parts, blocks = parse_script(Path(args.script))
    cues = parse_srt(Path(args.captions))
    if len(plan["blocks"]) != len(blocks):
        raise SystemExit(f"{len(plan['blocks'])} plan blocks vs {len(blocks)} script blocks")
    runtime = cues[-1]["end"]
    # The shipped narration track can run past the last caption cue (here by
    # 0.298 s). The scene chain must tile the AUDIO, not the caption file, or
    # the master ends short of the narration and the sync gate reads a delta.
    if args.tail_pad != "off":
        audio = Path(args.audio)
        if not audio.exists():
            audio = Path(__file__).resolve().parent.parent / audio
        probed = subprocess.run(
            ["ffprobe", "-v", "error", "-show_entries", "format=duration",
             "-of", "default=nw=1:nk=1", str(audio)],
            capture_output=True, text=True,
        ).stdout.strip()
        if probed:
            runtime = max(runtime, float(probed))
    aligned = align(blocks, cues)

    holds = {}
    if args.holds and Path(args.holds).exists():
        holds = {int(k): v for k, v in json.loads(Path(args.holds).read_text()).items()}

    src = Path(args.src)
    bdir = src / "stage" / "blocks"
    bdir.mkdir(parents=True, exist_ok=True)
    for old in bdir.glob("*.ts"):
        old.unlink()
    scenes = src / "scenes"
    scenes.mkdir(parents=True, exist_ok=True)
    for old in scenes.glob("*.tsx"):
        old.unlink()
    for old in scenes.glob("*.meta"):
        old.unlink()

    total = sum(len(b["beats"]) for b in plan["blocks"])
    series = plan.get("series", "CSRF EXPLAINED")
    flat = []
    names = []
    per_block = []
    pos = 0

    # block windows, forced contiguous across the master so the scene chain
    # covers the narration exactly once
    windows = []
    for (words, c0, c1) in aligned:
        ws = words[c0:c1]
        windows.append([max(0.0, ws[0][2] - 0.2), ws[-1][2] + 0.3])
    windows[0][0] = 0.0
    windows[-1][1] = runtime
    for i in range(len(windows) - 1):
        boundary = (windows[i][1] + windows[i + 1][0]) / 2
        windows[i][1] = boundary
        windows[i + 1][0] = boundary

    for bi, (pb, (words, c0, c1)) in enumerate(zip(plan["blocks"], aligned), 1):
        ws = words[c0:c1]
        t0, t1 = windows[bi - 1]
        n = len(pb["beats"])
        bounds = [t0]
        for k in range(1, n):
            want = t0 + (t1 - t0) * k / n
            near = min(ws, key=lambda w: abs(w[2] - want))
            bounds.append(near[2] if abs(near[2] - want) <= 0.7 else want)
        bounds.append(t1)
        # a timed hold (quiz countdown) must be ONE beat: force the boundary
        # pair around the block's timer beat onto the hold edges, then let the
        # neighbouring beats absorb the shift.
        hold = holds.get(bi)
        if hold:
            h0, h1 = hold
            k = next((j for j, sb in enumerate(pb["beats"]) if sb["reveal"] == "timer"), None)
            if k is None or k >= len(bounds) - 1:
                raise SystemExit(f"block {bi}: hold present but no timer beat")
            pre, post = k, n - k - 1
            pre_b = [t0] + [t0 + (h0 - t0) * j / pre for j in range(1, pre)] + [h0]
            post_b = [h1] + [h1 + (t1 - h1) * j / post for j in range(1, post)] + [t1]
            bounds = pre_b + post_b
            # gentle caption snapping inside each side, never crossing a hold edge
            for j in range(1, len(bounds) - 1):
                lo, hi = bounds[j - 1] + 0.6, bounds[j + 1] - 0.6
                near = min(ws, key=lambda w: abs(w[2] - bounds[j]))
                if lo <= near[2] <= hi:
                    bounds[j] = near[2]
        # quantize every beat boundary to the player's 60 fps grid: each scene
        # tops off at a whole-frame target, so quantized boundaries make the
        # 261-scene chain sum to whole frames with zero accumulated drift.
        bounds = [round(t * 60) / 60 for t in bounds]
        caps = []
        for k, (a, z) in enumerate(zip(bounds[:-1], bounds[1:])):
            inside = [w for w in ws if a <= w[2] < z]
            if not inside:
                inside = [min(ws, key=lambda w: abs(w[2] - (a + z) / 2))]
            caps.append(" ".join(w[1] for w in inside).strip())
        # WORD-TIMESTAMP FOCUS ASSIGNMENT (FOCUS-SYNC GATE): the element and the
        # gate a beat reveals — and therefore the region the highlight frames —
        # are chosen by the words actually spoken inside that beat's window, not
        # by a fixed panel rotation. A quiz countdown keeps its authored slot so
        # the 6 s hold still lands on one beat.
        locked = {i: sp for i, sp in enumerate(pb["beats"]) if sp["reveal"] == "timer"}
        beats = assign_beats(pb, caps, locked)
        for k, (a, z) in enumerate(zip(bounds[:-1], bounds[1:])):
            beats[k]["id"] = f"b{k + 1:02d}"
            beats[k]["t0"] = round(a, 3)
            beats[k]["t1"] = round(z, 3)
            beats[k]["cap"] = caps[k]
        # every element must be revealed at least once and no (el,reveal) pair
        # twice — assign_beats reserves slots for that, verify here
        seen = [(b["el"], b["reveal"]) for b in beats]
        if len(set(seen)) != len(seen):
            raise SystemExit(f"block {bi}: duplicate reveal in word assignment")
        missing = {e["id"] for e in pb["elements"]} - {b["el"] for b in beats}
        if missing:
            raise SystemExit(f"block {bi}: elements never revealed: {sorted(missing)}")
        # FOCUS-SYNC inside the beat: when the spoken words name an EARLIER gate
        # of the same element more strongly, the highlight follows them.
        assign_focus(pb, beats, caps)
        # contiguous boundaries across the whole master
        for b in beats:
            flat.append(b)
        for i in range(len(beats) - 1):
            beats[i]["t1"] = beats[i + 1]["t0"]

        block_id = f"block{bi:02d}"
        ts = [
            f"// GENERATED by tools/emit_scenes_csrf.py — {block_id}, {n} beats, Part {pb['part']}.",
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
        per_block.append((pb, beats))

        for k, b in enumerate(beats):
            num = pos + k + 1
            name = f"{num:03d}-b{bi:02d}-{slug(b['el'])}-{slug(b['reveal'])}.tsx"
            lines = [
                f"// beat {num}/{total} · {block_id} · {b['el']}:{b['reveal']} · {b['t1'] - b['t0']:.2f}s",
                'import { makeBeatScene } from "../components";',
                f'import {{ BLOCK }} from "../stage/blocks/{block_id}";',
                "",
                f'export default makeBeatScene(BLOCK, {k}, {len(plan["blocks"])}, {json.dumps(series)});',
                "",
            ]
            (scenes / name).write_text("\n".join(lines), encoding="utf-8")
            names.append(name)
        pos += n

    imports = "\n".join(f'import s{i + 1:03d} from "./scenes/{n[:-4]}?scene";' for i, n in enumerate(names))
    project = (
        "// GENERATED by tools/emit_scenes_v4.py — do not hand-edit.\n"
        'import { makeProject } from "@motion-canvas/core";\n'
        + imports + "\n\n"
        "export default makeProject({\n"
        f"  scenes: [{', '.join(f's{i + 1:03d}' for i in range(len(names)))}],\n"
        f'  audio: "{args.audio}",\n'
        "});\n"
    )
    (src / "project.ts").write_text(project, encoding="utf-8")

    mp = Path(args.manifest)
    mp.parent.mkdir(parents=True, exist_ok=True)
    mp.write_text(json.dumps({
        "runtime": runtime, "scenes": len(names), "beats": total,
        "blocks": [{
            "block": pb["name"], "part": pb["part"], "zone": pb["zone"], "layout": pb["layout"],
            "elements": [{"id": e["id"], "type": e["type"], "frame": e["frame"]} for e in pb["elements"]],
            "beats": bs,
        } for pb, bs in per_block],
    }, indent=1, ensure_ascii=False), encoding="utf-8")

    # the shipped beats (chosen from word timestamps) become the plan's beats,
    # so plan_audit validates exactly what the master plays
    for pb, (_blk, bts) in zip(plan["blocks"], per_block):
        pb["beats"] = [{k2: b[k2] for k2 in ("el", "reveal", "focus", "focusEl", "kind", "shot", "trans", "cap", "t0", "t1") if k2 in b}
                       for b in bts]

    Path(args.plan).write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")

    durs = [b["t1"] - b["t0"] for b in flat]
    print(f"scenes={len(names)} beats={total} runtime={runtime:.2f}s density={total / runtime:.3f}/s")
    print(f"beat dur min/avg/max = {min(durs):.2f}/{sum(durs) / len(durs):.2f}/{max(durs):.2f}s")


if __name__ == "__main__":
    main()
