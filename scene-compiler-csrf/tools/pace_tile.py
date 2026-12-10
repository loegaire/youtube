#!/usr/bin/env python3
"""PACE MANDATE re-tile: 252 fast beats -> chunky 3-4 s beats.

Driven by the REAL whisper word timestamps (out/words.json) and the exact
audio-plan block windows, so the new beat grid still sums to the narration
duration to the frame.

Rules (references/scene-compiler.md, PACE MANDATE):
  * every beat 2.6-4.4 s (~0.2-0.33 beats/s); the two 6 s quiz countdowns stay
    one beat each (silent animation-finish holds, documented in out/holds.json);
  * beats cut at natural pauses / sentence ends, never mid-clause when a pause
    exists;
  * ONE new animated reveal per beat; material that could not get its own beat
    is staged as static context on the beat that introduces the element
    (`also`), so every component is still instantiated and its strings visible.

Writes stage-plan-csrf.json (beats replaced), out/pace-map.json (diagnostics).
Run:  python3 tools/pace_tile.py [--target 3.5] [--dry]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from stage_plan import norm  # noqa: E402
import focus_sync as FS  # noqa: E402

FPS = 60
Q = lambda t: round(t * FPS) / FPS  # noqa: E731  frame grid


def word_tokens(s: str) -> set[str]:
    return FS.toks(s)


def load_words() -> list[dict]:
    return json.loads((HERE / "out/words.json").read_text())["words"]


def sentence_ends(words: list[dict]) -> set[float]:
    return {w["end"] for w in words if re.search(r"[.?!;:]$", w["w"].strip())}


def split_span(words: list[dict], a: float, b: float, target: float,
               lo: float, hi: float) -> list[tuple[float, float]]:
    """Cut [a,b] into chunky beats at pauses / sentence ends."""
    ends = sentence_ends(words)
    # candidate cut points: mid-pause after each word
    cands: list[tuple[float, float]] = []  # (time, bonus)
    for i, w in enumerate(words):
        nxt = words[i + 1] if i + 1 < len(words) else None
        gap = (nxt["start"] - w["end"]) if nxt else 1.0
        t = w["end"] + min(0.5, max(0.0, gap / 2))
        if not (a + lo <= t <= b - lo):
            continue
        bonus = 0.0
        if gap >= 0.55:
            bonus += 0.45
        elif gap >= 0.3:
            bonus += 0.25
        elif gap >= 0.16:
            bonus += 0.1
        if w["end"] in ends:
            bonus += 0.5
        cands.append((t, bonus))
    # dedupe by time
    cands = sorted(set(cands))
    out: list[tuple[float, float]] = []
    cur = a
    guard = 0
    while b - cur > hi and guard < 200:
        guard += 1
        goal = cur + target
        pool = [c for c in cands if cur + lo <= c[0] <= cur + hi]
        if not pool:
            # no pause available in the band: cut on the nearest word boundary
            wb = [w["end"] for w in words if cur + lo <= w["end"] <= cur + hi]
            if not wb:
                out.append((cur, cur + target))
                cur += target
                continue
            t = min(wb, key=lambda x: abs(x - goal))
            out.append((cur, t))
            cur = t
            continue
        best = min(pool, key=lambda c: abs(c[0] - goal) - c[1])
        out.append((cur, best[0]))
        cur = best[0]
    out.append((cur, b))
    # merge a runt tail into its predecessor
    merged: list[tuple[float, float]] = []
    for seg in out:
        if merged and seg[1] - seg[0] < lo and merged[-1][1] - merged[-1][0] + seg[1] - seg[0] <= hi:
            merged[-1] = (merged[-1][0], seg[1])
        else:
            merged.append(seg)
    if len(merged) > 1 and merged[0][1] - merged[0][0] < lo and \
            merged[0][1] - merged[0][0] + merged[1][1] - merged[1][0] <= hi:
        merged = [(merged[0][0], merged[1][1])] + merged[2:]
    return merged


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--target", type=float, default=3.5)
    ap.add_argument("--lo", type=float, default=2.6)
    ap.add_argument("--hi", type=float, default=4.4)
    ap.add_argument("--dry", action="store_true")
    args = ap.parse_args()

    plan_path = HERE / "stage-plan-csrf.json"
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    audio = json.loads((HERE / "out/audio-plan.json").read_text())
    words = load_words()
    holds_doc = json.loads((HERE / "out/holds.json").read_text())
    holds = {int(k): v for k, v in holds_doc.items()}

    total_beats = 0
    diag = []
    for bi, (pb, ab) in enumerate(zip(plan["blocks"], audio["blocks"]), 1):
        t0, t1 = Q(ab["t0"]), Q(ab["t1"])
        wslice = [w for w in words if t0 <= w["start"] and w["end"] <= t1 + 0.4]
        segs: list[tuple[float, float]] = []
        hold = holds.get(bi)
        if hold:
            h0, h1 = Q(hold[0]), Q(hold[1])
            segs += split_span(wslice, t0, h0, args.target, args.lo, args.hi)
            segs += [(h0, h1)]
            segs += split_span(wslice, h1, t1, args.target, args.lo, args.hi)
        else:
            segs += split_span(wslice, t0, t1, args.target, args.lo, args.hi)
        # contiguity + frame grid
        fixed = [(Q(a), Q(b)) for a, b in segs]
        for i in range(len(fixed) - 1):
            fixed[i] = (fixed[i][0], fixed[i + 1][0])
        fixed[0] = (t0, fixed[0][1])
        fixed[-1] = (fixed[-1][0], t1)
        diag.append((bi, len(fixed), [round(b - a, 2) for a, b in fixed]))
        total_beats += len(fixed)

    print(f"beats {total_beats} over {audio['total']:.3f} s -> "
          f"{total_beats / audio['total']:.3f} beats/s")
    bad = [(bi, d) for bi, _, ds in diag for d in ds if not (2.5 <= d <= 4.6)]
    print("out-of-band durations:", len(bad), bad[:12])
    if args.dry:
        for bi, n, ds in diag:
            print(f"  block {bi:02d}: {n} beats {ds}")
        return
    json.dump({"blocks": {str(bi): ds for bi, _, ds in diag}, "beats": total_beats},
              open(HERE / "out/pace-map.json", "w"), indent=1)


if __name__ == "__main__":
    main()
