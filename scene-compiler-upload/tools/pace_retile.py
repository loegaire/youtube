#!/usr/bin/env python3
"""PACE re-tiler: one scene file per 3-4 s beat, ONE focus object at a time.

references/scene-compiler.md PACE MANDATE (user directive 2026-12-09
"slower the pace down, chunky, one at a time"):

  * beats 3-4 s each (~0.25-0.3 beats/s; the v4 SCALE plan ran 1.7-2.6 s);
  * one focus object at a time — at most 3 elements visible per beat, the
    focused one primary, the others dimmed to 55 % context ink (stage.tsx);
  * sequential reveals: one new reveal per beat, it completes (~0.35 s) and
    HOLDS for the rest of the beat while the narrator explains;
  * SILENT animation-finish holds at the end of a block's densest sequence:
    1.6 s of inserted silence, documented in out/holds.json with position and
    duration. `sum(D) = narration-real.wav + inserted holds`; the two quiz
    blocks keep their narrated 6 s countdown holds (already inside the wav).

Outputs:
  stage-plan-upload.json      re-tiled beats (element data untouched)
  out/holds.json              every hold: block, start, end, dur, kind
  narration-paced.wav         speech + inserted holds (the master timeline)
  captions-paced.srt          cue times shifted past the inserted holds
  out/audio-plan-paced.json   per-block D/t0/t1 on the master timeline

Usage: python3 tools/pace_retile.py [--apply]
"""
from __future__ import annotations

import argparse
import json
import math
import sys
import wave
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from stage_plan import parse_srt  # noqa: E402
from gate_pools import gate_pool  # noqa: E402
from focus_lex import material, score as lexscore, gate_text  # noqa: E402
from focus_audit import word_timeline  # noqa: E402
from pace_assign import assign  # noqa: E402

PLAN = HERE / "stage-plan-upload.json"
MANIFEST = HERE / "out/beat-manifest.json"
AUDIO_PLAN = HERE / "out/audio-plan.json"
HOLDS = HERE / "out/holds.json"
WORDS = HERE / "out/words.json"
CAPTIONS = HERE / "captions.srt"
AUDIO = HERE / "narration-real.wav"
PACED_WAV = HERE / "narration-paced.wav"
PACED_SRT = HERE / "captions-paced.srt"
PACED_PLAN = HERE / "out/audio-plan-paced.json"
QUIZ_HOLDS_BAK = HERE / "out/pace-bak/holds-v4.json"

SR = 24000
FPS = 60
BEAT_TARGET = 3.45
BEAT_MAX = 3.90
BEAT_MIN = 3.00
VISIBLE_MAX = 3
HOLD = 1.6                      # inserted silent finish hold (mandate 0.5-2 s)
# every block's densest sequence ends its live reveals and finishes in silence.
# (The two quiz blocks' 6 s countdowns are already inside narration-real.wav.)
HOLD_BLOCKS = list(range(1, 19))


def solve(D: float, n_els: int):
    """Beats for a block: 3-4 s each AND at least one per staged element.

    A short block with many panels cannot satisfy both with one element per
    beat, so it PAIRS: a beat lands a panel plus that panel's key line as one
    idea (counted as one slot below). Returns (n_beats, paired_slots)."""
    t = D - HOLD
    # n only has to satisfy t/n <= BEAT_MAX; where that lands below the 3 s
    # floor the block simply has more beats (they are still ~3 s+ in practice
    # because every block is longer than 24 s).
    lo = max(2, math.ceil(t / BEAT_MAX - 1e-9))
    hi = max(lo, int(t / BEAT_MIN))
    cand = [k for k in range(lo, hi + 1)]
    n = min(cand, key=lambda k: abs(t / k - BEAT_TARGET)) if cand else lo
    pair = max(0, n_els - n)
    return n, pair


