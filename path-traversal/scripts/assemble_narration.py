#!/usr/bin/env python3
"""Assemble narration-real.wav from real KittenTTS segment wavs.

Reads kaggle-tts/batch-out/audio/<id>.wav (24 kHz mono s16) + durations.json,
concatenates them in manifest order with GAP seconds of silence between
segments, then polishes the mix (highpass 70 Hz + two-pass loudnorm to
-14 LUFS / -2.0 dBTP) and pads/trims to the exact expected sample count.

Writes narration-real.wav (24 kHz mono) and narration-timing.json
(per-segment global offsets, gaps, runtime) for the caption/beat retime.

    python3 scripts/assemble_narration.py [--gap 0.3]
"""
from __future__ import annotations

import argparse
import json
import re
import subprocess
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "kaggle-tts" / "batch-out" / "audio"
OUT_WAV = ROOT / "narration-real.wav"
OUT_TIMING = ROOT / "narration-timing.json"
SR = 24000
LN = "I=-14:TP=-2.0:LRA=11"


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--gap", type=float, default=0.3)
    ap.add_argument("--manifest", default=str(ROOT / "kaggle-tts/manifest/segments.json"))
    args = ap.parse_args()

    segments = json.loads(Path(args.manifest).read_text(encoding="utf-8"))
    durations = json.loads((AUDIO / "durations.json").read_text(encoding="utf-8"))
    ids = [s["id"] for s in segments]
    missing = [i for i in ids if not durations.get(i)]
    if missing:
        raise SystemExit(f"segments without durations: {missing}")

    gap_frames = int(round(args.gap * SR))
    frames: list[bytes] = []
    timing = []
    cursor_frames = 0
    for i, sid in enumerate(ids):
        wav = AUDIO / f"{sid}.wav"
        with wave.open(str(wav), "rb") as w:
            if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (SR, 1, 2):
                raise SystemExit(f"unexpected format in {wav}: "
                                 f"{w.getframerate()}Hz {w.getnchannels()}ch {w.getsampwidth() * 8}bit")
            data = w.readframes(w.getnframes())
        n = len(data) // 2
        timing.append({"id": sid, "start": round(cursor_frames / SR, 6),
                       "speech": round(n / SR, 6),
                       "end": round((cursor_frames + n) / SR, 6)})
        frames.append(data)
        cursor_frames += n
        if i < len(ids) - 1:
            frames.append(b"\x00\x00" * gap_frames)
            cursor_frames += gap_frames

    total_frames = cursor_frames
    raw = ROOT / "narration-raw.wav"
    with wave.open(str(raw), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SR)
        out.writeframes(b"".join(frames))
    print(f"raw assembled: {total_frames / SR:.3f}s ({total_frames} frames), "
          f"{len(ids)} segments, gap {args.gap}s")

    probe = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(raw),
         "-af", f"highpass=f=70,loudnorm={LN}:print_format=json", "-f", "null", "-"],
        capture_output=True, text=True)
    m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", probe.stderr)
    af = f"highpass=f=70,loudnorm={LN},alimiter=limit=0.63:level=false:attack=5:release=50"
    if m:
        meas = json.loads(m.group(0))
        af = ("highpass=f=70,"
              f"loudnorm={LN}:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}"
              f":measured_LRA={meas['input_lra']}:measured_thresh={meas['input_thresh']}"
              f":offset={meas['target_offset']}:linear=true,"
              "alimiter=limit=0.63:level=false:attack=5:release=50")
        print(f"loudnorm measured: I={meas['input_i']} LUFS, TP={meas['input_tp']} dBTP")
    else:
        print("loudnorm measure pass failed -> single-pass fallback")

    polished = ROOT / "narration-polished.wav"
    subprocess.run(["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(raw),
                    "-af", af, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le",
                    str(polished)], check=True)

    # sample-exact pad/trim so the wav duration equals the plan's runtime exactly
    with wave.open(str(polished), "rb") as w:
        got = w.readframes(w.getnframes())
    n_got = len(got) // 2
    if n_got < total_frames:
        got += b"\x00\x00" * (total_frames - n_got)
    elif n_got > total_frames:
        got = got[: total_frames * 2]
    with wave.open(str(OUT_WAV), "wb") as out:
        out.setnchannels(1)
        out.setsampwidth(2)
        out.setframerate(SR)
        out.writeframes(got)

    OUT_TIMING.write_text(json.dumps({
        "gap": args.gap,
        "sample_rate": SR,
        "frames": total_frames,
        "runtime": round(total_frames / SR, 6),
        "segments": timing,
    }, indent=1), encoding="utf-8")
    print(f"wrote {OUT_WAV} ({total_frames / SR:.3f}s) + {OUT_TIMING.name}")


if __name__ == "__main__":
    main()
