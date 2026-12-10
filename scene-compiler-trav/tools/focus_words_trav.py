#!/usr/bin/env python3
"""Build the per-beat word-timed input table for the FOCUS-SYNC audit.

Joins three existing artifacts (no re-transcription):
  path-traversal/narration-timing.json          segment start offsets in the mix
  path-traversal/kaggle-tts/batch-out/transcript.json   whisper WORD timestamps
  stage-plan-trav.json                          blocks: elements (+data) and beats

Emits out/focus-audit-input.json: one record per beat with the words actually
spoken inside [t0, t1] as absolute-time tokens, plus the planned element.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
YT = HERE.parent
TIMING = YT / "path-traversal/narration-timing.json"
TRANSCRIPT = YT / "path-traversal/kaggle-tts/batch-out/transcript.json"
PLAN = HERE / "stage-plan-trav.json"
MANIFEST = HERE / "out/beat-manifest-trav.json"
OUT = HERE / "out/focus-audit-input.json"


def main() -> None:
    timing = json.loads(TIMING.read_text())
    tr = json.loads(TRANSCRIPT.read_text())
    plan = json.loads(PLAN.read_text())
    man = json.loads(MANIFEST.read_text())

    words = []
    for seg in timing["segments"]:
        rec = tr.get(seg["id"]) or {}
        for w in rec.get("words", []):
            words.append({
                "w": w["w"].strip(),
                "t0": round(seg["start"] + w["t0"], 4),
                "t1": round(seg["start"] + w["t1"], 4),
                "p": w.get("p"),
                "seg": seg["id"],
            })
    words.sort(key=lambda x: x["t0"])

    # the manifest carries the real (word-boundary) beat times the render used;
    # the plan carries element data. Both are per-block, same order.
    beats = []
    n = 0
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        els = {e["id"]: e for e in pb["elements"]}
        for b, bm in zip(pb["beats"], mb["beats"]):
            n += 1
            t0, t1 = bm["t0"], bm["t1"]
            inside = [w for w in words if t0 <= (w["t0"] + w["t1"]) / 2 < t1]
            el = els.get(bm["el"], {})
            beats.append({
                "n": n,
                "block": bi,
                "block_name": pb["name"],
                "id": bm["id"],
                "t0": t0,
                "t1": t1,
                "el": bm["el"],
                "el_type": el.get("type"),
                "el_frame": el.get("frame"),
                "el_data": el.get("data"),
                "focus": bm["focus"],
                "reveal": bm["reveal"],
                "kind": bm["kind"],
                "shot": bm["shot"],
                "visible": bm.get("visible"),
                "cap": bm["cap"],
                "spoken": " ".join(w["w"] for w in inside),
                "words": inside,
            })

    OUT.write_text(json.dumps({
        "runtime": man["runtime"],
        "beats": beats,
        "blocks": [
            {"block": bi, "name": pb["name"],
             "elements": [{"id": e["id"], "type": e["type"], "frame": e["frame"], "data": e.get("data")}
                          for e in pb["elements"]]}
            for bi, pb in enumerate(plan["blocks"], 1)
        ],
    }, indent=1, ensure_ascii=False))
    print(f"beats={len(beats)} words={len(words)}")
    print(f"first beat t0={beats[0]['t0']} spoken={beats[0]['spoken']!r}")
    print(f"last  beat t1={beats[-1]['t1']} spoken={beats[-1]['spoken']!r}")


if __name__ == "__main__":
    main()
