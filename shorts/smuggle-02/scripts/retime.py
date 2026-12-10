#!/usr/bin/env python3
"""Retime HTTP-request-smuggling scene shot durations from real TTS durations + build narration.

- Reads kaggle-tts/batch-out/audio/durations.json ("001".."040" -> seconds).
- Rewrites each scene's `const D` record: D[shot] = speech + 0.3 (min 1.5) for
  VO shots, rounded to whole 30 fps frames (frame-exact retime). Non-VO shots
  (the silent title card) keep their D. Quiz shots keep a minimum hold so the
  countdown ring + verdict always fit (MIN_QUIZ).
- Assembles narration-real.wav (24 kHz mono, KittenTTS output): seg + trailing
  silence per shot. Quiz countdown ticks + the closing chord are overlaid as SFX.
- Mixes synthesized interface SFX (keys/clicks/whooshes/sweeps/pops/thunks/
  dings/buzzes). Event positions are FRACTIONS of the shot's real duration,
  resolved inside the plan walk (cursor advances per shot), so the mix stays
  aligned when TTS durations shift.
- Polishes: highpass 70 Hz + two-pass loudnorm to -14 LUFS / -2.0 dBTP.
- Verifies: audio duration must equal sum(D) within 0.2 s.
- Writes encode-qa-jobs.json: 45%/90% frame probes for every shot.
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
# quiz shots: (min hold seconds, tick start, ring seconds)
QUIZ = {
    "10": (9.6, 2.4, 5),
    "17": (9.6, 2.4, 5),
    "22": (9.6, 2.4, 5),
    "37": (6.4, 1.6, 3),
    "38": (6.4, 1.6, 3),
    "39": (5.8, 1.4, 3),
}

# scene file -> (ordered shot ids, segment ids per shot; None = no VO)
SCENES = [
    ("src/scenes/01-hook.tsx", ["0", "1", "2", "3"], [None, "001", "002", "003"]),
    ("src/scenes/02-pipeline.tsx", ["4", "5", "6"], ["004", "005", "006"]),
    ("src/scenes/03-body-end.tsx", ["7", "8", "9", "10", "11"], ["007", "008", "009", "010", "011"]),
    ("src/scenes/04-desync.tsx", ["12", "13"], ["012", "013"]),
    ("src/scenes/05-clte.tsx", ["14", "15", "16", "17", "18"], ["014", "015", "016", "017", "018"]),
    ("src/scenes/06-tecl.tsx", ["19", "20", "21", "22", "23"], ["019", "020", "021", "022", "023"]),
    ("src/scenes/07-tete.tsx", ["24", "25"], ["024", "025"]),
    ("src/scenes/08-bypass.tsx", ["26", "27", "28", "29"], ["026", "027", "028", "029"]),
    ("src/scenes/09-h2.tsx", ["30", "31", "32"], ["030", "031", "032"]),
    ("src/scenes/10-defense.tsx", ["33", "34", "35", "36"], ["033", "034", "035", "036"]),
    ("src/scenes/11-recap.tsx", ["37", "38", "39", "40"], ["037", "038", "039", "040"]),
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


# shot 0: title card (silent) — underline pulse + whoosh
ev("0", "sweep", 0.18)
ev("0", "pop", 0.24, 0.4)
ev("0", "whoosh", 0.62)
# shot 1: users slide in, envelopes fly
ev("1", "whoosh", 0.08)
ev("1", "pop", 0.14, 0.2)
ev("1", "whoosh", 0.4)
ev("1", "whoosh", 0.68)
ev("1", "click", 0.84)
# shot 2: split, halves fly, stick
ev("2", "sweep", 0.06)
ev("2", "whoosh", 0.16, 0.32)
ev("2", "pop", 0.56)
ev("2", "thunk", 0.68)
# shot 3: pulse + title reveal
ev("3", "thunk", 0.06)
ev("3", "whoosh", 0.16)
ev("3", "ding", 0.24)
# shot 4: boxes land, tags appear
ev("4", "whoosh", 0.05)
ev("4", "pop", 0.12, 0.2)
ev("4", "sweep", 0.36)
ev("4", "pop", 0.44, 0.5, 0.56)
# shot 5: envelopes enter the pipe
ev("5", "whoosh", 0.06)
ev("5", "pop", 0.12, 0.2, 0.28)
ev("5", "sweep", 0.55)
# shot 6: bytes stream in, dividers blink
ev("6", "sweep", 0.04)
ev("6", "pop", *[0.1 + 0.028 * i for i in range(14)])
ev("6", "click", 0.56)
ev("6", "thunk", 0.78)
ev("6", "ding", 0.86)
# shot 7: code types, counter ticks
keys("7", 0.1, 0.3, 12)
ev("7", "key", *[0.36 + 0.028 * i for i in range(8)])
ev("7", "ding", 0.62)
ev("7", "sweep", 0.8)
# shot 8: panel slides, highlights walk
ev("8", "whoosh", 0.05)
keys("8", 0.12, 0.3, 10)
ev("8", "pop", 0.42, 0.6, 0.76)
# shot 9: merged request, rfc chip
ev("9", "sweep", 0.05)
ev("9", "thunk", 0.14)
ev("9", "pop", 0.46, 0.78)
# shot 10: quiz 1 — card, options, ring ticks, reveal
ev("10", "thunk", 0.06)
ev("10", "pop", 0.14, 0.2, 0.26)
# shot 11: answer
ev("11", "ding", 0.12)
ev("11", "thunk", 0.2)
ev("11", "pop", 0.5, 0.62)
# shot 12: strip cells, markers land
ev("12", "sweep", 0.04)
ev("12", "pop", *[0.09 + 0.02 * i for i in range(22)])
ev("12", "thunk", 0.44)
ev("12", "thunk", 0.55)
ev("12", "pop", 0.68, 0.85)
# shot 13: detach, attach, variants
ev("13", "whoosh", 0.08)
ev("13", "whoosh", 0.32)
ev("13", "thunk", 0.42)
ev("13", "ding", 0.6)
ev("13", "pop", 0.72, 0.8, 0.88)
# shot 14: code types in
keys("14", 0.12, 0.52, 30)
ev("14", "whoosh", 0.06)
ev("14", "pop", 0.6, 0.68)
# shot 15: counter ticks, forward
ev("15", "whoosh", 0.05)
ev("15", "key", *[0.18 + 0.05 * i for i in range(4)])
ev("15", "whoosh", 0.66)
ev("15", "ding", 0.78)
# shot 16: back-end stops, G waits
ev("16", "sweep", 0.05)
ev("16", "thunk", 0.2)
ev("16", "buzz", 0.56)
ev("16", "pop", 0.62)
# shot 17: quiz 2
ev("17", "thunk", 0.06)
ev("17", "pop", 0.14)
# shot 18: G slides, GPOST, error, note
ev("18", "whoosh", 0.06)
ev("18", "whoosh", 0.2)
ev("18", "thunk", 0.32)
ev("18", "buzz", 0.55)
ev("18", "whoosh", 0.6)
ev("18", "pop", 0.84)
# shot 19: code types, tags swap
keys("19", 0.1, 0.5, 26)
ev("19", "click", 0.64)
ev("19", "pop", 0.68, 0.74)
# shot 20: 92-byte bracket, zero chunk
ev("20", "whoosh", 0.04)
ev("20", "sweep", 0.2)
ev("20", "pop", 0.4, 0.66)
ev("20", "ding", 0.78)
# shot 21: back-end trusts CL: 4
ev("21", "whoosh", 0.04)
ev("21", "thunk", 0.3)
ev("21", "pop", 0.6)
ev("21", "buzz", 0.72)
# shot 22: quiz 3
ev("22", "thunk", 0.06)
ev("22", "pop", 0.14, 0.2, 0.26)
# shot 23: option 2, stolen bytes
ev("23", "ding", 0.1)
ev("23", "whoosh", 0.44)
ev("23", "pop", 0.62, 0.72)
# shot 24: both agree
ev("24", "whoosh", 0.05)
ev("24", "ding", 0.2, 0.28)
ev("24", "sweep", 0.5)
# shot 25: disguises land, verdicts, fallback
ev("25", "whoosh", 0.05)
ev("25", "pop", 0.14)
ev("25", "click", 0.36)
ev("25", "pop", 0.52)
ev("25", "thunk", 0.78)
ev("25", "buzz", 0.84)
# shot 26: rule + bounce
ev("26", "whoosh", 0.05)
ev("26", "thunk", 0.12)
ev("26", "whoosh", 0.4)
ev("26", "buzz", 0.55)
ev("26", "pop", 0.75)
# shot 27: code types, rule ok
keys("27", 0.1, 0.45, 24)
ev("27", "ding", 0.55)
ev("27", "pop", 0.68)
# shot 28: second request, swallow
ev("28", "whoosh", 0.05)
ev("28", "whoosh", 0.3)
ev("28", "sweep", 0.5)
ev("28", "ding", 0.72)
# shot 29: page + stamps
ev("29", "whoosh", 0.05)
ev("29", "thunk", 0.38, 0.46, 0.54, 0.62)
ev("29", "pop", 0.8)
# shot 30: frames ride
ev("30", "whoosh", 0.05)
ev("30", "pop", 0.2, 0.28, 0.36)
ev("30", "sweep", 0.55)
# shot 31: rebuild as text
ev("31", "whoosh", 0.05)
keys("31", 0.16, 0.3, 12)
ev("31", "pop", 0.55)
ev("31", "thunk", 0.8)
# shot 32: detach, H2.CL
ev("32", "whoosh", 0.05)
ev("32", "sweep", 0.2)
ev("32", "pop", 0.36)
ev("32", "thunk", 0.6)
# shot 33: probe types, timer runs
keys("33", 0.08, 0.4, 22)
ev("33", "pop", 0.44)
ev("33", "key", *[0.56 + 0.014 * i for i in range(10)])
ev("33", "ding", 0.86)
# shot 34: tool + notice
ev("34", "whoosh", 0.05)
ev("34", "thunk", 0.12)
ev("34", "thunk", 0.52)
ev("34", "buzz", 0.6)
# shot 35: checklist rows
ev("35", "whoosh", 0.05)
ev("35", "pop", 0.35)
ev("35", "ding", 0.5, 0.62)
# shot 36: rows + caveat
ev("36", "whoosh", 0.05)
ev("36", "ding", 0.2, 0.4, 0.6)
ev("36", "sweep", 0.8)
# shot 37-39: recap cards (ticks via SFX_AT)
ev("37", "thunk", 0.05)
ev("37", "ding", 0.72)
ev("38", "thunk", 0.05)
ev("38", "ding", 0.74)
ev("39", "thunk", 0.05)
ev("39", "buzz", 0.76)
# shot 40: summary strip + end card
ev("40", "whoosh", 0.04)
ev("40", "pop", 0.1, 0.2, 0.3)
ev("40", "sweep", 0.5)
ev("40", "ding", 0.62)

for q, (_hold, tick_at, ring_s) in QUIZ.items():
    evat(q, "tick", *[tick_at + i for i in range(ring_s)])
    evat(q, "chime", tick_at + ring_s)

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
        want = max(MIN_D, d + GAP)
        if shot in QUIZ:
            want = max(want, QUIZ[shot][0])
        new[shot] = round(want * FPS) / FPS
        plan.append(("seg", AUDIO / f"{seg}.wav"))
        plan.append(("silence", new[shot] - d))
        shot_len[shot] = new[shot]
        cursor += new[shot]
    src = replace_record(src, "D", new)
    p.write_text(src)
    print(f"retimed {fname}: {new}")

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

# closing chord under the final summary card
chord_at = shot_pos.get("40")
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
for shot, events in SFX_AT.items():
    base = shot_pos.get(shot)
    if base is None:
        sys.exit(f"SFX_AT events reference unknown shot {shot}")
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
