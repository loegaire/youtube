#!/usr/bin/env python3
"""Scene emitter v4 (SCALE): one scene file per BEAT.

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
    ap.add_argument("--preroll", default="title:5,premise:4",
                    help="comma list kind:seconds prepended before the narration "
                         "(A1/A2: 5 s title card + 4 s premise sentence)")
    ap.add_argument("--title", default="OAUTH EXPLAINED")
    ap.add_argument("--title-sub", default="How one app reads your data on another site")
    ap.add_argument("--premise", default="OAuth is how you let one app read your data on another site - without giving it your password.")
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
    series = plan.get("series", "OAUTH EXPLAINED")
    flat = []
    names = []
    per_block = []

    # A1/A2 PRE-ROLL: 5 s title card then the 4 s full-frame premise sentence,
    # before the narration starts (the audio is padded by exactly this much and
    # the captions shifted, see tools/make_preroll_audio.py). Nothing else on
    # screen; no caption plate.
    pre_blocks = []
    specs = []
    for item in (args.preroll or "").split(","):
        item = item.strip()
        if not item:
            continue
        kind, secs = item.split(":")
        specs.append((kind, float(secs)))
    pre_total = sum(s for _, s in specs)
    for pi, (kind, secs) in enumerate(specs):
        if kind == "title":
            gates = [("kicker", 1.0), ("title", 2.2), ("rule", 0.8), ("sub", 1.0)]
            el = {"id": "title", "type": "TitleCard",
                  "frame": {"x": 0, "y": -30, "w": 1740, "h": 560},
                  "data": {"title": args.title, "sub": args.title_sub}}
            chapter = ""
        elif kind == "premise":
            gates = [("tag", 0.7), ("text", secs - 0.7)]
            el = {"id": "premise", "type": "PremiseCard",
                  "frame": {"x": 0, "y": -20, "w": 1740, "h": 640},
                  "data": {"text": args.premise}}
            chapter = "1 · THE PREMISE"
        else:
            continue
        # scale each gate's hold to the card's real length
        gsum = sum(g[1] for g in gates)
        bt, t = [], 0.0
        for gi, (g, wt) in enumerate(gates):
            d = secs * wt / gsum
            bt.append({"id": f"p{gi + 1:02d}", "t0": round(t, 3), "t1": round(t + d, 3),
                       "cap": "", "el": el["id"], "reveal": g, "focus": g,
                       "kind": "reveal", "shot": "wide", "trans": "glide"})
            t += d
        bt[-1]["t1"] = round(secs, 3)
        pre_blocks.append({"part": 0, "zone": "FULL", "name": f"pre-roll · {kind}",
                           "chapter": chapter, "layout": "roll", "elements": [el], "beats": bt})
    pre_count = 0
    for pbi, pb in enumerate(pre_blocks):
        block_id = f"block0{chr(97 + pbi)}" if pbi else "block00"
        body = [
            f"// GENERATED pre-roll — {block_id}.",
            'import type { BlockSpec } from "../../components";',
            "",
            "export const BLOCK: BlockSpec = {",
            f"  idx: 0, part: 0, zone: \"FULL\", name: {json.dumps(pb['name'])}, chapter: {json.dumps(pb['chapter'])}, context: \"\", layout: \"roll\",",
            f"  elements: {json.dumps(pb['elements'], ensure_ascii=False, indent=2)},",
            f"  beats: {json.dumps(pb['beats'], ensure_ascii=False, indent=2)},",
            "};",
            "",
        ]
        (bdir / f"{block_id}.ts").write_text("\n".join(body), encoding="utf-8")
        for k, b in enumerate(pb["beats"]):
            num = pre_count + k + 1
            name = f"{num:03d}-{block_id}-{b['reveal']}.tsx"
            lines = [
                f"// beat {num} pre-roll · {block_id} · {b['el']}:{b['reveal']} · {b['t1'] - b['t0']:.2f}s",
                'import { makeBeatScene } from "../components";',
                f'import {{ BLOCK }} from "../stage/blocks/{block_id}";',
                "",
                f'export default makeBeatScene(BLOCK, {k}, {len(plan["blocks"])}, {json.dumps(series)});',
                "",
            ]
            (scenes / name).write_text("\n".join(lines), encoding="utf-8")
            names.append(name)
        pre_count += len(pb["beats"])
    pos = pre_count

    # block windows, forced contiguous across the master so the scene chain
    # covers the narration exactly once
    windows = []
    for (words, c0, c1) in aligned:
        ws = words[c0:c1]
        windows.append([max(0.0, ws[0][2] - 0.2), ws[-1][2] + 0.3])
    # the pre-roll owns [0, pre_total); block 1 starts at its first cue
    windows[0][0] = pre_total
    windows[-1][1] = runtime
    for i in range(len(windows) - 1):
        boundary = (windows[i][1] + windows[i + 1][0]) / 2
        windows[i][1] = boundary
        windows[i + 1][0] = boundary

    # A10: the rail shows the captions.srt CUE, at 42 px two lines hold ~132
    # characters. Longer cues are paginated at clause boundaries (never
    # truncated with an ellipsis): each beat shows the clause it covers.
    def split_cue(text: str, limit: int = 132) -> list[tuple[str, float]]:
        text = text.strip()
        if len(text) <= limit:
            return [(text, 1.0)]
        def hard(p: str) -> list[str]:
            # a clause with no punctuation still has to fit two 66-char lines
            out = []
            while len(p) > limit:
                cut = p.rfind(" ", 0, limit)
                if cut < limit * 0.5:
                    cut = limit
                out.append(p[:cut].strip())
                p = p[cut:].lstrip()
            if p:
                out.append(p)
            return out

        parts = [q for p in re.split(r"(?<=[.;:,])\s+", text) for q in hard(p)]
        out, cur = [], ""
        for p in parts:
            if cur and len(cur) + 1 + len(p) > limit:
                out.append(cur)
                cur = p
            else:
                cur = f"{cur} {p}".strip()
        if cur:
            out.append(cur)
        tot = sum(len(x) for x in out) or 1
        return [(x, len(x) / tot) for x in out]

    cue_pages = []
    for c in cues:
        pages = split_cue(c["text"])
        span = max(0.05, c["end"] - c["start"])
        t = c["start"]
        for txt, frac in pages:
            cue_pages.append({"start": t, "end": t + span * frac, "text": txt})
            t += span * frac

    def cue_at(a: float, z: float) -> str:
        """The caption CUE page that owns this beat (full clause, never the
        beat's spoken fragment and never a truncated sentence)."""
        best, bo = None, 0.0
        for c in cue_pages:
            ov = min(z, c["end"]) - max(a, c["start"])
            if ov > bo:
                best, bo = c, ov
        return best["text"].strip() if best else ""

    for bi, (pb, (words, c0, c1)) in enumerate(zip(plan["blocks"], aligned), 1):
        ws = words[c0:c1]
        t0, t1 = windows[bi - 1]
        n = len(pb["beats"])
        weights = [float(bt.get("dur", 1.0)) for bt in pb["beats"]]
        tot = sum(weights) or float(n)
        bounds = [t0]
        acc = 0.0
        for k in range(1, n):
            acc += weights[k - 1]
            want = t0 + (t1 - t0) * acc / tot
            near = min(ws, key=lambda w: abs(w[2] - want))
            bounds.append(near[2] if abs(near[2] - want) <= 0.7 else want)
        bounds.append(t1)
        # quantize every beat boundary to the player's 60 fps grid: each scene
        # tops off at a whole-frame target, so quantized boundaries make the
        # 261-scene chain sum to whole frames with zero accumulated drift.
        bounds = [round(t * 60) / 60 for t in bounds]
        beats = []
        for k, (a, z) in enumerate(zip(bounds[:-1], bounds[1:])):
            cap = cue_at(a, z)
            spec = pb["beats"][k]
            beats.append({
                "id": f"b{k + 1:02d}",
                "t0": round(a, 3), "t1": round(z, 3), "cap": cap,
                "el": spec["el"], "reveal": spec["reveal"], "focus": spec["focus"],
                "kind": spec["kind"], "shot": spec["shot"], "trans": spec["trans"],
                **({"visible": spec["visible"]} if spec.get("visible") else {}),
            })
        # contiguous boundaries across the whole master
        for b in beats:
            flat.append(b)
        for i in range(len(beats) - 1):
            beats[i]["t1"] = beats[i + 1]["t0"]

        block_id = f"block{bi:02d}"
        ts = [
            f"// GENERATED by tools/emit_scenes_v4.py — {block_id}, {n} beats, Part {pb['part']}.",
            'import type { BlockSpec } from "../../components";',
            "",
            f"export const BLOCK: BlockSpec = {{",
            f"  idx: {bi}, part: {pb['part']}, zone: {json.dumps(pb['zone'])}, name: {json.dumps(pb['name'])}, chapter: {json.dumps(pb['chapter'])}, context: {json.dumps(pb.get('context', ''))}, layout: {json.dumps(pb['layout'])},",
            f"  elements: {json.dumps(pb['elements'], ensure_ascii=False, indent=2)},",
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
            "block": qb["name"], "part": qb["part"], "zone": qb["zone"], "layout": qb["layout"],
            "elements": [{"id": e["id"], "type": e["type"], "frame": e["frame"]} for e in qb["elements"]],
            "beats": qb["beats"],
        } for qb in pre_blocks] + [{
            "block": pb["name"], "part": pb["part"], "zone": pb["zone"], "layout": pb["layout"],
            "elements": [{"id": e["id"], "type": e["type"], "frame": e["frame"]} for e in pb["elements"]],
            "beats": bs,
        } for pb, bs in per_block],
    }, indent=1, ensure_ascii=False), encoding="utf-8")

    durs = [b["t1"] - b["t0"] for b in flat]
    print(f"scenes={len(names)} beats={total} runtime={runtime:.2f}s density={total / runtime:.3f}/s")
    print(f"beat dur min/avg/max = {min(durs):.2f}/{sum(durs) / len(durs):.2f}/{max(durs):.2f}s")


if __name__ == "__main__":
    main()
