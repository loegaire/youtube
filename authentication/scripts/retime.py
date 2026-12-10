#!/usr/bin/env python3
"""Retime AUTHENTICATION scene shot durations from real TTS durations + build narration.

- Reads kaggle-tts/batch-out/audio/durations.json ("001".."017" -> seconds).
- Rewrites each scene's `const D` record:
    VO shots     D = max(1.5, speech + 0.3), rounded to whole 30 fps frames.
    QUIZ shots   D = speech + 0.3 + RING + TAIL, so the 6 s countdown ring and
                 the reveal sit after the spoken question (see 03-quiz1.tsx).
- Assembles narration-real.wav (24 kHz mono): seg + trailing silence per shot;
  countdown ticks + chime are overlaid at absolute seconds inside each quiz shot.
- Mixes synthesized interface SFX (keys/clicks/whooshes/sweeps/pops/thunks/
  dings/buzzes). Event positions are FRACTIONS of the shot's real duration,
  resolved inside the plan walk (cursor advances per shot).
- Polishes: highpass 70 Hz + two-pass loudnorm to -14 LUFS / -2.0 dBTP, then
  pads/trims to exactly sum(D) samples (the only way to hit a 0.000 s delta).
"""
import json
import math
import pathlib
import random as _random
import re
import subprocess
import sys
import wave

ROOT = pathlib.Path(__file__).resolve().parent.parent
DUR_PATH = ROOT / "kaggle-tts/batch-out/audio/durations.json"
try:
    DUR = json.loads(DUR_PATH.read_text())
except (OSError, ValueError) as exc:
    sys.exit(f"cannot read {DUR_PATH}: {exc}\n  run kaggle-tts/tts.sh first")
AUDIO = ROOT / "kaggle-tts/batch-out/audio"
GAP = 0.3
MIN_D = 1.5
SR = 24000
FPS = 30

# quiz shots: D = speech + GAP + RING + TAIL  (must match the scene constants)
RING_SECONDS = 6
QUIZ_TAIL = 2.2
QUIZ = {"6", "15"}

# scene file -> (ordered shot ids, segment ids per shot)
SCENES = [
    ("src/scenes/01-part1.tsx", ["0", "1", "2", "3"], ["001", "002", "003", "004"]),
    ("src/scenes/02-enum.tsx", ["4", "5"], ["005", "006"]),
    ("src/scenes/03-quiz1.tsx", ["6"], ["007"]),
    ("src/scenes/04-mfa.tsx", ["7", "8"], ["008", "009"]),
    ("src/scenes/05-reset.tsx", ["9", "10", "11"], ["010", "011", "012"]),
    ("src/scenes/06-detect.tsx", ["12", "13", "14"], ["013", "014", "015"]),
    ("src/scenes/07-quiz2.tsx", ["15"], ["016"]),
    ("src/scenes/08-recap.tsx", ["16"], ["017"]),
]

D_RE = r"const D: Record<string, number> = \{([^\}]*)\};"


def replace_record(src: str, name: str, new: dict) -> str:
    m = re.search(rf"const {name}: Record<string, number> = \{{([^}}]*)\}};", src)
    if not m:
        sys.exit(f"{name} record not found")
    body = ", ".join(f'"{k}": {v}' for k, v in new.items())
    return src[: m.start()] + f"const {name}: Record<string, number> = {{ {body} }};" + src[m.end():]


def synth_tone(freqs, dur, amp, decay=True, fade_in=0.0):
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

_RNG = _random.Random(20261205)


def synth_key():
    n = int(0.014 * SR)
    return [0.095 * math.exp(-i / (n * 0.35)) * _RNG.uniform(-1, 1) for i in range(n)]


def synth_click():
    n = int(0.03 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t / 0.006)
        buf.append(0.10 * env * (0.6 * math.sin(2 * math.pi * 1900 * t) + 0.4 * _RNG.uniform(-1, 1)))
    return buf


def synth_whoosh():
    n = int(0.4 * SR)
    buf = []
    lp = 0.0
    for i in range(n):
        k = i / n
        env = math.sin(math.pi * k) ** 1.5
        cutoff = 0.08 + 0.5 * k * k
        lp += cutoff * (_RNG.uniform(-1, 1) - lp)
        buf.append(0.27 * env * lp)
    return buf


def synth_sweep():
    n = int(0.6 * SR)
    buf = []
    lp = 0.0
    for i in range(n):
        k = i / n
        env = math.sin(math.pi * k) ** 2
        cutoff = 0.05 + 0.55 * k
        lp += cutoff * (_RNG.uniform(-1, 1) - lp)
        buf.append(0.21 * env * lp)
    return buf


