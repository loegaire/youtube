#!/usr/bin/env python3
"""Validate the emitted project against the oauth stage plan, from the FRAMES.

Reads out/stage-audit.jsonl (produced by tools/qa_frames.mjs: one entry per
sampled frame, with the live STAGE subtree's text — captions are a sibling node,
so this is exactly the stage area the coverage gate OCRs).

Checks:
  A. material      — every concrete string of a block's plan appears in that
                     block's sampled stage text (VISUAL-line content on screen).
  B. anti-echo     — qa_coverage.py's own formula: share of stage content words
                     found in the caption cue. > 0.60 on > 6 words = NARRATION ECHO.
  C. entities      — qa_coverage.py's entity set per cue vs. stage text in that
                     cue's 3 samples (20/50/80 %).
  D. placeholder   — real stage characters per cue sample (blank-box guard).
  E. density       — beats/s from the scene files' shot() call sites, plus the
                     manifest's beat count/duration.
  F. luma          — mean luminance of every captured frame (near-black guard).

Usage:
  frame_check.py --plan stage-plan-oauth.json --captions captions.srt
                 --manifest out/beat-manifest.json --audit out/stage-audit.jsonl
                 --scenes src/scenes [--json out/frame-check.json]
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import sys
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent))
from stage_plan import concrete_strings, parse_script, parse_srt, qa_entities, words_of  # noqa: E402

STOP = set("the a an and or of to in on for with that this is are was were be as at by it its from".split())
ECHO_STOP = STOP


def norm_space(s: str) -> str:
    return " ".join(s.lower().split())


def stage_chars(text: str) -> int:
    return len(re.sub(r"[^a-z0-9]", "", text.lower()))


def luma(png: str) -> float | None:
    r = subprocess.run(
        ["ffmpeg", "-v", "info", "-i", png, "-vf", "signalstats,metadata=print:key=lavfi.signalstats.YAVG",
         "-f", "null", "-"],
        capture_output=True, text=True,
    )
    m = re.search(r"YAVG=([0-9.]+)", r.stderr + r.stdout)
    return float(m.group(1)) / 255.0 if m else None


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", default="stage-plan-oauth.json")
    ap.add_argument("--captions", default="captions.srt")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--audit", default="out/stage-audit.jsonl")
    ap.add_argument("--scenes", default="src/scenes")
    ap.add_argument("--script", default="/home/thinh/proj/youtube/portswigger-series/scripts/oauth/script.md")
    ap.add_argument("--json", default="out/frame-check.json")
    args = ap.parse_args()

    plan = json.loads(Path(args.plan).read_text(encoding="utf-8"))
    cues = parse_srt(Path(args.captions))
    manifest = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    audit = [json.loads(l) for l in Path(args.audit).read_text(encoding="utf-8").splitlines() if l.strip()]
    runtime = manifest.get("runtime") or cues[-1]["end"]
    script_blocks = parse_script(Path(args.script))[1] if Path(args.script).exists() else []

    # scene windows from the manifest (authoritative D records)
    windows = []
    t = 0.0
    for sc in manifest["scenes"]:
        d = sum(b["d"] for b in sc["beats"])
        windows.append((sc["block"], t, t + d, sc))
        t += d

    def scene_at(time: float):
        for sc in manifest["scenes"]:
            bs = sc["beats"]
            if bs[0]["t0"] - 0.01 <= time <= bs[-1]["t1"] + 0.01:
                return sc
        return min(manifest["scenes"], key=lambda s: abs(s["beats"][0]["t0"] - time))

    beat_jobs = [r for r in audit if r["kind"] == "beat"]
    cue_jobs = [r for r in audit if r["kind"] == "cue"]
    cue_by = {}
    for r in cue_jobs:
        cue_by.setdefault(r["cue"], []).append(r)
    for k in cue_by:
        cue_by[k].sort(key=lambda r: r["t"])

    out = {"runtime": runtime, "blocks": [], "cues": [], "density": {}, "frames": {}}

    # A. material presence per block
    mat_total = mat_hit = 0
    for bi, pb in enumerate(plan["blocks"], 1):
        strings = []
        for el in pb["elements"]:
            for s in concrete_strings(el.get("data")):
                if len(s) >= 3 and s not in strings:
                    strings.append(s)
        sc = manifest["scenes"][bi - 1]
        text = " ".join(r["text"] for r in beat_jobs if r["id"].startswith(f"s{bi:02d}-"))
        text_n = norm_space(text)
        def present(x: str) -> bool:
            x_n = norm_space(x)
            flat = re.sub(r"\s+", "", x_n)
            flat_text = re.sub(r"\s+", "", text_n)
            if flat and flat in flat_text:
                return True
            if x_n in text_n:
                return True
            # rendered cells truncate long strings with an ellipsis; accept a
            # 30-char prefix match as "the material is on stage"
            return len(x_n) > 34 and x_n[:30] in text_n

        hit = [s for s in strings if present(s)]
        miss = [s for s in strings if s not in hit]
        mat_total += len(strings)
        mat_hit += len(hit)
        out["blocks"].append({
            "block": bi, "name": pb["name"], "zone": pb["zone"],
            "elements": [e["type"] for e in pb["elements"]],
            "strings": len(strings), "present": len(hit),
            "missing": miss[:8], "missing_n": len(miss),
            "beats": len(sc["beats"]),
            "elements_focused": sorted({b["el"] for b in sc["beats"]}),
            "transitions": sorted({b["trans"] for b in sc["beats"]}),
        })

    # B/C/D per cue
    echo_flags = 0
    ent_missing_total = 0
    for idx, c in enumerate(cues):
        rows = cue_by.get(idx, [])
        stext = " ".join(r["text"] for r in rows)
        stext_n = norm_space(stext)
        ents = sorted(qa_entities(c["text"]))
        missing = [e for e in ents if e not in stext_n]
        stage_words = words_of(stext)
        cue_words = set(words_of(c["text"]))
        echo = (sum(1 for w in stage_words if w in cue_words) / len(stage_words)) if stage_words else 0.0
        chars = stage_chars(stext)
        problems = []
        if echo > 0.6 and len(stage_words) > 6:
            problems.append(f"NARRATION ECHO {echo:.0%}")
            echo_flags += 1
        if len(c["text"].split()) > 8 and chars < 12:
            problems.append(f"placeholder ({chars} chars)")
        block = scene_at((c["start"] + c["end"]) / 2)
        bi = next((i for i, sc in enumerate(manifest["scenes"]) if sc is block), None)
        visual = (script_blocks[bi]["visual"].lower() if bi is not None and bi < len(script_blocks) else "")
        artifacts = []
        genuine = []
        initials = {w.lower() for w in re.findall(r"(?:^|[.!?]\s+)([A-Z][a-z]+)", c["text"])}
        for e in missing:
            # a sentence-initial capitalised common word the VISUAL line never
            # names is a narration artifact, not stageable material
            if e in initials and e not in visual:
                artifacts.append(e)
            else:
                genuine.append(e)
        if (genuine or artifacts) and len(ents) and len(c["text"].split()) >= 4:
            if genuine:
                problems.append("entities missing: " + ", ".join(genuine))
                ent_missing_total += 1
        out["cues"].append({
            "cue": idx, "t0": round(c["start"], 2), "t1": round(c["end"], 2),
            "words": len(c["text"].split()), "entities": ents, "missing": missing,
            "echo": round(echo, 3), "stage_words": len(stage_words), "chars": chars,
            "problems": problems, "text": c["text"][:80],
            "missing_artifact": artifacts, "missing_genuine": genuine,
        })

    # E. density — count the gate's own pattern in the scene files
    scenes = list(Path(args.scenes).glob("*.tsx"))
    shots = 0
    for fn in scenes:
        shots += len(re.findall(r"await shot\(|shot\(ctx|ctx\)\s*=>\s*\{", fn.read_text(encoding="utf-8")))
    beats = sum(len(sc["beats"]) for sc in manifest["scenes"])
    out["density"] = {
        "scene_files": len(scenes), "shot_sites": shots, "beats": beats,
        "runtime": round(runtime, 3), "per_sec": round(shots / runtime, 3),
        "gate_floor": 0.15, "gate_guide": "0.3-0.5",
    }

    # F. luma of captured frames
    lumas = []
    for r in cue_jobs:
        if r.get("png"):
            v = luma(r["png"])
            if v is not None:
                lumas.append((r["png"], v))
    out["frames"] = {
        "captured": len(lumas),
        "luma_min": round(min((v for _, v in lumas), default=0), 3),
        "luma_max": round(max((v for _, v in lumas), default=0), 3),
        "luma_mean": round(sum(v for _, v in lumas) / max(1, len(lumas)), 3),
        "near_black": [p for p, v in lumas if v < 8 / 255.0],
    }

    Path(args.json).write_text(json.dumps(out, indent=1), encoding="utf-8")

    print(f"frames: {len(audit)} samples ({len(cue_jobs)} cue, {len(beat_jobs)} beat), "
          f"{out['frames']['captured']} PNGs")
    print(f"material: {mat_hit}/{mat_total} plan strings ({100 * mat_hit / max(1, mat_total):.1f}%) present on stage")
    for b in out["blocks"]:
        flag = "" if b["present"] >= b["strings"] * 0.9 else "  <-- CHECK"
        print(f"  block {b['block']:>2} {b['zone']:<11} el={len(b['elements'])} beats={b['beats']:>2} "
              f"strings {b['present']}/{b['strings']}{flag}")
        if b["missing"]:
            print("       missing:", "; ".join(x[:34] for x in b["missing"][:4]))
    art = sum(len(c.get("missing_artifact", [])) for c in out["cues"])
    gen = sum(len(c.get("missing_genuine", [])) for c in out["cues"])
    out["entity_summary"] = {"artifact_words": art, "genuine_missing": gen,
                             "cues_with_genuine_gap": ent_missing_total}
    print(f"cue checks: {len(out['cues'])} cues, echo flags={echo_flags}, "
          f"cues with genuine entity gaps={ent_missing_total} "
          f"(sentence-initial artifact words={art}, genuine missing={gen})")
    worst = sorted(out["cues"], key=lambda c: -c["echo"])[:5]
    for c in worst:
        print(f"  echo {c['echo']:.2f} [{c['t0']}-{c['t1']}] {c['text'][:56]}")
    miss = [(c["cue"], c["missing_genuine"], c["missing_artifact"]) for c in out["cues"] if c["missing"]]
    if miss:
        print("  entity gaps (genuine | sentence-initial artifacts):")
        for cue, mg, ma in miss[:14]:
            print(f"    cue {cue:>2}: {', '.join(mg) or '-'} | {', '.join(ma) or '-'}")
    print(f"density: {out['density']['shot_sites']} shot sites / {runtime:.2f}s = "
          f"{out['density']['per_sec']}/s (floor 0.15, guide 0.3-0.5)")
    print(f"luma: min {out['frames']['luma_min']} mean {out['frames']['luma_mean']} "
          f"near-black {len(out['frames']['near_black'])}")
    print("report:", args.json)


if __name__ == "__main__":
    main()