def kind_for(gate: str, typ: str) -> str:
    if gate.startswith("count.") or gate == "timer":
        return "count"
    if gate.startswith("line.") and typ in ("CodePanel", "TerminalPanel", "QuizCard"):
        return "type"
    if gate in ("stamp", "verdict", "answer"):
        return "stamp"
    if gate.startswith("option."):
        return "wipe"
    if gate == "url":
        return "wipe"
    cycle = ["reveal", "wipe", "snap", "sweep", "peel", "slide"]
    return cycle[len(gate) % len(cycle)]


SHOT_CYCLE = ["wide", "push-l", "push-r", "macro", "top", "push-l", "drift",
              "bottom", "wide", "push-r"]


def fmt_srt(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    plan = json.loads(PLAN.read_text())
    manifest = json.loads(MANIFEST.read_text())
    aplan = json.loads(AUDIO_PLAN.read_text())
    elems = json.loads((HERE / "out/focus-elems.json").read_text())
    words = json.loads(WORDS.read_text())["words"]
    caps = parse_srt(CAPTIONS)
    tl = word_timeline(caps, words)
    quiz_holds = {int(k): v for k, v in json.loads(QUIZ_HOLDS_BAK.read_text()).items()}
    assert set(quiz_holds) == {8, 15}, quiz_holds

    # ---- master timeline: narration + one 1.6 s hold inserted after each
    #      HOLD_BLOCKS block. Quiz blocks keep their in-audio 6 s countdowns.
    insert_after = [bi for bi in HOLD_BLOCKS if bi not in quiz_holds]

    def shift(t: float) -> float:
        """Narration time -> master time."""
        return t + HOLD * sum(1 for bi in insert_after
                              if t >= aplan["blocks"][bi - 1]["t1"] - 1e-9)

    new_blocks = []
    holds: dict[str, dict] = {}
    acc = 0.0
    for bi, ab in enumerate(aplan["blocks"], 1):
        t0 = acc
        t1 = t0 + ab["D"]
        new_blocks.append({"block": bi, "D": round(ab["D"], 6),
                           "t0": round(t0, 6), "t1": round(t1, 6)})
        if bi in quiz_holds:
            hs, he = quiz_holds[bi]
            off = t0 - ab["t0"]
            holds[str(bi)] = {"start": round(hs + off, 3), "end": round(he + off, 3),
                              "dur": round(he - hs, 3), "kind": "quiz-countdown",
                              "note": "narrated countdown, already inside narration-real.wav"}
            acc = t1
        elif bi in insert_after:
            holds[str(bi)] = {"start": round(t1, 3), "end": round(t1 + HOLD, 3),
                              "dur": HOLD, "kind": "inserted-finish",
                              "note": "silent animation-finish hold appended after the block"}
            acc = t1 + HOLD
        else:
            acc = t1
    master_total = acc
    narration_total = aplan["total"]
    inserted = HOLD * len(insert_after)

    # ---- beat tiling per block, on the master timeline
    report = []
    total_info_beats = 0
    total_hold_beats = 0
    for bi, (pb, mb, nb) in enumerate(zip(plan["blocks"], manifest["blocks"], new_blocks), 1):
        t0, t1, D = nb["t0"], nb["t1"], nb["D"]
        by_id = {e["id"]: e for e in pb["elements"]}
        regs_of = lambda eid: (elems.get(f"{bi}:{eid}") or {}).get("regions") or {}

        gates: list[tuple[str, str]] = []
        for e in pb["elements"]:
            regs = regs_of(e["id"])
            for g in gate_pool(e):
                if regs and g not in regs:
                    continue
                gates.append((e["id"], g))
        els_with_gate = list(dict.fromkeys(e for e, _ in gates))
        h = holds.get(str(bi))
        # the block's beats tile its SPOKEN span exactly; the silent finish
        # hold is one extra beat appended after t1 (sum(D) = narration + holds)
        tiling_D = D
        n, n_pairs = solve(tiling_D, len(els_with_gate))

        live_end = t1
        spoken = [dict(w, t=shift(w["t"])) for w in tl
                  if t0 - 0.001 <= shift(w["t"]) < live_end]
        # Even windows on the frame grid. Snapping a boundary to the nearest
        # spoken word was tried and REJECTED: word starts are not evenly spaced,
        # so a snap pushed neighbours to 4.0-4.1 s (outside the 3-4 s mandate)
        # while buying nothing — the focus, not the boundary, is what tracks the
        # words. Boundary rounding error is < 1/60 s per beat.
        bounds = [round((t0 + tiling_D * k / n) * FPS) / FPS for k in range(n)] + [live_end]
        bounds[0] = t0

        def window_text(k: int) -> str:
            a, z = bounds[k], bounds[k + 1]
            return " ".join(w["w"] for w in spoken if a <= w["t"] < z)

        keys_by_beat = [material(window_text(k)) for k in range(n)]

        def gate_score(eid: str, g: str, k: int) -> float:
            if not keys_by_beat[k]:
                return 0.0
            return lexscore(keys_by_beat[k], gate_text(by_id[eid], g, regs_of(eid)))[1]

        quiz_first = None
        if pb.get("quiz"):
            quiz_first = next((x for x in gates if x[0] == "quiz" and x[1] == "question"), None)
        reveal_at, pair_at = assign(n, els_with_gate, gates, gate_score,
                                    quiz_first=quiz_first)

        on_stage: list[tuple[str, str]] = []
        blk_beats: list[dict] = []
        for k in range(n):
            own = reveal_at[k]
            on_stage.append(own)
            if k in pair_at:
                on_stage.append(pair_at[k])
            # FOCUS-SYNC: the amber cue goes on the region whose staged text
            # carries the words spoken in this beat — the beat's OWN reveal only
            # breaks ties. (A bonus for "own" made the cue lag a sentence behind
            # whenever a later panel was already the better match.)
            keys = material(window_text(k))
            focus_at, best_s = own, -1.0
            for (eid, g) in on_stage:
                s = lexscore(keys, gate_text(by_id[eid], g, regs_of(eid)))[1] if keys else 0.0
                if (eid, g) == own:
                    s += 0.02
                if s > best_s:
                    focus_at, best_s = (eid, g), s
            vis = [own[0]]
            if k in pair_at:
                vis.append(pair_at[k][0])
            if focus_at[0] not in vis:
                vis.append(focus_at[0])
            for (eid, _g) in reversed(on_stage):
                if len(vis) >= VISIBLE_MAX:
                    break
                if eid not in vis:
                    vis.append(eid)
            beat = {
                "el": own[0], "reveal": own[1], "focus": focus_at[1],
                "kind": kind_for(own[1], by_id[own[0]]["type"]),
                "shot": SHOT_CYCLE[k % len(SHOT_CYCLE)],
                "trans": "sweep" if own[1] == "url" else "glide",
                "visible": vis[:VISIBLE_MAX],
                "t0": round(bounds[k], 4), "t1": round(bounds[k + 1], 4),
                "frames": round((bounds[k + 1] - bounds[k]) * FPS),
            }
            if focus_at[0] != own[0]:
                beat["focusEl"] = focus_at[0]
            if k in pair_at:
                beat["reveal2"] = {"el": pair_at[k][0], "gate": pair_at[k][1]}
            blk_beats.append(beat)
        total_info_beats += len(blk_beats)

        if h and h["kind"] == "inserted-finish":
            last = blk_beats[-1]
            blk_beats.append({
                "el": last["el"], "reveal": last["reveal"], "focus": last["focus"],
                "kind": "reveal", "shot": last["shot"], "trans": "glide",
                "visible": last["visible"], "hold": True, "cap": "",
                "t0": round(t1, 4), "t1": round(t1 + h["dur"], 4),
                "frames": round(h["dur"] * FPS),
            })
            total_hold_beats += 1

        pb["beats"] = blk_beats
        durs = [b["frames"] / FPS for b in blk_beats if not b.get("hold")]
        report.append({"block": bi, "D": round(D, 3), "beats": n,
                       "beat_len": round(D / n, 2),
                       "min": round(min(durs), 2), "max": round(max(durs), 2),
                       "hold": h["dur"] if h else None})

    plan["version"] = 5
    plan["standard"] = (
        "PACE: beats 3-4 s (~0.29/s), ONE focus object at a time (max 3 visible, "
        "the others at 55% context ink), sequential reveals that complete and hold, "
        "documented silent finish holds (out/holds.json). sum(D) = narration + "
        "inserted holds. Focus is word-timestamp driven (tools/pace_retile.py)."
    )

    total_beats = total_info_beats + total_hold_beats
    total_frames = sum(b["frames"] for blk in plan["blocks"] for b in blk["beats"])
    info_durs = [b["frames"] / FPS for blk in plan["blocks"] for b in blk["beats"] if not b.get("hold")]

    print(f"blocks={len(plan['blocks'])} beats={total_beats} "
          f"({total_info_beats} info + {total_hold_beats} silent holds) "
          f"density={total_beats / master_total:.3f}/s")
    print(f"info beat dur min/avg/max = {min(info_durs):.2f}/{sum(info_durs) / len(info_durs):.2f}/{max(info_durs):.2f}s")
    print(f"narration {narration_total:.3f} s + inserted holds {inserted:.3f} s "
          f"= master {master_total:.3f} s | sum(D) {total_frames / FPS:.3f} s "
          f"(delta {total_frames / FPS - master_total:+.3f} s)")
    print(f"holds documented: {len(holds)}")
    for k in sorted(holds, key=int):
        hh = holds[k]
        print(f"  block {k:>2}: {hh['start']:8.3f} -> {hh['end']:8.3f}  {hh['dur']:.2f}s  {hh['kind']}")
    vis = {}
    for blk in plan["blocks"]:
        for b in blk["beats"]:
            vis[len(b["visible"])] = vis.get(len(b["visible"]), 0) + 1
    print(f"visible-set sizes: {dict(sorted(vis.items()))}")
    print("  " + " ".join(f"{r['block']:02d}:{r['beats']}({r['beat_len']:.2f}s)" for r in report))

    if not args.apply:
        print("\n(dry run — pass --apply to write)")
        return

    PLAN.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n")
    HOLDS.write_text(json.dumps(holds, indent=1))
    PACED_PLAN.write_text(json.dumps({"total": round(master_total, 6),
                                      "narration": round(narration_total, 6),
                                      "inserted": inserted,
                                      "blocks": new_blocks}, indent=1))

    # ---- narration-paced.wav: same samples + silent inserts at block tails
    with wave.open(str(AUDIO), "rb") as w:
        framing = (w.getnchannels(), w.getsampwidth(), w.getframerate())
        pcm = w.readframes(w.getnframes())
    assert framing == (1, 2, SR), framing
    cuts = [aplan["blocks"][bi - 1]["t1"] for bi in insert_after]
    out = bytearray()
    prev = 0
    for t in cuts:
        idx = int(round(t * SR)) * 2
        out += pcm[prev:idx]
        out += b"\x00\x00" * int(round(HOLD * SR))
        prev = idx
    out += pcm[prev:]
    with wave.open(str(PACED_WAV), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(bytes(out))
    have = len(out) / 2 / SR
    print(f"narration-paced.wav: {have:.3f}s ({len(out)//2} samples)")

    srt = []
    for i, c in enumerate(caps, 1):
        srt.append(f"{i}\n{fmt_srt(shift(c['start']))} --> {fmt_srt(shift(c['end']))}\n{c['text']}\n")
    PACED_SRT.write_text("\n".join(srt), encoding="utf-8")
    print(f"captions-paced.srt: {len(caps)} cues, last end {fmt_srt(shift(caps[-1]['end']))}")
    print("applied -> stage-plan-upload.json, out/holds.json, narration-paced.wav, captions-paced.srt")


if __name__ == "__main__":
    main()
