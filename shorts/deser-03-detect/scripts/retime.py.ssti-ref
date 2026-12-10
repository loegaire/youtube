#!/usr/bin/env python3
"""Retime scene shot durations from real TTS durations and build the narration track.

- Reads kaggle-tts/batch-out/audio/durations.json ("001".."026" -> seconds).
- Rewrites each scene's `const D` record: D[shot] = speech + 0.3 (min 1.5) for
  VO shots, rounded to whole 30 fps frames (frame-exact retime). Timer-only
  countdown shots keep their D (ring + 0.9 settle + 0.6 caption fades).
  No-VO shots keep their placeholder D.
- Assembles narration-real.wav (24 kHz mono, KittenTTS output): seg + gap per
  VO shot, silent frames inside timer-only shots (ticks are overlaid SFX),
  and a resolving chord under the closing card.
- Mixes synthesized interface SFX (keys/clicks/whooshes/sweeps/pops/thunks/
  dings/buzzes). Event positions are FRACTIONS of the shot's real duration,
  resolved inside the plan walk (cursor advances per shot), so the mix stays
  aligned when TTS durations shift.
- Polishes: highpass 70 Hz + two-pass loudnorm to -14 LUFS / -1.5 dBTP.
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
FPS = 30
# timer-only countdown shots -> ring seconds (quizzes: 6s / 5s / 5s)
TIMER_ONLY = {"9": 6.0, "19": 5.0, "30": 5.0}

# scene file -> (ordered shot ids, segment ids per shot, None for no-VO shots)
SCENES = [
    ("src/scenes/01-hook.tsx", ["0", "1", "2"], [None, "001", "002"]),
    ("src/scenes/02-history.tsx", ["3", "4"], ["003", "004"]),
    ("src/scenes/03-engine.tsx", ["5", "6"], ["005", "006"]),
    ("src/scenes/04-quiz1.tsx", ["7", "8", "9", "10"], [None, "007", None, "008"]),
    ("src/scenes/05-traversal.tsx", ["11", "12", "13"], ["009", "010", "011"]),
    ("src/scenes/06-detect.tsx", ["14", "15", "16"], ["012", "013", "014"]),
    ("src/scenes/07-quiz2.tsx", ["17", "18", "19", "20"], [None, "015", None, "016"]),
    ("src/scenes/08-ctf.tsx", ["21", "22", "23", "24", "25"], ["017", "018", "019", "020", "021"]),
    ("src/scenes/09-checklist.tsx", ["26", "27"], ["022", "023"]),
    ("src/scenes/10-outro.tsx", ["28", "29", "30", "31", "32"], [None, "024", None, "025", "026"]),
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

# --- interface SFX (synthesized): keys, clicks, whooshes, sweeps, pops... ---
import random as _random
_RNG = _random.Random(20261202)


def synth_key():
    """One keystroke: 14ms decaying noise click."""
    n = int(0.014 * SR)
    return [0.095 * math.exp(-i / (n * 0.35)) * _RNG.uniform(-1, 1) for i in range(n)]


def synth_click():
    """UI click: 30ms ping with transient."""
    n = int(0.03 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t / 0.006)
        buf.append(0.10 * env * (0.6 * math.sin(2 * math.pi * 1900 * t) + 0.4 * _RNG.uniform(-1, 1)))
    return buf


def synth_whoosh():
    """0.4s filtered-noise sweep with an amplitude hump (panes/camera moves)."""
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
    """0.6s softer rising sweep (zooms, wipes, morphs)."""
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
    """50ms rising blip (small elements appearing)."""
    n = int(0.05 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        f = 500 + 800 * (t / 0.05)
        buf.append(0.085 * math.exp(-t / 0.02) * math.sin(2 * math.pi * f * t))
    return buf


def synth_thunk():
    """90ms low knock (stamps, heavy elements landing)."""
    n = int(0.09 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        env = math.exp(-t / 0.03)
        buf.append(0.12 * env * (math.sin(2 * math.pi * 140 * t) + 0.5 * math.sin(2 * math.pi * 85 * t)) / 1.5)
    return buf


def synth_buzz():
    """0.22s low buzz (errors: broken payloads, stripped input)."""
    n = int(0.22 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.01) * math.exp(-t / 0.12)
        buf.append(0.08 * env * (math.sin(2 * math.pi * 210 * t) + 0.4 * math.sin(2 * math.pi * 630 * t)) / 1.4)
    return buf


def synth_ding():
    """0.4s two-tone chime (checkmarks, flags, light-ups)."""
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
}

# per-shot interface SFX events: shot id -> [(kind, fraction-of-D)]
# resolved to seconds against the shot's REAL duration in the plan walk
SFX_EVENTS = {}


def ev(shot, kind, *fracs):
    SFX_EVENTS.setdefault(shot, []).extend((kind, f) for f in fracs)


def keys(shot, f0, f1, n):
    """n keystrokes evenly spread between fractions f0..f1 (typing windows)."""
    SFX_EVENTS.setdefault(shot, []).extend(("key", f0 + (f1 - f0) * i / max(1, n - 1)) for i in range(n))


# shot 0 — title card
ev("0", "pop", 0.15)
ev("0", "sweep", 0.3)
ev("0", "whoosh", 0.42)
ev("0", "sweep", 0.8)
# shot 1 — form demo: hold to 35%, type, press, 49, push
keys("1", 0.352, 0.383, 7)
ev("1", "click", 0.4)
ev("1", "pop", 0.43)
ev("1", "whoosh", 0.46)
ev("1", "pop", 0.52)
# shot 2 — 49 close-up + name it
ev("2", "sweep", 0.06)
ev("2", "pop", 0.1)
ev("2", "whoosh", 0.42)
ev("2", "thunk", 0.48)
ev("2", "pop", 0.52, 0.55, 0.58)
ev("2", "sweep", 0.64)
# shot 3 — before panel: highlight cycles, pain chip, pull
ev("3", "whoosh", 0.02)
ev("3", "pop", 0.05, 0.08, 0.11)
ev("3", "sweep", 0.17, 0.29, 0.41, 0.53)
ev("3", "thunk", 0.8)
ev("3", "sweep", 0.88)
# shot 4 — after panel: arrow, chips at marks, split
ev("4", "whoosh", 0.02)
ev("4", "pop", 0.06, 0.09)
ev("4", "sweep", 0.12)
ev("4", "pop", 0.16, 0.18)
ev("4", "pop", 0.15, 0.25, 0.35, 0.45, 0.56, 0.66)
ev("4", "whoosh", 0.71)
ev("4", "pop", 0.89)
ev("4", "sweep", 0.93)
# shot 5 — five-stage pipeline
ev("5", "pop", 0.08)
ev("5", "whoosh", 0.22, 0.36)
ev("5", "pop", 0.47)
ev("5", "sweep", 0.5)
ev("5", "whoosh", 0.68, 0.8)
ev("5", "sweep", 0.9)
# shot 6 — mini language + attacker writes
ev("6", "sweep", 0.03)
ev("6", "pop", 0.2)
ev("6", "whoosh", 0.6)
ev("6", "thunk", 0.68)
ev("6", "sweep", 0.75)
# shots 7-10 — quiz 1
ev("7", "whoosh", 0.15)
ev("7", "sweep", 0.4)
ev("8", "pop", 0.05, 0.09, 0.13, 0.17)
ev("8", "whoosh", 0.35)
# shot 9: ticks + chime from the timer plan
ev("10", "whoosh", 0.05)
ev("10", "pop", 0.3)
ev("10", "thunk", 0.38)
# shots 11-13 — object traversal
ev("11", "whoosh", 0.02)
ev("11", "pop", 0.12)
ev("11", "thunk", 0.16)
ev("11", "pop", 0.36, 0.39)
ev("11", "thunk", 0.42)
ev("11", "pop", 0.6, 0.63, 0.66)
ev("11", "thunk", 0.7)
ev("11", "pop", 0.8, 0.83, 0.86)
ev("11", "thunk", 0.9)
ev("12", "sweep", 0.04)
ev("12", "pop", 0.3, 0.33, 0.36, 0.39)
ev("12", "thunk", 0.42)
ev("12", "whoosh", 0.5)
ev("12", "pop", *[0.55 + 0.03 * i for i in range(8)])
ev("13", "thunk", 0.1)
ev("13", "whoosh", 0.25)
ev("13", "sweep", 0.35)
ev("13", "ding", 0.42)
# shots 14-16 — Kettle methodology
ev("14", "sweep", 0.05)
ev("14", "whoosh", 0.18)
ev("14", "pop", 0.64, 0.67)
ev("14", "sweep", 0.7)
ev("15", "whoosh", 0.06)
ev("15", "pop", 0.15)
ev("15", "sweep", 0.3)
ev("15", "sweep", 0.55)
ev("16", "whoosh", 0.06)
ev("16", "pop", 0.2)
ev("16", "thunk", 0.5)
ev("16", "ding", 0.55)
ev("16", "sweep", 0.7)
# shots 17-20 — quiz 2
ev("17", "whoosh", 0.15)
ev("17", "sweep", 0.4)
ev("18", "pop", 0.05, 0.1, 0.15)
ev("18", "whoosh", 0.35)
# shot 19: ticks + chime from the timer plan
ev("20", "whoosh", 0.08)
ev("20", "pop", 0.35)
# shots 21-25 — picoCTF walkthrough
ev("21", "whoosh", 0.03)
ev("21", "sweep", 0.06)
keys("21", 0.302, 0.333, 7)
ev("21", "click", 0.35)
ev("21", "pop", 0.4)
ev("21", "sweep", 0.45)
ev("21", "pop", 0.79)
ev("22", "whoosh", 0.02)
ev("22", "pop", 0.11, 0.35, 0.59, 0.81)
ev("22", "thunk", 0.13, 0.37, 0.61, 0.83)
ev("23", "pop", 0.09, 0.31, 0.51)
ev("23", "thunk", 0.11, 0.33, 0.53)
ev("23", "whoosh", 0.73)
ev("23", "ding", 0.78)
ev("24", "whoosh", 0.06)
ev("24", "pop", 0.32)
ev("24", "click", 0.36, 0.38, 0.4, 0.42)
ev("24", "thunk", 0.5)
ev("24", "sweep", 0.6)
ev("25", "whoosh", 0.06)
ev("25", "pop", *[0.12 + 0.08 * i for i in range(6)])
ev("25", "whoosh", 0.7)
ev("25", "ding", 0.75)
ev("25", "sweep", 0.85)
# shots 26-27 — checklist
ev("26", "whoosh", 0.02)
ev("26", "sweep", 0.05)
ev("26", "thunk", 0.22)
ev("26", "whoosh", 0.28)
ev("26", "thunk", 0.42)
ev("26", "sweep", 0.9)
ev("27", "whoosh", 0.05)
ev("27", "thunk", 0.45)
ev("27", "sweep", 0.5)
ev("27", "thunk", 0.8)
ev("27", "sweep", 0.88)
# shots 28-32 — quiz 3 + closing
ev("28", "whoosh", 0.2)
ev("28", "sweep", 0.5)
ev("29", "pop", 0.07, 0.15)
ev("29", "whoosh", 0.4)
# shot 30: ticks + chime from the timer plan
ev("31", "whoosh", 0.08)
ev("31", "pop", 0.3)
ev("31", "thunk", 0.4)
ev("32", "sweep", 0.05)
ev("32", "pop", 0.12, 0.25)
ev("32", "sweep", 0.35)

# 1. rewrite D records + collect the audio plan
plan = []  # (kind, value) where kind = 'silence' | 'seg' | 'ticks' | 'chime'
shot_pos = {}   # shot id -> plan time when its span starts
shot_len = {}   # shot id -> real D (for fraction-resolved SFX)
cursor = 0.0
for fname, shots, segs in SCENES:
    p = ROOT / fname
    src = p.read_text()
    m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    old = dict(re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1)))
    new = {}
    for shot, seg in zip(shots, segs):
        shot_pos[shot] = cursor
        if shot in TIMER_ONLY:
            timer_s = TIMER_ONLY[shot]
            new[shot] = float(old[shot])
            if abs(new[shot] - (timer_s + TIMER_TAIL + 0.6)) > 0.01:
                sys.exit(f"timer shot {shot}: D={new[shot]} != {timer_s}+{TIMER_TAIL}+0.6")
            # ring starts after the 0.3s caption fade; trailing silence absorbs
            # the settle tail + the closing caption fade, keeping the plan sum = D
            plan.append(("silence", 0.3))
            plan.append(("ticks", timer_s))
            plan.append(("chime", 0.0))
            plan.append(("silence", new[shot] - 0.3 - timer_s))
            shot_len[shot] = new[shot]
            cursor += new[shot]
            continue
        if seg is None:
            new[shot] = float(old[shot])
            plan.append(("silence", new[shot]))
            shot_len[shot] = new[shot]
            cursor += new[shot]
            continue
        d = DUR.get(seg)
        if not d:
            sys.exit(f"missing duration for segment {seg}")
        # frame-exact: round the shot to whole 30fps frames so the rendered
        # timeline (ceil per shot) matches the audio plan exactly
        new[shot] = round(max(MIN_D, d + GAP) * FPS) / FPS
        plan.append(("seg", AUDIO / f"{seg}.wav"))
        plan.append(("silence", new[shot] - d))
        shot_len[shot] = new[shot]
        cursor += new[shot]
    src = replace_record(src, "D", new)
    p.write_text(src)
    print(f"retimed {fname}: {new}")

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
        # one tick at each countdown second, then the chime at the end;
        # the span itself is SILENCE FRAMES (ticks are overlaid as SFX) so the
        # frame stream stays in sync with the timeline bookkeeping
        for k in range(int(val)):
            mix.append((cursor + k, TICK))
        out_frames.append(b"\x00\x00" * int(round(val * SR)))
        cursor += val
        total += val
    elif kind == "chime":
        mix.append((cursor, CHIME))

chord_at = seg_offsets.get(str(AUDIO / f"{end_card_seg}.wav"))
if chord_at is not None:
    mix.append((chord_at, CHORD))

# interface SFX events — fractions resolved against each shot's real D,
# positioned by the cursor that advanced inside the plan walk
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

# 4. write the encode-QA frame map: 45%/90% through every shot (from the NEW D)
jobs = []
pos = 0.0
for fname, shots, segs in SCENES:
    src = (ROOT / fname).read_text()
    m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", src)
    if not m:
        sys.exit(f"D record not found in {fname}")
    ds = [float(v) for _, v in re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1))]
    for shot_id, d in zip(shots, ds):
        jobs.append([shot_id, round(pos + 0.45 * d, 2)])
        jobs.append([shot_id, round(pos + 0.90 * d, 2)])
        pos += d
(ROOT / "encode-qa-jobs.json").write_text(json.dumps(jobs))
print(f"encode-qa-jobs.json written: {len(jobs)} frame probes")
