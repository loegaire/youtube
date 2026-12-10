#!/usr/bin/env python3
"""Retime scene shot durations from real TTS durations and build the narration track.

- Reads kaggle-tts/batch-out/audio/durations.json ("001".."021" -> seconds).
- Rewrites each scene's `const D` record: D[shot] = speech + 0.3 (min 1.5) for
  VO shots; quiz shots get +TIMER seconds countdown + 0.9s settle; non-VO shots
  (0 title) keep their existing D.
- Rewrites `const QT` (quiz timer start, body-relative) = speech - 0.15 so the
  countdown begins right as the narration asks the question.
- Assembles narration-real.wav (24 kHz mono, KittenTTS output): seg + 0.3s gap
  per VO shot, per-quiz countdown silence inside timer shots, and mixes house
  SFX: soft ticks during each countdown, a chime at its end, and a resolving
  chord under the end card.
"""
import json
import math
import re
import sys
import wave
import pathlib

ROOT = pathlib.Path(__file__).resolve().parent.parent
DUR = json.loads((ROOT / "kaggle-tts/batch-out/audio/durations.json").read_text())
AUDIO = ROOT / "kaggle-tts/batch-out/audio"
GAP = 0.3
MIN_D = 1.5
TIMER_TAIL = 0.9
SR = 24000
# quiz shot -> countdown seconds (script: quiz 1 = 5s, quiz 2 = 7s, quiz 3 = 5s)
TIMER_SHOTS = {"4": 5.0, "11": 7.0, "17": 5.0}

# scene file -> (ordered shot ids, segment ids per shot, None for no-VO shots)
SCENES = [
    ("src/scenes/01-coldopen.tsx", ["0", "1"], [None, "001"]),
    ("src/scenes/02-originsin.tsx", ["2", "3", "4", "5"], ["002", "003", "004", "005"]),
    ("src/scenes/03-routes.tsx", ["6", "7", "8"], ["006", "007", "008"]),
    ("src/scenes/04-defenses.tsx", ["9", "10", "11", "12"], ["009", "010", "011", "012"]),
    ("src/scenes/05-verify.tsx", ["13", "14", "15", "16", "17", "18", "19"],
     ["013", "014", "015", "016", "017", "018", "019"]),
    ("src/scenes/06-fix.tsx", ["20", "21"], ["020", "021"]),
]


def replace_record(src: str, name: str, new: dict) -> str:
    m = re.search(rf"const {name}: Record<string, number> = \{{([^}}]*)\}};", src)
    if not m:
        sys.exit(f"{name} record not found")
    body = ", ".join(f'"{k}": {v}' for k, v in new.items())
    return src[: m.start()] + f"const {name}: Record<string, number> = {{ {body} }};" + src[m.end():]


def synth_tone(freqs, dur, amp, decay=True, fade_in=0.0):
    """Sum of sines with exponential decay (and optional fade-in)."""
    n = int(dur * SR)
    buf = [0.0] * n
    for i in range(n):
        t = i / SR
        env = math.exp(-3.0 * t / dur) if decay else 1.0
        if fade_in and t < fade_in:
            env *= t / fade_in
        if not decay and t > dur - 0.15:
            env *= max(0.0, (dur - t) / 0.15)
        s = sum(math.sin(2 * math.pi * f * t) for f in freqs)
        buf[i] = amp * env * s / len(freqs)
    return buf


TICK = synth_tone([1050.0], 0.09, 0.16)
CHIME = synth_tone([880.0, 1318.5], 0.6, 0.20)
CHORD = synth_tone([261.6, 329.6, 392.0, 523.2], 3.2, 0.16, decay=False, fade_in=0.6)

# 1. rewrite D/QT records + collect the audio plan
plan = []  # (kind, seconds) where kind = 'silence' | 'seg' | 'ticks' | 'chime' | 'chord'
for fname, shots, segs in SCENES:
    p = ROOT / fname
    src = p.read_text()
    m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    old = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    new, qt_new = {}, {}
    for shot, seg in zip(shots, segs):
        if seg is None:
            new[shot] = float(old[shot])
            plan.append(("silence", new[shot]))
            continue
        d = DUR.get(seg)
        if not d:
            sys.exit(f"missing duration for segment {seg}")
        if shot in TIMER_SHOTS:
            timer_s = TIMER_SHOTS[shot]
            new[shot] = round(max(MIN_D, d + GAP + timer_s + TIMER_TAIL), 3)
            qt_new[shot] = round(max(2.0, d - 0.15), 3)
            plan.append(("seg", AUDIO / f"{seg}.wav"))
            plan.append(("silence", GAP))
            plan.append(("ticks", timer_s))
            plan.append(("chime", 0.0))
            plan.append(("silence", TIMER_TAIL))
        else:
            new[shot] = round(max(MIN_D, d + GAP), 3)
            plan.append(("seg", AUDIO / f"{seg}.wav"))
            plan.append(("silence", GAP))
    src = replace_record(src, "D", new)
    if qt_new:
        src = replace_record(src, "QT", qt_new)
    p.write_text(src)
    extra = f"  QT: {qt_new}" if qt_new else ""
    print(f"retimed {fname}: {new}{extra}")

