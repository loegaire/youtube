#!/usr/bin/env python3
"""Pad/trim narration-real.wav to exactly the scene plan's summed duration.

The plan's beats are the sync contract: sum(beat durations) must equal the
narration length to the sample. Reads the emitter's beat manifest
(scene-compiler-trav/out/beat-manifest-trav.json) and rewrites
narration-real.wav at int(round(sum * 24000)) samples (24 kHz mono s16).

    python3 scripts/trim_to_plan.py [--manifest <beat-manifest.json>]
"""
from __future__ import annotations

import argparse
import json
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DEFAULT = ROOT.parent / "scene-compiler-trav/out/beat-manifest-trav.json"
SR = 24000


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--manifest", default=str(DEFAULT))
    ap.add_argument("--wav", default=str(ROOT / "narration-real.wav"))
    args = ap.parse_args()
    m = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    total = sum(b["t1"] - b["t0"] for blk in m["blocks"] for b in blk["beats"])
    want = int(round(total * SR))
    wav = Path(args.wav)
    with wave.open(str(wav), "rb") as w:
        if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (SR, 1, 2):
            raise SystemExit(f"unexpected format: {w.getframerate()}Hz "
                             f"{w.getnchannels()}ch {w.getsampwidth() * 8}bit")
        data = w.readframes(w.getnframes())
    have = len(data) // 2
    if have < want:
        data += b"\x00\x00" * (want - have)
    elif have > want:
        data = data[: want * 2]
    with wave.open(str(wav), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SR)
        out.writeframes(data)
    print(f"plan {total:.6f}s -> {want} frames; wav was {have} frames, now {want} "
          f"({want / SR:.6f}s)")


if __name__ == "__main__":
    main()
