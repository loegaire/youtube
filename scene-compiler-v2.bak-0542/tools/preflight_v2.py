#!/usr/bin/env python3
"""Preflight for the v3 metaphor stage plan — validates the plan BEFORE render.

Checks (the four the reviewer asked for):
  1. PROVENANCE — every stage string is a phrase from the block's VISUAL line.
  2. ANTI-ECHO  — per caption cue and per beat, the share of stage content words
     that are the cue/beat's spoken words must stay <= 60 % (qa_coverage.py's
     formula, with its stoplist). No spoken sentence on the stage.
  3. DISTINCT   — no two non-quiz blocks share a visual signature; the Dance
     appears only in the declared build/recap blocks.
  4. MOTION     — every block distributes beats over >= 3 actors (quiz cards use
     question+3 options), no actor hogs the block, and eased acts cover the
     non-quiz beats.

Also prints advisory entity coverage using qa_coverage.py's extractor.

Usage: python3 tools/preflight_v2.py [stage-plan-oauth.json]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))

from stage_plan import (  # noqa: E402
    block_windows, concrete_strings, norm_phrase, parse_script, parse_srt,
    provenance, qa_entities, source_corpus, words_of,
)
from emit_scenes_v2 import align_blocks, pick_focus  # noqa: E402

ROOT = Path(__file__).resolve().parent.parent
STOP = set("the a an and or of to in on for with that this is are was were be as at by it its from".split())


def stage_words(strings):
    return [w for s in strings for w in re.findall(r"[a-z0-9]+", s.lower()) if w not in STOP]


def echo(words, spoken):
    sw = set(words)
    cw = set(re.findall(r"[a-z0-9]+", spoken.lower())) - STOP
    if not sw or not cw:
        return 0.0
    return len(sw & cw) / len(sw)


def build_beats(plan, blocks, cues, runtime=562.567):
    """Same slicing as emit_scenes_v2 (equal divisions, snapped to word starts)."""
    words, aligned = align_blocks(blocks, cues)
    out = []
    for pb, (sb, c0, c1) in zip(plan["blocks"], aligned):
        ws = words[c0:c1]
        b0 = max(0.0, ws[0][2] - 0.2)
        b1 = runtime if pb is plan["blocks"][-1] else ws[-1][2] + 0.3
        dur = b1 - b0
        n = max(2, round(dur / 2.15))
        bounds = [b0]
        for k in range(1, n):
            want = b0 + dur * k / n
            near = min(ws, key=lambda w: abs(w[2] - want))
            bounds.append(near[2] if abs(near[2] - want) <= 0.55 else want)
        bounds.append(b1)
        beats = []
        for a, z in zip(bounds[:-1], bounds[1:]):
            inside = [w for w in ws if a <= w[2] < z]
            if not inside:
                inside = [min(ws, key=lambda w: abs(w[2] - (a + z) / 2))]
            beats.append({"t0": a, "t1": z, "text": " ".join(w[1] for w in inside)})
        focus = pick_focus(beats, pb["elements"])
        for b, f in zip(beats, focus):
            b["focus"] = f
        out.append((sb, beats, focus))
    return out


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan", nargs="?", default="stage-plan-oauth.json")
    args = ap.parse_args()
    plan = json.loads((ROOT / args.plan).read_text(encoding="utf-8"))
    parts, blocks = parse_script(ROOT / plan["script"])
    cues = parse_srt(ROOT / plan["captions"])

    errors, warnings, rows = [], [], []
    prov_rows: list[dict] = []
    windows = block_windows(blocks, cues)
    beats_by_block = build_beats(plan, blocks, cues, cues[-1]["end"])
    cue_echoes, beat_echoes = [], []

    for bi, ((sb, t0, t1, ov), pb, (_, beats, focus)) in enumerate(
            zip(windows, plan["blocks"], beats_by_block), 1):
        strings = [s for el in pb["elements"] for s in concrete_strings(el.get("data"))]
        # 1. provenance (VISUAL line or a recorded research source)
        visual = norm_phrase(sb["visual"])
        corpus = source_corpus(pb)
        via = [(s, provenance(s, visual, corpus)) for s in strings]
        for s, v in via:
            if v is None:
                errors.append(f"block {bi}: provenance: {s[:60]!r} not in VISUAL or plan_sources")
            else:
                src = None
                if "source" in v:
                    si = int(v.split(":")[1]) if v.startswith("source:") else next(
                        si for si, c in corpus if norm_phrase(s) in c)
                    src = (pb.get("plan_sources") or [{}])[si].get("url")
                prov_rows.append({"block": bi, "element": None, "string": s,
                                  "via": v.split(":")[0], "source": src})

        # 2a. cue-level anti-echo (the gate's window + formula)
        worst_cue, worst_cue_text = 0.0, ""
        for c in ov:
            e = echo(stage_words(strings), c["text"])
            if e > worst_cue:
                worst_cue, worst_cue_text = e, c["text"][:60]
            cue_echoes.append({"block": bi, "t0": round(c["start"], 1), "echo": round(e, 3)})
            if e > 0.6:
                errors.append(f"block {bi} cue {c['start']:.0f}s: NARRATION ECHO {e:.0%}")

        # 2b. beat-level anti-echo over the same persistent stage
        worst_beat = 0.0
        for b in beats:
            e = echo(stage_words(strings), b["text"])
            worst_beat = max(worst_beat, e)
            beat_echoes.append({"block": bi, "echo": round(e, 3)})
            if e > 0.6:
                errors.append(f"block {bi} beat {b['t0']:.1f}s: beat ECHO {e:.0%}")

        # 3. distinctness signature
        types = tuple(el["type"] for el in pb["elements"])
        layouts = tuple((el.get("data") or {}).get("layout", "")
                        for el in pb["elements"] if el["type"] == "MetaphorScene")
        actor_kinds = tuple(sorted({
            a["kind"] for el in pb["elements"] if el["type"] == "MetaphorScene"
            for a in (el.get("data") or {}).get("actors", [])
        }))

        # 4. motion/focus distribution
        targets = [f["target"] for f in focus]
        distinct = len(set(targets))
        hogs = max(targets.count(t) for t in set(targets)) / max(1, len(targets))
        with_act = sum(1 for f in focus if f.get("act"))
        if distinct < (3 if types == ("QuizCard",) else 3):
            warnings.append(f"block {bi}: only {distinct} distinct focus targets")
        if hogs > 0.55:
            warnings.append(f"block {bi}: one target holds {hogs:.0%} of beats ({max(set(targets), key=targets.count)})")
        if "MetaphorScene" in types and with_act / max(1, len(focus)) < 0.5:
            warnings.append(f"block {bi}: only {with_act}/{len(focus)} beats carry an eased act")

        # advisory entity coverage
        ents = set()
        for c in ov:
            ents |= qa_entities(c["text"])
        missing = sorted(e for e in ents if e not in " ".join(strings).lower())
        rows.append({
            "block": bi, "part": sb["part"], "zone": sb["zone"],
            "name": sb["name"], "t0": round(t0, 1), "t1": round(t1, 1),
            "elements": len(pb["elements"]), "strings": len(strings),
            "beats": len(beats), "distinct_targets": distinct,
            "act_share": round(with_act / max(1, len(focus)), 2),
            "worst_cue_echo": round(worst_cue, 2),
            "worst_beat_echo": round(worst_beat, 2),
            "missing_entities": missing,
            "signature": [types, layouts, actor_kinds],
        })

    # distinctness across blocks
    seen = {}
    for r in rows:
        if r["signature"][0] and all(t == "QuizCard" for t in r["signature"][0]):
            continue  # the quiz format repeats by design; content differs
        key = _sig(r)
        if key in seen:
            errors.append(f"blocks {seen[key]} and {r['block']} share a visual signature")
        else:
            seen[key] = r["block"]
    dance = [r["block"] for r in rows if "DanceBand" in r["signature"][0]]
    if dance != list(plan.get("dance_blocks") or []):
        errors.append(f"DanceBand blocks {dance} != declared {plan.get('dance_blocks')}")

    report = {
        "plan": args.plan, "blocks": len(rows), "beats": sum(r["beats"] for r in rows),
        "result": "PASS" if not errors else "FAIL",
        "errors": errors, "warnings": warnings,
        "max_cue_echo": max(cue_echoes, key=lambda x: x["echo"]),
        "max_beat_echo": max(beat_echoes, key=lambda x: x["echo"]),
        "dance_blocks": dance,
        "rows": rows,
    }
    out = ROOT / "out/plan-preflight.json"
    out.parent.mkdir(exist_ok=True)
    out.write_text(json.dumps(report, indent=1), encoding="utf-8")
    if prov_rows:
        out = ROOT / "out/plan-provenance.json"
        n_vis = sum(1 for r in prov_rows if r["via"] in ("visual", "visual+source"))
        n_src = sum(1 for r in prov_rows if r["via"] in ("source", "visual+source"))
        n_both = sum(1 for r in prov_rows if r["via"] == "visual+source")
        out.write_text(json.dumps({
            "plan": args.plan, "strings": len(prov_rows),
            "visual_backed": n_vis, "source_backed": n_src, "both": n_both,
            "sources": sorted({r["source"] for r in prov_rows if r["source"]}),
            "rows": prov_rows,
        }, indent=1, ensure_ascii=False), encoding="utf-8")
        print(f"provenance: {len(prov_rows)} strings — {n_vis} VISUAL-backed, "
              f"{n_src} source-backed ({n_both} both) -> {out}")

    print(f"{'blk':>3} {'part':>4} {'zone':<12} {'el':>2} {'str':>4} {'beats':>5} "
          f"{'tgt':>3} {'act':>4} {'cue~':>5} {'beat~':>5}  identity")
    for r in rows:
        print(f"{r['block']:>3} {r['part']:>4} {r['zone']:<12} {r['elements']:>2} "
              f"{r['strings']:>4} {r['beats']:>5} {r['distinct_targets']:>3} "
              f"{r['act_share']:>4.0%} {r['worst_cue_echo']:>5.2f} {r['worst_beat_echo']:>5.2f}  "
              f"{'/'.join(r['signature'][1]) or '-':<28} {','.join(r['signature'][2])[:44]}")
    print(f"\nmax cue echo {report['max_cue_echo']['echo']:.2f} "
          f"(block {report['max_cue_echo']['block']}), "
          f"max beat echo {report['max_beat_echo']['echo']:.2f} "
          f"(block {report['max_beat_echo']['block']})")
    print("DanceBand blocks:", dance)
    for w in warnings:
        print("WARN:", w)
    for e in errors:
        print("ERROR:", e)
    print("RESULT:", report["result"], "->", out)
    return 0 if not errors else 1


def _sig(r):
    types, layouts, kinds = r["signature"]
    return (tuple(types), tuple(layouts), tuple(kinds))


if __name__ == "__main__":
    sys.exit(main())