def synth_pop():
    n = int(0.05 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        f = 500 + 800 * (t / 0.05)
        buf.append(0.085 * math.exp(-t / 0.02) * math.sin(2 * math.pi * f * t))
    return buf


def synth_thunk():
    n = int(0.09 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t / 0.03)
        buf.append(0.12 * env * (math.sin(2 * math.pi * 140 * t) + 0.5 * math.sin(2 * math.pi * 85 * t)) / 1.5)
    return buf


def synth_buzz():
    n = int(0.22 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.01) * math.exp(-t / 0.12)
        buf.append(0.08 * env * (math.sin(2 * math.pi * 210 * t) + 0.4 * math.sin(2 * math.pi * 630 * t)) / 1.4)
    return buf


def synth_ding():
    return synth_tone([1320.0, 1980.0], 0.4, 0.10)


SFX_SAMPLES = {
    "key": synth_key(),
    "click": synth_click(),
    "whoosh": synth_whoosh(),
    "sweep": synth_sweep(),
    "pop": synth_pop(),
    "thunk": synth_thunk(),
    "ding": synth_ding(),
    "buzz": synth_buzz(),
    "tick": TICK,
    "chime": CHIME,
}

SFX_EVENTS = {}
SFX_AT = {}


def ev(shot, kind, *fracs):
    SFX_EVENTS.setdefault(shot, []).extend((kind, f) for f in fracs)


def evat(shot, kind, *secs):
    SFX_AT.setdefault(shot, []).extend((kind, s) for s in secs)


def keys(shot, f0, f1, n):
    SFX_EVENTS.setdefault(shot, []).extend(("key", f0 + (f1 - f0) * i / max(1, n - 1)) for i in range(n))


# ---- shot 0: 2FA cold open (click submit, cursor to URL bar, typing, Enter)
ev("0", "pop", 0.06)
ev("0", "click", 0.17)
ev("0", "whoosh", 0.2)
ev("0", "sweep", 0.33)
keys("0", 0.44, 0.53, 12)
ev("0", "thunk", 0.57)
ev("0", "ding", 0.6)
ev("0", "pop", 0.64)
# ---- shot 1: breach timeline
ev("1", "whoosh", 0.04)
ev("1", "pop", 0.1)
ev("1", "ding", 0.19)
ev("1", "pop", *[0.28, 0.31, 0.34, 0.37])
ev("1", "sweep", 0.45)
ev("1", "pop", 0.52)
ev("1", "ding", 0.62)
ev("1", "whoosh", 0.72)
# ---- shot 2: building the Auth Journey
ev("2", "whoosh", 0.03)
ev("2", "pop", *[0.1, 0.16, 0.21, 0.26])
ev("2", "thunk", 0.34)
ev("2", "pop", 0.44)
ev("2", "sweep", 0.55)
ev("2", "ding", 0.68)
# ---- shot 3: rates, reuse, side doors
ev("3", "whoosh", 0.03)
ev("3", "sweep", 0.1)
ev("3", "pop", 0.3, 0.34)
ev("3", "thunk", 0.46)
ev("3", "pop", *[0.52, 0.57, 0.62])
ev("3", "whoosh", 0.76)
ev("3", "chime", 0.82)
# ---- shot 4: enumeration deltas
ev("4", "whoosh", 0.03)
ev("4", "pop", 0.12, 0.18)
ev("4", "click", 0.24)
ev("4", "thunk", 0.3)
ev("4", "sweep", 0.42)
ev("4", "pop", 0.55)
ev("4", "ding", 0.7)
# ---- shot 5: defaults, XFF, lockout
ev("5", "whoosh", 0.03)
ev("5", "pop", 0.1, 0.14, 0.18)
ev("5", "sweep", 0.28)
keys("5", 0.34, 0.44, 10)
ev("5", "thunk", 0.5)
ev("5", "pop", 0.58, 0.63, 0.68, 0.73)
ev("5", "buzz", 0.82)
# ---- shot 6 (QUIZ 1): options + ring + reveal  (ticks added below)
ev("6", "whoosh", 0.05)
ev("6", "pop", 0.1, 0.13, 0.16)
# ---- shot 7: MFA gate detaches
ev("7", "whoosh", 0.03)
ev("7", "pop", 0.12)
ev("7", "thunk", 0.2)
ev("7", "sweep", 0.34)
ev("7", "whoosh", 0.5)
ev("7", "pop", 0.62)
ev("7", "buzz", 0.7)
# ---- shot 8: PIN brute force
ev("8", "whoosh", 0.03)
ev("8", "pop", 0.12)
ev("8", "thunk", 0.2)
keys("8", 0.3, 0.62, 30)
ev("8", "pop", 0.66)
ev("8", "ding", 0.78)
# ---- shot 9: reset tokens + header poisoning
ev("9", "whoosh", 0.03)
ev("9", "pop", 0.1, 0.14, 0.18)
ev("9", "sweep", 0.3)
ev("9", "pop", 0.42, 0.47, 0.52)
ev("9", "thunk", 0.62)
ev("9", "buzz", 0.72)
# ---- shot 10: the middleware lab walkthrough
ev("10", "whoosh", 0.03)
ev("10", "pop", 0.08)
keys("10", 0.2, 0.28, 14)
ev("10", "pop", 0.34)
keys("10", 0.44, 0.52, 14)
ev("10", "pop", 0.58)
keys("10", 0.66, 0.72, 10)
ev("10", "ding", 0.8)
ev("10", "chime", 0.9)
# ---- shot 11: change-email loop
ev("11", "whoosh", 0.03)
ev("11", "pop", 0.1)
ev("11", "buzz", 0.24, 0.32)
ev("11", "sweep", 0.44)
ev("11", "thunk", 0.56)
ev("11", "whoosh", 0.7)
# ---- shot 12: four passes
ev("12", "whoosh", 0.03)
ev("12", "pop", *[0.1, 0.22, 0.34, 0.46])
ev("12", "sweep", 0.62)
ev("12", "ding", 0.76)
# ---- shot 13: verification checklist
ev("13", "whoosh", 0.03)
ev("13", "pop", *[0.1, 0.16, 0.22, 0.28])
ev("13", "ding", *[0.34, 0.48, 0.62, 0.78])
# ---- shot 14: the fix
ev("14", "whoosh", 0.03)
ev("14", "pop", 0.1, 0.16)
ev("14", "thunk", *[0.28, 0.36, 0.44, 0.52])
ev("14", "ding", 0.6)
ev("14", "chime", 0.72)
# ---- shot 15 (QUIZ 2)
ev("15", "whoosh", 0.05)
ev("15", "pop", 0.1, 0.13, 0.16)
# ---- shot 16: recap
ev("16", "whoosh", 0.03)
ev("16", "pop", *[0.1, 0.16, 0.22, 0.28])
ev("16", "thunk", 0.36)
ev("16", "ding", 0.44)
ev("16", "sweep", 0.52)

# 1. rewrite D records + collect the audio plan
plan = []
shot_pos = {}
shot_len = {}
quiz_tick_at = {}
cursor = 0.0
for fname, shots, segs in SCENES:
    p = ROOT / fname
    src = p.read_text()
    if not re.search(D_RE, src):
        sys.exit(f"D record not found in {fname}")
    new = {}
    for shot, seg in zip(shots, segs):
        shot_pos[shot] = cursor
        d = DUR.get(seg)
        if not d:
            sys.exit(f"missing duration for segment {seg}")
        if shot in QUIZ:
            want = d + GAP + RING_SECONDS + QUIZ_TAIL
        else:
            want = max(MIN_D, d + GAP)
        new[shot] = round(want * FPS) / FPS
        if shot in QUIZ:
            quiz_tick_at[shot] = new[shot] - QUIZ_TAIL - RING_SECONDS
        plan.append(("seg", AUDIO / f"{seg}.wav"))
        plan.append(("silence", new[shot] - d))
        shot_len[shot] = new[shot]
        cursor += new[shot]
    src = replace_record(src, "D", new)
    p.write_text(src)
    print(f"retimed {fname}: { {k: round(v, 3) for k, v in new.items()} }")

for q, at in quiz_tick_at.items():
    evat(q, "tick", *[at + i for i in range(RING_SECONDS)])
    evat(q, "chime", at + RING_SECONDS)

# 2. assemble narration-real.wav (24k mono s16) with SFX mixed in
total = 0.0
mix = []
out_frames = []
for kind, val in plan:
    if kind == "silence":
        n = int(round(val * SR))
        out_frames.append(b"\x00\x00" * n)
        total += val
    else:
        with wave.open(str(val), "rb") as w:
            if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (SR, 1, 2):
                sys.exit(f"unexpected format in {val}: {w.getframerate()}Hz {w.getnchannels()}ch")
            frames = w.readframes(w.getnframes())
        out_frames.append(frames)
        total += len(frames) / 2 / SR

# closing chord under the end card
mix.append((shot_pos["16"] + shot_len["16"] - 2.4, CHORD))

n_sfx = 0
for shot, events in SFX_EVENTS.items():
    base = shot_pos.get(shot)
    if base is None:
        sys.exit(f"SFX events reference unknown shot {shot}")
    d = shot_len[shot]
    for kind, frac in events:
        at = base + frac * d
        if at < total:
            mix.append((at, SFX_SAMPLES[kind]))
            n_sfx += 1
for shot, events in SFX_AT.items():
    base = shot_pos[shot]
    for kind, sec in events:
        at = base + sec
        if at < total:
            mix.append((at, SFX_SAMPLES[kind]))
            n_sfx += 1
print(f"SFX events mapped: {n_sfx}")

sfx = {}
for start, samples in mix:
    i0 = int(round(start * SR))
    for i, s in enumerate(samples):
        j = i0 + i
        if 0 <= j < int(total * SR) + SR:
            sfx[j] = sfx.get(j, 0.0) + s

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

with wave.open(str(ROOT / "narration-real.wav"), "wb") as out:
    out.setnchannels(1)
    out.setsampwidth(2)
    out.setframerate(SR)
    out.writeframes(bytes(data))
print(f"narration-real.wav written: {total:.3f}s")

# 3. polish: highpass + two-pass loudnorm to -14 LUFS / -2.0 dBTP
RAW = ROOT / "narration-real.wav"
LN = "I=-14:TP=-2.0:LRA=11"
probe = subprocess.run(
    ["ffmpeg", "-hide_banner", "-nostats", "-i", str(RAW),
     "-af", f"highpass=f=70,loudnorm={LN}:print_format=json", "-f", "null", "-"],
    capture_output=True, text=True)
m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", probe.stderr)
af = f"highpass=f=70,loudnorm={LN},alimiter=limit=0.63:level=false:attack=5:release=50"
meas = None
if m:
    try:
        meas = json.loads(m.group(0))
    except ValueError:
        meas = None
if meas:
    af = (f"highpass=f=70,"
          f"loudnorm={LN}:measured_I={meas['input_i']}:measured_TP={meas['input_tp']}"
          f":measured_LRA={meas['input_lra']}:measured_thresh={meas['input_thresh']}"
          f":offset={meas['target_offset']}:linear=true,"
          f"alimiter=limit=0.63:level=false:attack=5:release=50")
    print(f"loudnorm measured: I={meas['input_i']} LUFS, TP={meas['input_tp']} dBTP")
else:
    print("loudnorm measure pass failed -> single-pass fallback")
tmp = ROOT / "narration-polished.wav"
subprocess.run(
    ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", str(RAW),
     "-af", af, "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(tmp)],
    check=True)
tmp.replace(RAW)
print("polished: highpass 70 Hz + loudnorm -14 LUFS / -2.0 dBTP")

# 3b. pad/trim to EXACTLY sum(D) samples so the muxed master lands at 0.000 delta
dsum = 0.0
for fname, shots, _segs in SCENES:
    src = (ROOT / fname).read_text()
    m = re.search(D_RE, src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    ds = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    dsum += sum(float(ds[s]) for s in shots)
with wave.open(str(RAW), "rb") as w:
    frames = w.readframes(w.getnframes())
want = int(round(dsum * SR)) * 2
if len(frames) < want:
    frames += b"\x00\x00" * ((want - len(frames)) // 2)
elif len(frames) > want:
    frames = frames[:want]
with wave.open(str(RAW), "wb") as out:
    out.setnchannels(1)
    out.setsampwidth(2)
    out.setframerate(SR)
    out.writeframes(frames)

# 4. verify: audio duration must equal sum(D) within 0.2 s
probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "default=nw=1:nk=1", str(RAW)], capture_output=True, text=True)
audio_s = float(probe.stdout.strip())
print(f"CHECK audio={audio_s:.3f}s sum(D)={dsum:.3f}s delta={audio_s - dsum:+.3f}s")
if abs(audio_s - dsum) > 0.2:
    sys.exit("audio duration and sum(D) disagree")

# 5. encode-QA frame map: 45%/90% through every shot
jobs = []
pos = 0.0
for fname, shots, _segs in SCENES:
    src = (ROOT / fname).read_text()
    m = re.search(D_RE, src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    ds = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    for shot in shots:
        d = float(ds[shot])
        jobs.append([shot, round(pos + 0.45 * d, 2)])
        jobs.append([shot, round(pos + 0.90 * d, 2)])
        pos += d
(ROOT / "encode-qa-jobs.json").write_text(json.dumps(jobs))
print(f"encode-qa-jobs.json written: {len(jobs)} frame probes, total {pos:.3f}s")
