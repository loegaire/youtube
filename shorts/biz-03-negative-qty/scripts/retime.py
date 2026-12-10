#!/usr/bin/env python3
"""Retime XXE scene shot durations from real TTS durations + build narration.

- Reads kaggle-tts/batch-out/audio/durations.json ("001".."021" -> seconds).
- Rewrites each scene's `const D` record: D[shot] = speech + 0.3 (min 1.5) for
  VO shots, rounded to whole 30 fps frames (frame-exact retime). Quiz shots
  keep a minimum hold so the 5 s countdown ring always fits (MIN_QUIZ).
- Assembles narration-real.wav (24 kHz mono, KittenTTS output): seg + trailing
  silence per shot; quiz countdown ticks + chime are overlaid as SFX at
  absolute seconds into each quiz shot.
- Mixes synthesized interface SFX (keys/clicks/whooshes/sweeps/pops/thunks/
  dings/buzzes). Event positions are FRACTIONS of the shot's real duration,
  resolved inside the plan walk (cursor advances per shot), so the mix stays
  aligned when TTS durations shift.
- Polishes: highpass 70 Hz + two-pass loudnorm to -14 LUFS / -2.0 dBTP.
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
DUR = json.loads((ROOT / "kaggle-tts/batch-out/audio/durations.json").read_text())
AUDIO = ROOT / "kaggle-tts/batch-out/audio"
GAP = 0.3
MIN_D = 1.5
SR = 24000
FPS = 30
# quiz countdown: (mode, start, ring_seconds). "abs" = seconds from the shot
# start; "frac_body" = fraction of the body budget (D-1.0), as the scene code
# places its ring. Ticks land on the ring's own tick positions.
RING_PLAN = {"13": ("abs", 2.5, 6), "25": ("abs", 2.5, 6)}
MIN_QUIZ = {"13": 9.2, "25": 9.2}

# scene file -> (ordered shot ids, segment ids per shot)
SCENES = [
    ("src/scenes/01-part1.tsx", ["0", "1", "2", "3", "4", "5", "6"], ["001", "002", "003", "004", "005", "006", "007"]),
    ("src/scenes/02-lab.tsx", ["7", "8", "9", "10", "11", "12", "13", "14"], ["008", "009", "010", "011", "012", "013", "014", "015"]),
    ("src/scenes/03-workflow.tsx", ["15", "16", "17", "18", "19"], ["016", "017", "018", "019", "020"]),
    ("src/scenes/04-detect.tsx", ["20", "21"], ["021", "022"]),
    ("src/scenes/05-fix.tsx", ["22", "23", "24", "25", "26"], ["023", "024", "025", "026", "027"]),
    ("src/scenes/06-recap.tsx", ["27"], ["028"]),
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

_RNG = _random.Random(20261203)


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

# per-shot interface SFX: [(kind, fraction-of-D)] and [(kind, seconds)]
SFX_EVENTS = {}
SFX_AT = {}


def ev(shot, kind, *fracs):
    SFX_EVENTS.setdefault(shot, []).extend((kind, f) for f in fracs)


def evat(shot, kind, *secs):
    SFX_AT.setdefault(shot, []).extend((kind, s) for s in secs)


def keys(shot, f0, f1, n):
    SFX_EVENTS.setdefault(shot, []).extend(("key", f0 + (f1 - f0) * i / max(1, n - 1)) for i in range(n))


# ---- business-logic SFX map (fractions of each shot's real duration) ----
keys("0", 0.06, 0.34, 22)
ev("0", "pop", 0.12, 0.2)
ev("0", "click", 0.4)
ev("0", "sweep", 0.52)
ev("0", "thunk", 0.7)
ev("0", "ding", 0.86)
keys("1", 0.08, 0.3, 16)
ev("1", "click", 0.34)
ev("1", "pop", 0.44, 0.52)
ev("1", "sweep", 0.62)
ev("1", "thunk", 0.78)
ev("1", "ding", 0.88)
ev("2", "whoosh", 0.02)
ev("2", "pop", 0.1, 0.2)
ev("2", "buzz", 0.34)
ev("2", "sweep", 0.48)
ev("2", "pop", 0.6)
ev("2", "thunk", 0.72)
ev("2", "ding", 0.82)
ev("3", "whoosh", 0.02)
ev("3", "pop", 0.12, 0.24, 0.38)
ev("3", "sweep", 0.52)
ev("3", "thunk", 0.74)
ev("4", "sweep", 0.04)
ev("4", "pop", *[0.14 + 0.1 * i for i in range(5)])
ev("4", "whoosh", 0.56)
ev("4", "thunk", 0.68)
ev("5", "pop", 0.1)
ev("5", "click", 0.28)
ev("5", "sweep", 0.45)
ev("5", "ding", 0.7)
ev("6", "whoosh", 0.02)
ev("6", "buzz", 0.16)
ev("6", "pop", 0.3)
ev("6", "sweep", 0.46)
ev("6", "whoosh", 0.6)
ev("6", "ding", 0.8)
keys("7", 0.06, 0.2, 14)
ev("7", "click", 0.26)
ev("7", "whoosh", 0.42)
ev("7", "pop", 0.55)
ev("7", "sweep", 0.72)
ev("8", "whoosh", 0.02)
ev("8", "pop", 0.1)
keys("8", 0.2, 0.36, 12)
ev("8", "click", 0.4)
ev("8", "sweep", 0.52)
ev("8", "thunk", 0.7)
ev("9", "whoosh", 0.02)
ev("9", "pop", 0.12)
ev("9", "click", 0.3)
ev("9", "sweep", 0.46)
ev("9", "thunk", 0.62)
ev("9", "ding", 0.8)
ev("10", "whoosh", 0.02)
ev("10", "pop", 0.1, 0.22)
ev("10", "buzz", 0.36)
ev("10", "sweep", 0.52)
ev("10", "ding", 0.78)
keys("11", 0.08, 0.24, 18)
ev("11", "click", 0.3)
ev("11", "pop", 0.42)
ev("11", "sweep", 0.56)
ev("11", "ding", 0.74)
ev("12", "whoosh", 0.02)
ev("12", "pop", 0.14)
ev("12", "sweep", 0.38)
ev("12", "thunk", 0.6)
ev("12", "pop", 0.74)
ev("13", "whoosh", 0.02)
ev("13", "pop", 0.06, 0.12, 0.18)
ev("13", "thunk", 0.62)
ev("14", "whoosh", 0.02)
ev("14", "pop", 0.14)
ev("14", "ding", 0.36)
ev("14", "sweep", 0.6)
ev("15", "whoosh", 0.02)
ev("15", "sweep", 0.08)
ev("15", "pop", 0.24, 0.36, 0.48)
ev("15", "thunk", 0.66)
ev("16", "whoosh", 0.02)
ev("16", "pop", 0.1)
ev("16", "click", 0.24)
ev("16", "sweep", 0.4)
ev("16", "whoosh", 0.58)
ev("16", "ding", 0.78)
ev("17", "whoosh", 0.02)
ev("17", "pop", 0.08, 0.18)
ev("17", "buzz", 0.34)
ev("17", "thunk", 0.6)
ev("17", "sweep", 0.78)
ev("18", "whoosh", 0.02)
ev("18", "buzz", 0.14)
ev("18", "pop", 0.3)
ev("18", "sweep", 0.5)
ev("18", "thunk", 0.7)
ev("19", "whoosh", 0.02)
ev("19", "sweep", 0.08)
ev("19", "pop", 0.26, 0.4)
ev("19", "thunk", 0.62)
ev("19", "ding", 0.8)
ev("20", "whoosh", 0.02)
ev("20", "pop", *[0.08 + 0.09 * i for i in range(4)])
ev("20", "sweep", 0.5)
ev("20", "ding", 0.76)
ev("21", "sweep", 0.04)
ev("21", "pop", *[0.14 + 0.08 * i for i in range(4)])
ev("21", "ding", 0.6)
ev("21", "whoosh", 0.82)
ev("22", "whoosh", 0.02)
ev("22", "pop", 0.1)
ev("22", "thunk", 0.3)
ev("22", "sweep", 0.48)
ev("22", "pop", 0.66)
ev("22", "ding", 0.84)
ev("23", "whoosh", 0.02)
ev("23", "pop", 0.1, 0.22, 0.34)
ev("23", "thunk", 0.52)
ev("23", "sweep", 0.7)
ev("24", "whoosh", 0.02)
ev("24", "pop", 0.12)
ev("24", "click", 0.28)
ev("24", "sweep", 0.44)
ev("24", "ding", 0.7)
ev("25", "whoosh", 0.02)
ev("25", "pop", 0.06, 0.12, 0.18)
ev("25", "thunk", 0.6)
ev("26", "whoosh", 0.02)
ev("26", "pop", 0.14)
ev("26", "ding", 0.36)
ev("26", "sweep", 0.62)
ev("27", "whoosh", 0.02)
ev("27", "pop", 0.12)
ev("27", "sweep", 0.3)
ev("27", "pop", 0.44, 0.56)
ev("27", "ding", 0.7)
ev("27", "whoosh", 0.86)

# 1. rewrite D records + collect the audio plan
plan = []
shot_pos = {}
shot_len = {}
cursor = 0.0
for fname, shots, segs in SCENES:
    p = ROOT / fname
    src = p.read_text()
    m = re.search(D_RE, src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    new = {}
    for shot, seg in zip(shots, segs):
        shot_pos[shot] = cursor
        d = DUR.get(seg)
        if not d:
            sys.exit(f"missing duration for segment {seg}")
        want = max(MIN_D, d + GAP)
        if shot in MIN_QUIZ:
            want = max(want, MIN_QUIZ[shot])
        new[shot] = round(want * FPS) / FPS
        plan.append(("seg", AUDIO / f"{seg}.wav"))
        plan.append(("silence", new[shot] - d))
        shot_len[shot] = new[shot]
        cursor += new[shot]
    src = replace_record(src, "D", new)
    p.write_text(src)
    print(f"retimed {fname}: {new}")


# quiz countdown ticks + chime, resolved now that every new D is known
for qshot, (mode, val, ringlen) in RING_PLAN.items():
    if qshot not in shot_len:
        sys.exit(f"RING_PLAN references unknown shot {qshot}")
    qd = shot_len[qshot]
    qstart = val if mode == "abs" else 0.3 + (qd - 1.0) * val
    for k in range(int(ringlen)):
        evat(qshot, "tick", round(qstart + k, 3))
    evat(qshot, "chime", round(qstart + ringlen, 3))

# 2. assemble narration-real.wav (24k mono s16) with SFX mixed in
total = 0.0
mix = []
out_frames = []
cursor = 0.0
for kind, val in plan:
    if kind == "silence":
        n = int(round(val * SR))
        out_frames.append(b"\x00\x00" * n)
        cursor += val
        total += val
    else:
        w = wave.open(str(val), "rb")
        if (w.getframerate(), w.getnchannels(), w.getsampwidth()) != (SR, 1, 2):
            sys.exit(f"unexpected format in {val}: {w.getframerate()}Hz {w.getnchannels()}ch")
        frames = w.readframes(w.getnframes())
        out_frames.append(frames)
        cursor += len(frames) / 2 / SR
        total += len(frames) / 2 / SR
        w.close()

mix.append((shot_pos["27"] + 0.4, CHORD))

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

out = wave.open(str(ROOT / "narration-real.wav"), "wb")
out.setnchannels(1)
out.setsampwidth(2)
out.setframerate(SR)
out.writeframes(bytes(data))
out.close()
print(f"narration-real.wav written: {total:.3f}s")

# 3. polish: highpass + two-pass loudnorm to -14 LUFS / -1.5 dBTP
RAW = ROOT / "narration-real.wav"
LN = "I=-14:TP=-2.0:LRA=11"
probe = subprocess.run(
    ["ffmpeg", "-hide_banner", "-nostats", "-i", str(RAW),
     "-af", f"highpass=f=70,loudnorm={LN}:print_format=json", "-f", "null", "-"],
    capture_output=True, text=True)
m = re.search(r"\{[^{}]*\"input_i\"[^{}]*\}", probe.stderr)
af = f"highpass=f=70,loudnorm={LN},alimiter=limit=0.63:level=false:attack=5:release=50"
if m:
    meas = json.loads(m.group(0))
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

# 4. verify: audio duration must equal sum(D) within 0.2 s
probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                        "-of", "default=nw=1:nk=1", str(RAW)], capture_output=True, text=True)
audio_s = float(probe.stdout.strip())
dsum = 0.0
for fname, shots, _segs in SCENES:
    src = (ROOT / fname).read_text()
    m = re.search(D_RE, src)
    ds = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    dsum += sum(float(ds[s]) for s in shots)
print(f"CHECK audio={audio_s:.3f}s sum(D)={dsum:.3f}s delta={audio_s - dsum:+.3f}s")
if abs(audio_s - dsum) > 0.2:
    sys.exit("audio duration and sum(D) disagree")

# 5. encode-QA frame map: 45%/90% through every shot
jobs = []
pos = 0.0
for fname, shots, _segs in SCENES:
    src = (ROOT / fname).read_text()
    m = re.search(D_RE, src)
    ds = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    for shot in shots:
        d = float(ds[shot])
        jobs.append([shot, round(pos + 0.45 * d, 2)])
        jobs.append([shot, round(pos + 0.90 * d, 2)])
        pos += d
(ROOT / "encode-qa-jobs.json").write_text(json.dumps(jobs))
print(f"encode-qa-jobs.json written: {len(jobs)} frame probes, total {pos:.3f}s")
