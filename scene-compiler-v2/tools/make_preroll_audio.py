#!/usr/bin/env python3
"""Build the pre-roll audio + shifted captions for the PACE/A1 rebuild.

A1/A2 need a 5 s title card and a 4 s full-frame premise sentence BEFORE the
narration starts. The narration track itself is never re-timed or slowed
(PACE MANDATE), so the 9 s pre-roll is prepended as silence and every caption
cue is shifted by the same amount. `narration-master.wav` is what the renderer
muxes; `captions-master.srt` is what qa_coverage.py reads.

Usage: python3 tools/make_preroll_audio.py [--seconds 9]
"""
from __future__ import annotations

import argparse
import re
import subprocess
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent


def shift_srt(src: Path, dst: Path, offset: float) -> int:
    def ts(t: float) -> str:
        ms = int(round(t * 1000))
        h, ms = divmod(ms, 3600000)
        m, ms = divmod(ms, 60000)
        s, ms = divmod(ms, 1000)
        return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"

    text = src.read_text(encoding="utf-8", errors="replace")
    pat = re.compile(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)")
    n = 0

    def repl(m: re.Match) -> str:
        nonlocal n
        n += 1
        a = int(m.group(1)) * 3600 + int(m.group(2)) * 60 + int(m.group(3)) + int(m.group(4)) / 1000
        b = int(m.group(5)) * 3600 + int(m.group(6)) * 60 + int(m.group(7)) + int(m.group(8)) / 1000
        return f"{ts(a + offset)} --> {ts(b + offset)}"

    dst.write_text(pat.sub(repl, text), encoding="utf-8")
    return n


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--seconds", type=float, default=9.0)
    ap.add_argument("--audio", default="narration-real.wav")
    ap.add_argument("--captions", default="captions.srt")
    args = ap.parse_args()

    src = HERE / args.audio
    out = HERE / "narration-master.wav"
    ms = int(round(args.seconds * 1000))
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src),
         "-af", f"adelay={ms}:all=1", "-c:a", "pcm_s16le", "-ar", "24000", "-ac", "1", str(out)],
        check=True,
    )
    cues = shift_srt(HERE / args.captions, HERE / "captions-master.srt", args.seconds)
    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
         "default=nw=1:nk=1", str(out)], capture_output=True, text=True, check=True,
    ).stdout.strip()
    print(f"narration-master.wav {probe}s (pre-roll {args.seconds}s); {cues} cues shifted")


if __name__ == "__main__":
    main()
