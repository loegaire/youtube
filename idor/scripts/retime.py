#!/usr/bin/env python3
"""Retime scene shot durations from real TTS durations and build the real narration track.

- Reads kaggle-tts/v6out/audio/durations.json (seg -> seconds of speech).
- Rewrites each scene's `const D` record: D[shot] = speech + 0.3 (min 1.5) for VO shots;
  non-VO shots (0 title, 18 end) keep their existing D.
- Assembles narration-real.wav: silence for non-VO shots, then seg + 0.3s gap per VO shot,
  so every VO starts exactly at its shot's start time.
"""
import json, re, wave, pathlib, subprocess, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
DUR = json.loads((ROOT / "kaggle-tts/v6out/audio/durations.json").read_text())
AUDIO = ROOT / "kaggle-tts/v6out/audio"
GAP = 0.3
MIN_D = 1.5

# scene file -> (ordered shot ids, segment ids per VO shot, None for no-VO shots)
SCENES = [
    ("src/scenes/01-hook.tsx",        ["0",  "1",  "2"],              [None, "001", "002"]),
    ("src/scenes/02-ingredients.tsx", ["3",  "4",  "5",  "6"],         ["003", "004", "005", "006"]),
    ("src/scenes/03-authz.tsx",       ["7",  "8",  "9",  "10"],        ["007", "008", "009", "010"]),
    ("src/scenes/04-hiding.tsx",      ["11", "12", "13"],             ["011", "012", "013"]),
    ("src/scenes/05-fix.tsx",         ["14", "15", "16"],             ["014", "015", "016"]),
    ("src/scenes/06-outro.tsx",       ["17", "18"],                   ["017", None]),
]

# 1. rewrite D records + collect the audio plan
plan = []  # (kind, seconds) where kind = 'silence' | seg path
for fname, shots, segs in SCENES:
    p = ROOT / fname
    src = p.read_text()
    m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    old = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    new = {}
    for shot, seg in zip(shots, segs):
        if seg is None:
            new[shot] = float(old[shot])
            plan.append(("silence", new[shot]))
        else:
            d = DUR.get(seg)
            if not d:
                sys.exit(f"missing duration for segment {seg}")
            new[shot] = round(max(MIN_D, d + GAP), 3)
            plan.append(("seg", AUDIO / f"seg_{seg}.wav"))
            plan.append(("silence", GAP))
    body = ", ".join(f'"{k}": {v}' for k, v in new.items())
    src = src[:m.start()] + f"const D: Record<string, number> = {{ {body} }};" + src[m.end():]
    p.write_text(src)
    print(f"retimed {fname}: {body}")

# 2. assemble narration-real.wav (48k mono s16, matching segments)
SR = 48000
total = 0.0
out = wave.open(str(ROOT / "narration-real.wav"), "wb")
out.setnchannels(1); out.setsampwidth(2); out.setframerate(SR)
for kind, val in plan:
    if kind == "silence":
        out.writeframes(b"\x00\x00" * int(round(val * SR)))
        total += val
    else:
        w = wave.open(str(val), "rb")
        assert w.getframerate() == SR and w.getnchannels() == 1 and w.getsampwidth() == 2, \
            f"unexpected format in {val}: {w.getframerate()}Hz {w.getnchannels()}ch"
        frames = w.readframes(w.getnframes())
        out.writeframes(frames)
        total += len(frames) / 2 / SR
        w.close()
out.close()
print(f"narration-real.wav written: {total:.3f}s")
