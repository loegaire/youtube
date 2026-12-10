#!/usr/bin/env python3
"""Retime web-cache scene shot durations from real TTS durations + build narration.

- Reads kaggle-tts/batch-out/audio/durations.json ("001".."038" -> seconds).
- Rewrites each scene's `const D` record: D[shot] = speech + 0.3 (min 1.5),
  rounded to whole 30 fps frames. Quiz shots get a ring AFTER the question
  speech: D = speech + 0.3 + ring + 0.9, so the countdown always lines up.
- Assembles narration-real.wav (24 kHz mono, KittenTTS output) and mixes
  synthesized interface SFX (keys/clicks/whooshes/sweeps/pops/thunks/dings/
  buzzes) at fractions of each shot's real duration, plus countdown ticks and
  the closing chord.
- Polishes: highpass 70 Hz + two-pass loudnorm to -14 LUFS / -2.0 dBTP.
- Verifies audio duration == sum(D); writes encode-qa-jobs.json.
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
TAIL = 0.9
SR = 24000
FPS = 30
# quiz shots: ring seconds after the question speech
RING_AFTER = {"12": 5, "25": 5, "36": 3}

# scene file -> (ordered shot ids, segment ids per shot; None = no VO)
SCENES = [
    ("src/scenes/01-hook.tsx", ["0", "1", "2", "3"], [None, "001", "002", "003"]),
    ("src/scenes/02-cache.tsx", ["4", "5", "6", "7"], ["004", "005", "006", "007"]),
    ("src/scenes/03-keys.tsx", ["8", "9", "10", "11"], ["008", "009", "010", "011"]),
    ("src/scenes/04-quiz1.tsx", ["12", "13"], ["012", "013"]),
    ("src/scenes/05-poison.tsx", ["14", "15", "16"], ["014", "015", "016"]),
    ("src/scenes/06-attack.tsx", ["17", "18", "19", "20", "21"], ["017", "018", "019", "020", "021"]),
    ("src/scenes/07-test.tsx", ["22", "23", "24"], ["022", "023", "024"]),
    ("src/scenes/08-quiz2.tsx", ["25", "26"], ["025", "026"]),
    ("src/scenes/09-forms.tsx", ["27", "28", "29"], ["027", "028", "029"]),
    ("src/scenes/10-impact.tsx", ["30", "31"], ["030", "031"]),
    ("src/scenes/11-defense.tsx", ["32", "33", "34", "35"], ["032", "033", "034", "035"]),
    ("src/scenes/12-recap.tsx", ["36", "37", "38"], ["036", "037", "038"]),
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

SFX_EVENTS = {}


def ev(shot, kind, *fracs):
    SFX_EVENTS.setdefault(shot, []).extend((kind, f) for f in fracs)


def keys(shot, f0, f1, n):
    SFX_EVENTS.setdefault(shot, []).extend(("key", f0 + (f1 - f0) * i / max(1, n - 1)) for i in range(n))


# shot 0 title card
ev("0", "sweep", 0.16)
ev("0", "pop", 0.22, 0.36)
ev("0", "whoosh", 0.62)
# 1 attacker request
ev("1", "whoosh", 0.06)
ev("1", "pop", 0.16)
ev("1", "whoosh", 0.34)
ev("1", "click", 0.52)
ev("1", "ding", 0.82)
# 2 poisoned copies
ev("2", "pop", 0.10, 0.22, 0.34)
ev("2", "click", 0.46, 0.62, 0.78)
ev("2", "buzz", 0.88)
# 3 title reveal
ev("3", "thunk", 0.05)
ev("3", "whoosh", 0.28)
ev("3", "sweep", 0.52)
ev("3", "pop", 0.7)
# 4 three boxes
ev("4", "whoosh", 0.05)
ev("4", "pop", 0.18, 0.32, 0.48)
ev("4", "click", 0.62)
ev("4", "whoosh", 0.76)
# 5 miss / store
ev("5", "click", 0.08)
ev("5", "whoosh", 0.22)
ev("5", "pop", 0.4)
ev("5", "thunk", 0.56)
ev("5", "pop", 0.72)
# 6 hit
ev("6", "whoosh", 0.08)
ev("6", "click", 0.28)
ev("6", "pop", 0.44)
ev("6", "ding", 0.58)
# 7 max-age
ev("7", "whoosh", 0.05)
ev("7", "click", 0.2)
ev("7", "buzz", 0.82)
ev("7", "pop", 0.9)
# 8 request types
keys("8", 0.1, 0.55, 26)
ev("8", "pop", 0.62)
# 9 key lift
ev("9", "whoosh", 0.05)
ev("9", "pop", 0.2, 0.42, 0.66)
ev("9", "ding", 0.82)
# 10 unkeyed
ev("10", "whoosh", 0.05)
ev("10", "thunk", 0.16)
ev("10", "pop", 0.42, 0.62)
ev("10", "buzz", 0.82)
# 11 same key
ev("11", "whoosh", 0.05)
ev("11", "pop", 0.24, 0.42)
ev("11", "ding", 0.6)
ev("11", "sweep", 0.78)
# 12 quiz 1
ev("12", "thunk", 0.06)
ev("12", "pop", 0.12, 0.16, 0.2)
# 13 answer 1
ev("13", "ding", 0.08)
ev("13", "thunk", 0.24)
ev("13", "pop", 0.46, 0.62)
ev("13", "buzz", 0.82)
# 14 harmful copy
ev("14", "thunk", 0.05)
ev("14", "pop", 0.2, 0.32)
ev("14", "buzz", 0.5)
# 15 two circles
ev("15", "whoosh", 0.05)
ev("15", "pop", 0.16)
ev("15", "sweep", 0.5)
# 16 overlap
ev("16", "whoosh", 0.05)
ev("16", "sweep", 0.24)
ev("16", "thunk", 0.55)
ev("16", "ding", 0.72)
# 17 template types
keys("17", 0.08, 0.4, 24)
ev("17", "sweep", 0.5)
ev("17", "pop", 0.62)
# 18 attacker request
keys("18", 0.06, 0.34, 22)
ev("18", "whoosh", 0.44)
ev("18", "thunk", 0.58)
ev("18", "buzz", 0.78)
# 19 response
keys("19", 0.06, 0.36, 24)
ev("19", "thunk", 0.46)
ev("19", "ding", 0.6)
ev("19", "pop", 0.78)
# 20 stored under key
keys("20", 0.06, 0.3, 18)
ev("20", "whoosh", 0.4)
ev("20", "thunk", 0.55)
ev("20", "buzz", 0.74)
# 21 victim hit
ev("21", "click", 0.1)
ev("21", "whoosh", 0.28)
ev("21", "ding", 0.48)
ev("21", "pop", 0.68)
# 22 probe reflect
keys("22", 0.08, 0.42, 24)
ev("22", "click", 0.5)
ev("22", "ding", 0.66)
ev("22", "pop", 0.8)
# 23 network panel
ev("23", "click", 0.1)
ev("23", "pop", 0.3)
ev("23", "ding", 0.55)
# 24 cache buster
ev("24", "whoosh", 0.05)
ev("24", "pop", 0.24, 0.44)
ev("24", "ding", 0.62)
ev("24", "sweep", 0.8)
# 25 quiz 2
ev("25", "thunk", 0.06)
ev("25", "pop", 0.12, 0.16, 0.2)
# 26 answer 2
ev("26", "ding", 0.06)
ev("26", "thunk", 0.2)
ev("26", "pop", 0.44)
ev("26", "buzz", 0.8)
# 27 overflow
ev("27", "whoosh", 0.05)
ev("27", "buzz", 0.45)
ev("27", "sweep", 0.7)
# 28 two responses
ev("28", "whoosh", 0.05)
ev("28", "pop", 0.2, 0.4)
ev("28", "thunk", 0.6)
ev("28", "buzz", 0.8)
# 29 raw data
ev("29", "whoosh", 0.1)
ev("29", "buzz", 0.4)
ev("29", "sweep", 0.66)
# 30 impact labels
ev("30", "pop", 0.14, 0.34, 0.54)
ev("30", "ding", 0.78)
# 31 poisoning vs deception
ev("31", "whoosh", 0.05)
ev("31", "pop", 0.22)
ev("31", "ding", 0.44)
ev("31", "sweep", 0.7)
# 32 private
ev("32", "whoosh", 0.05)
ev("32", "pop", 0.24)
ev("32", "ding", 0.6)
# 33 nginx
keys("33", 0.08, 0.42, 24)
ev("33", "thunk", 0.5)
ev("33", "ding", 0.72)
# 34 vary
keys("34", 0.06, 0.26, 16)
ev("34", "whoosh", 0.36)
ev("34", "pop", 0.55)
ev("34", "ding", 0.76)
# 35 errors
ev("35", "whoosh", 0.05)
ev("35", "buzz", 0.2)
ev("35", "thunk", 0.5)
ev("35", "ding", 0.7)
# 36 final quiz
ev("36", "thunk", 0.06)
ev("36", "pop", 0.12, 0.18, 0.24)
# 37 final answer
ev("37", "ding", 0.08)
ev("37", "thunk", 0.22)
ev("37", "pop", 0.5)
# 38 recap
ev("38", "whoosh", 0.05)
ev("38", "pop", 0.14, 0.26, 0.38)
ev("38", "ding", 0.6)
ev("38", "sweep", 0.8)

# 1. rewrite D records + collect the audio plan
plan = []  # ("silence", s) | ("seg", path) | ("ring", seconds)
shot_pos = {}
shot_len = {}
cursor = 0.0
for fname, shots, segs in SCENES:
    p = ROOT / fname
    src = p.read_text()
    m = re.search(D_RE, src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    old = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    new = {}
    for shot, seg in zip(shots, segs):
        shot_pos[shot] = cursor
        if seg is None:
            if shot not in old:
                sys.exit(f"non-VO shot {shot} missing from D record in {fname}")
            new[shot] = float(old[shot])
            plan.append(("silence", new[shot]))
            shot_len[shot] = new[shot]
            cursor += new[shot]
            continue
        d = DUR.get(seg)
        if not d:
            sys.exit(f"missing duration for segment {seg}")
        if shot in RING_AFTER:
            ring = RING_AFTER[shot]
            want = d + GAP + ring + TAIL
            new[shot] = round(want * FPS) / FPS
            plan.append(("seg", AUDIO / f"{seg}.wav"))
            plan.append(("ring", ring))
        else:
            new[shot] = round(max(MIN_D, d + GAP) * FPS) / FPS
            plan.append(("seg", AUDIO / f"{seg}.wav"))
            plan.append(("silence", new[shot] - d))
        shot_len[shot] = new[shot]
        cursor += new[shot]
    src = replace_record(src, "D", new)
    p.write_text(src)
    print(f"retimed {fname}: {new}")

# 2. assemble narration-real.wav (24k mono s16) with SFX mixed in
total = 0.0
mix = []  # (start_sec, samples)
out_frames = []
cursor = 0.0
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
        cursor += len(frames) / 2 / SR
        total += len(frames) / 2 / SR
        w.close()
    elif kind == "ring":
        # ring starts 0.3 s after the speech; ticks every second, chime at the
        # end. The span includes the 0.3 s speech gap so the plan sums to D.
        for k in range(val):
            mix.append((cursor + GAP + k, TICK))
        mix.append((cursor + GAP + val, CHIME))
        span = GAP + val + TAIL
        out_frames.append(b"\x00\x00" * int(round(span * SR)))
        cursor += span
        total += span

# closing chord under the final recap card
chord_at = shot_pos.get("38")
if chord_at is not None:
    mix.append((chord_at + 0.5, CHORD))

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

# 3. polish: highpass + two-pass loudnorm to -14 LUFS / -2.0 dBTP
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

# exact-length gate: per-segment durations are rounded to ms, so the assembled
# plan can drift a few ms from sum(D); trim/pad to the frame-exact sum.
_dsum = 0.0
for _fname, _shots, _segs in SCENES:
    _src = (ROOT / _fname).read_text()
    _m = re.search(D_RE, _src)
    _ds = dict(re.findall(r'"(\d+)":\s*([\d.]+)', _m.group(1)))
    _dsum += sum(float(_ds[_s]) for _s in _shots)
w = wave.open(str(RAW), "rb")
frames = w.readframes(w.getnframes())
w.close()
want = int(round(_dsum * SR)) * 2
if len(frames) < want:
    frames += b"\x00\x00" * ((want - len(frames)) // 2)
else:
    frames = frames[:want]
w = wave.open(str(RAW), "wb")
w.setnchannels(1)
w.setsampwidth(2)
w.setframerate(SR)
w.writeframes(frames)
w.close()
print("polished: highpass 70 Hz + loudnorm -14 LUFS / -2.0 dBTP (exact length)")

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