# chord under the end card: it rides the last VO shot's start
end_card_seg = SCENES[-1][2][-1]

# 2. assemble narration-real.wav (24k mono s16) with SFX mixed in
total = 0.0
seg_offsets = {}
mix = []  # list of (start_sec, samples)
cursor = 0.0
out_frames = []
for kind, val in plan:
    if kind == "silence":
        n = int(round(val * SR))
        out_frames.append(b"\x00\x00" * n)
        cursor += val
        total += val
    elif kind == "seg":
        w = wave.open(str(val), "rb")
        if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (SR, 1, 2):
            sys.exit(f"unexpected format in {val}: {w.getframerate()}Hz {w.getnchannels()}ch")
        frames = w.readframes(w.getnframes())
        out_frames.append(frames)
        seg_offsets[str(val)] = cursor
        cursor += len(frames) / 2 / SR
        total += len(frames) / 2 / SR
        w.close()
    elif kind == "ticks":
        # one tick at each countdown second, then the chime at the end
        for k in range(int(val)):
            mix.append((cursor + k, TICK))
        cursor += val
        total += val
    elif kind == "chime":
        mix.append((cursor, CHIME))
    elif kind == "chord":
        mix.append((cursor, CHORD))

chord_at = seg_offsets.get(str(AUDIO / f"{end_card_seg}.wav"))
if chord_at is not None:
    mix.append((chord_at, CHORD))

# overlay SFX onto the frame stream
sfx = {}
for start, samples in mix:
    i0 = int(round(start * SR))
    for i, s in enumerate(samples):
        j = i0 + i
        if 0 <= j < int(total * SR) + SR:
            cur = sfx.get(j, 0.0)
            sfx[j] = cur + s

data = bytearray()
for chunk in out_frames:
    data.extend(chunk)
need = int(round(total * SR)) * 2
if len(data) < need:
    data.extend(b"\x00\x00" * ((need - len(data)) // 2))
for j, s in sfx.items():
    idx = j * 2
    if idx + 2 > len(data):
        continue
    cur = int.from_bytes(data[idx:idx + 2], "little", signed=True)
    v = max(-32767, min(32767, int(cur + s * 32767)))
    data[idx:idx + 2] = int(v).to_bytes(2, "little", signed=True)

out = wave.open(str(ROOT / "narration-real.wav"), "wb")
out.setnchannels(1)
out.setsampwidth(2)
out.setframerate(SR)
out.writeframes(bytes(data))
out.close()
print(f"narration-real.wav written: {total:.3f}s (+ SFX: ticks/chime/chord)")

# 3. polish: remove rumble, normalize to -14 LUFS (YouTube) with a -1.5 dBTP
#    ceiling. Two-pass loudnorm (measure, then apply with linear=true) keeps
#    speech dynamics instead of pumping. Output stays 24 kHz mono s16.
import subprocess  # noqa: E402

RAW = ROOT / "narration-real.wav"
LN = "I=-14:TP=-1.5:LRA=11"
probe = subprocess.run(
    ["ffmpeg", "-hide_banner", "-nostats", "-i", str(RAW),
     "-af", f"highpass=f=70,loudnorm={LN}:print_format=json", "-f", "null", "-"],
    capture_output=True, text=True)
m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", probe.stderr)
af = f"highpass=f=70,loudnorm={LN}"
if m:
    meas = json.loads(m.group(0))
    af = (f"highpass=f=70,"
          f"loudnorm={LN}:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}"
          f":measured_LRA={meas['input_lra']}:measured_thresh={meas['input_thresh']}"
          f":offset={meas['target_offset']}:linear=true")
    print(f"loudnorm measured: I={meas['input_i']} LUFS, TP={meas['input_tp']} dBTP")
else:
    print("loudnorm measure pass failed -> single-pass fallback")
tmp = ROOT / "narration-polished.wav"
subprocess.run(
    ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(RAW),
     "-af", af, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(tmp)],
    check=True)
tmp.replace(RAW)
print("polished: highpass 70 Hz + loudnorm -14 LUFS / -1.5 dBTP")
