#!/usr/bin/env python3
"""OFFLINE focus-audit simulator (no frames, no OCR).

Approximates tools/focus_audit.py's verdict by scoring the STAGED TEXT of a
beat's (element, gate) against the words actually spoken in the beat window
(whisper timestamps). Prints, per beat, the plan's current assignment and the
best-scoring option, so focus assignment can be iterated in seconds instead of
a 40-minute render.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_audit import word_timeline, content_tokens, overlap  # noqa: E402
from gate_pools import gate_pool  # noqa: E402
from stage_plan import parse_srt  # noqa: E402


def flat_strings(v) -> str:
    out = []
    def walk(x):
        if isinstance(x, dict):
            for k, y in x.items():
                if k in ("color", "tone", "x", "y", "w", "h", "at"):
                    continue
                walk(y)
        elif isinstance(x, list):
            for y in x:
                walk(y)
        elif isinstance(x, (str, int, float)):
            out.append(str(x))
    walk(v)
    return " ".join(out)


LIST_KEYS = ("lines", "headers", "rows", "pairs", "events", "cards", "sources", "probes",
             "chips", "stops", "segs", "claims", "scopes", "cookies", "hops", "parts",
             "notes", "stats", "variants", "steps", "nodes", "flaws", "bars", "edges",
             "actors", "passes", "joints", "left", "right", "records", "output", "options")


def gate_text(el: dict, gate: str) -> tuple[str, dict | None]:
    """Approximate the text visible inside gate's region."""
    d = el.get("data") or {}
    if gate in d and isinstance(d[gate], (str, list)):
        return flat_strings(d[gate]) + " " + str(d.get("title", "")), None
    m = re.match(r"^([a-z]+)\.(\d+)$", gate)
    if m:
        prefix, n = m.group(1), int(m.group(2))
        cands = [k for k in d if k == prefix or k == prefix + "s" or k.startswith(prefix)]
        for k in cands:
            v = d[k]
            if isinstance(v, list) and n < len(v):
                return flat_strings(v[n]) + " " + str(d.get("title", "")), None
            if isinstance(v, dict):
                items = list(v.get(k2) for k2 in v)
                if n < len(items):
                    return flat_strings(items[n]) + " " + str(d.get("title", "")), None
    return flat_strings(d), None


def element_text(el: dict) -> str:
    return flat_strings(el.get("data") or {})


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--plan", default="stage-plan-upload.json")
    ap.add_argument("--manifest", default="out/beat-manifest.json")
    ap.add_argument("--words", default="out/words.json")
    ap.add_argument("--captions", default="captions.srt")
    ap.add_argument("--block", type=int, default=0)
    ap.add_argument("--top", type=int, default=3)
    ap.add_argument("--detail", action="store_true")
    args = ap.parse_args()

    plan = json.loads(Path(args.plan).read_text())
    manifest = json.loads(Path(args.manifest).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    caps = parse_srt(Path(args.captions))
    tl = word_timeline(caps, words)

    total_match = total_mis = total_nf = total_empty = 0
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], manifest["blocks"]), 1):
        if args.block and bi != args.block:
            continue
        els = {e["id"]: e for e in pb["elements"]}
        cur_scores = []
        for k, beat in enumerate(mb["beats"]):
            t0, t1 = beat["t0"], beat["t1"]
            spoken = " ".join(w["w"] for w in tl if t0 <= w["t"] < t1)
            keys = content_tokens(spoken)
            if not keys:
                total_empty += 1
                cur_scores.append(None)
                if args.detail:
                    print(f"  b{bi:02d}.{k+1:02d} NO-MATERIAL  | {spoken}")
                continue
            el = els[beat["el"]]
            txt, _ = gate_text(el, beat["focus"])
            hits, score = overlap(keys, txt)
            # audit logic thresholds
            lhits, lscore = overlap(keys, beat["focus"].replace(".", " ") + " " + beat["el"])
            if score >= 0.2:
                verdict = "MATCH"
                total_match += 1
            elif lscore >= 0.5:
                verdict = "MATCH(label)"
                total_match += 1
            else:
                verdict = "MISMATCH"
                total_mis += 1
            cur_scores.append(score)
            if args.detail:
                best = []
                for e2 in pb["elements"]:
                    for g in gate_pool(e2):
                        if g in ("difficulty", "creds", "cta", "banner", "answer", "timer"):
                            continue
                        t2, _ = gate_text(e2, g)
                        h2, s2 = overlap(keys, t2)
                        if s2 > 0:
                            best.append((s2, e2["id"], g, ",".join(h2[:4])))
                best.sort(reverse=True)
                top = " | ".join(f"{s:.2f} {e}:{g} [{hh}]" for s, e, g, hh in best[:args.top])
                print(f"  b{bi:02d}.{k+1:02d} {verdict:12s} cur={beat['el']}:{beat['focus']} s={score:.2f} hits={hits} | {spoken[:80]}")
                if top:
                    print(f"            best: {top}")
        if not args.detail:
            scored = [s for s in cur_scores if s is not None]
            print(f"block {bi:02d} beats={len(cur_scores)} material={len(scored)} "
                  f"mean={sum(scored)/len(scored):.2f}" if scored else f"block {bi:02d} no material")
    print(f"TOTAL MATCH={total_match} MISMATCH={total_mis} NO_MATERIAL={total_empty}")


if __name__ == "__main__":
    main()
