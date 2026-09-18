#!/usr/bin/env python3
"""Assemble narration audio + retime Motion Canvas beats to real audio durations.

Adapted from sha/kaggle-tts/assemble.py for sqli's beats-driven scene factory.

Inputs:
  kaggle-tts/output/audio/<beat-id>.wav   (from Kaggle batch run)
  kaggle-tts/output/durations.json
  src/data/beats.ts

Actions:
  1. New beat duration = speech duration + GAP (0.35s breathing room).
  2. Rewrite each beat's `duration:` number in src/data/beats.ts.
  3. Assemble audio/final-mix.wav: each segment placed at its scene start
     offset on the final timeline (48 kHz mono).
  4. Write audio/narration-segments.json (id, start, end, duration, text)
     for the caption generator.

Usage: python3 assemble.py [--dry]
"""

import json
import re
import sys
from pathlib import Path
from typing import Any, NoReturn

import numpy as np
import soundfile as sf

ROOT = Path(__file__).resolve().parents[1]
KTTS = ROOT / "kaggle-tts"
OUT = KTTS / "output"
GAP = 0.35  # silence after each scene's speech
TAIL = 1.4  # entrance+exit padding already designed into scenes
SAMPLE_RATE = 48000


def die(msg: str) -> NoReturn:
    print(f"assemble: {msg}", file=sys.stderr)
    sys.exit(1)


def load_json(path: Path, hint: str) -> Any:
    try:
        return json.loads(path.read_text())
    except FileNotFoundError:
        die(f"missing {path} ({hint})")
    except json.JSONDecodeError as e:
        die(f"invalid JSON in {path}: {e}")


def main() -> None:
    dry = "--dry" in sys.argv
    durations = load_json(
        OUT / "audio" / "durations.json", "run kaggle-tts/tts.sh first"
    )
    segments = load_json(
        KTTS / "manifest" / "segments.json", "rebuild with build_manifest.py"
    )
    beats_src = (ROOT / "src" / "data" / "beats.ts").read_text()

    # current durations (block-by-block so ids and durations stay paired)
    blocks = re.findall(
        r'\{\s*id: ["\']([\w-]+)["\'].*?duration: ([\d.]+)',
        beats_src,
        re.S,
    )
    try:
        cur = {b[0]: float(b[1]) for b in blocks}
    except ValueError:
        die("could not parse current durations from src/data/beats.ts")

    timeline = []  # (sid, start, dur_total, text)
    t = 0.0
    report = []
    for seg in segments:
        sid = seg["id"]
        speech = durations.get(sid)
        wav = OUT / "audio" / f"{sid}.wav"
        if speech is None or not wav.exists():
            report.append(
                (sid, "MISSING AUDIO" if seg["text"] else "no-narration", None)
            )
            d_total = cur.get(sid, 30.0)  # keep script timing
        else:
            info = sf.info(str(wav))
            if info.samplerate != SAMPLE_RATE:
                die(f"{sid}: expected {SAMPLE_RATE}Hz, got {info.samplerate}Hz")
            d_total = speech + GAP + TAIL
            timeline.append((sid, t, d_total, seg["text"]))
            report.append((sid, "ok", d_total))
        t += d_total

    total_samples = round((t + 1.0) * SAMPLE_RATE)  # round() already yields int
    if not dry:
        buf = np.zeros(total_samples, dtype="float64")
        for sid, start, _, _ in timeline:
            data, sr = sf.read(str(OUT / "audio" / f"{sid}.wav"), dtype="float64")
            s0 = round(start * sr)
            s1 = min(s0 + len(data), total_samples)
            buf[s0:s1] += data[: s1 - s0]
        (ROOT / "audio").mkdir(exist_ok=True)
        sf.write(str(ROOT / "audio" / "final-mix.wav"), buf, SAMPLE_RATE)
        print(f"wrote audio/final-mix.wav ({len(buf) / SAMPLE_RATE:.2f}s)")

    # retime beats.ts
    new_durs = {sid: d for sid, _, d, _ in timeline}
    changed = 0
    for sid, d in new_durs.items():
        new_src, n = re.subn(
            r'(id: ["\']' + re.escape(sid) + r'["\'].*?duration: )[\d.]+',
            rf"\g<1>{d:.2f}",
            beats_src,
            count=1,
            flags=re.S,
        )
        if n:
            beats_src, changed = new_src, changed + 1
        else:
            report.append((sid, "PATTERN MISS", None))

    if not dry:
        (ROOT / "src" / "data" / "beats.ts").write_text(beats_src)

    # narration segments manifest for captions
    if not dry:
        cap_src = [
            {
                "id": sid,
                "start": round(start, 3),
                "end": round(start + d - GAP - TAIL, 3),
                "duration": round(d - GAP - TAIL, 3),
                "text": text,
            }
            for sid, start, d, text in timeline
        ]
        (ROOT / "audio").mkdir(exist_ok=True)
        (ROOT / "audio" / "narration-segments.json").write_text(
            json.dumps(cap_src, indent=1)
        )

    total_speech = sum(d - GAP - TAIL for _, _, d, _ in timeline)
    ok = sum(1 for r in report if r[1] == "ok")
    print(
        f"scenes ok: {ok}/{len(segments)} | new timeline: {t:.2f}s ({t / 60:.2f} min) | speech total: {total_speech:.1f}s"
    )
    for r in report:
        if r[1] != "ok":
            print(" ", r)
    if dry:
        print("DRY RUN — rerun without --dry to write beats.ts + audio files")
    if changed != len(new_durs):
        print(f"WARNING: retimed {changed}/{len(new_durs)} beats")


if __name__ == "__main__":
    main()
