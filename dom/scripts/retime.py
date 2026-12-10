#!/usr/bin/env python3
"""Retime scene shot durations from real TTS durations and build the narration track.

- Reads kaggle-tts/batch-out/audio/durations.json ("001".."027" -> seconds).
- Rewrites each scene's `const D` record: D[shot] = speech + 0.3 (min 1.5) for
  VO shots. Timer-only countdown shots keep their D (6s ring + 0.9s settle
  + 0.6s caption fades = 7.5). Non-VO shots (typing, transition) keep their D.
- Assembles narration-real.wav (24 kHz mono, KittenTTS output): seg + 0.3s gap
  per VO shot, per-quiz countdown silence inside timer-only shots, and mixes
  house SFX: soft ticks during each countdown, a chime at its end, and a
  resolving chord under the closing map.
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
# timer-only countdown shots -> ring seconds (script: all four quizzes 6s)
TIMER_ONLY = {"12": 6.0, "19": 6.0, "26": 6.0, "30": 6.0}

# scene file -> (ordered shot ids, segment ids per shot, None for no-VO shots)
SCENES = [
    ("src/scenes/01-hash.tsx", ["0", "1", "2", "3"], [None, "001", "002", "003"]),
    ("src/scenes/02-dom.tsx", ["4", "5", "6", "7"], ["004", None, "005", "006"]),
    ("src/scenes/03-model.tsx",
     ["8", "9", "10", "11", "12", "13"],
     ["007", "008", "009", "010", None, "011"]),
    ("src/scenes/04-paths.tsx", ["14", "15", "16", "17"], ["012", "013", "014", "015"]),
    ("src/scenes/05-quiz2.tsx", ["18", "19", "20"], ["016", None, "017"]),
    ("src/scenes/06-checks.tsx",
     ["21", "22", "23", "24", "25", "26", "27", "28"],
     ["018", "019", "020", "021", "022", None, "023", "024"]),
    ("src/scenes/07-audit.tsx", ["29", "30", "31"], ["025", None, "026"]),
    ("src/scenes/08-map.tsx", ["32"], ["027"]),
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

# --- interface SFX (synthesized): keys, clicks, whooshes, pops, thunks ---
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
    """0.22s low buzz (errors: 404, no-alert)."""
    n = int(0.22 * SR)
    buf = []
    for i in range(n):
        t = i / SR
        env = min(1.0, t / 0.01) * math.exp(-t / 0.12)
        buf.append(0.08 * env * (math.sin(2 * math.pi * 210 * t) + 0.4 * math.sin(2 * math.pi * 630 * t)) / 1.4)
    return buf


def synth_ding():
    """0.4s two-tone chime (checkmarks, alerts, light-ups)."""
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

# per-shot interface SFX events: shot id -> [(kind, seconds into the shot)]
SFX_EVENTS = {}


def ev(shot, kind, *ts):
    SFX_EVENTS.setdefault(shot, []).extend((kind, t) for t in ts)


# scene 1: URL typing, packet flight, gate, response, annotations, alert, title
ev("0", "key", *[0.9 + i / 14 for i in range(44)])
ev("0", "click", 4.05)
ev("0", "sweep", 4.7)
ev("1", "whoosh", 0.95)
ev("1", "click", 1.9)
ev("1", "pop", 3.15)
ev("2", "whoosh", 0.6)
ev("2", "sweep", 3.5)
ev("2", "pop", 5.3, 5.62, 5.94)
ev("2", "ding", 7.3)
ev("3", "whoosh", 0.85)
ev("3", "pop", 1.35)
ev("3", "thunk", 2.25)
# scene 2: tab click, round trips, marker slide, node pops, gear, split paths
ev("4", "click", 1.2)
ev("4", "whoosh", 1.35)
ev("4", "whoosh", 3.05)
ev("4", "sweep", 4.35)
ev("4", "click", 4.95)
ev("4", "whoosh", 5.25)
ev("4", "sweep", 6.7)
ev("5", "sweep", 0.35)
ev("6", "pop", 2.5, 2.95, 3.4, 3.85)
ev("6", "click", 5.6)
ev("6", "pop", 6.2)
ev("6", "whoosh", 6.7)
ev("6", "pop", 7.35)
ev("7", "whoosh", 1.0)
ev("7", "thunk", 1.45)
ev("7", "whoosh", 3.2, 3.6, 4.0)
# scene 3: source rows, token, boxes, sinks, rule line, quiz wipe, chips
ev("8", "pop", *[1.05 + i * 0.34 for i in range(7)])
ev("9", "whoosh", 0.3)
ev("9", "pop", *[0.75 + i * 0.42 for i in range(4)])
ev("9", "whoosh", 3.05)
ev("9", "pop", *[3.75 + i * 0.25 for i in range(5)])
ev("10", "sweep", 0.25)
ev("10", "thunk", 1.05)
ev("11", "sweep", 0.45)
ev("11", "pop", *[1.15 + i * 0.25 for i in range(3)])
ev("11", "click", 3.6)
ev("13", "thunk", 0.55, 0.68)
ev("13", "pop", 1.25)
# scene 4: bar enter, morph, script node, strike, callout, 404, alerts, tracks, envelope
ev("14", "click", 0.55)
ev("14", "sweep", 1.35)
ev("14", "thunk", 2.65)
ev("14", "whoosh", 3.25)
ev("14", "pop", 3.7)
ev("15", "pop", 0.95)
ev("15", "buzz", 1.55)
ev("15", "thunk", 2.05)
ev("15", "ding", 3.45)
ev("15", "pop", 4.4)
ev("16", "sweep", 0.45)
ev("16", "whoosh", 2.25)
ev("16", "click", 2.65)
ev("16", "whoosh", 3.45)
ev("16", "ding", 4.45)
ev("17", "whoosh", 1.95)
ev("17", "sweep", 3.05)
ev("17", "thunk", 4.5)
ev("17", "pop", 5.1)
# scene 5: URL typing, enter, page render, no-alert, options, ring, verdict, lanes
ev("18", "key", *[1.7 + i * 0.032 for i in range(27)])
ev("18", "click", 2.55)
ev("18", "pop", 2.85)
ev("18", "buzz", 3.35)
ev("18", "pop", 3.95, 4.2, 4.45)
ev("18", "click", 5.1)
ev("20", "pop", 0.55)
ev("20", "sweep", 1.45)
ev("20", "click", 2.65)
ev("20", "ding", 3.0)
ev("20", "whoosh", 3.85)
ev("20", "pop", 5.2, 5.45, 5.7)
ev("20", "thunk", 6.45)
# scene 6: devtools slide, tab clicks, search keys, breakpoint, stack, tags, quiz, marks
ev("21", "whoosh", 0.45)
ev("21", "click", 1.55)
ev("22", "click", 0.9)
ev("22", "sweep", 1.35)
ev("22", "whoosh", 2.45)
ev("22", "click", 3.55)
ev("22", "thunk", 4.95)
ev("22", "ding", 5.25)
ev("23", "key", *[0.5 + i * 0.05 for i in range(9)])
ev("23", "click", 1.55)
ev("23", "thunk", 2.65)
ev("23", "whoosh", 3.25)
ev("23", "ding", 5.95)
ev("24", "sweep", 0.65)
ev("24", "pop", 1.45, 1.67, 1.89)
ev("24", "ding", 3.35)
ev("25", "sweep", 0.5)
ev("25", "pop", 1.8, 2.02, 2.24)
ev("25", "click", 2.95)
ev("27", "thunk", 0.85, 1.1, 1.35)
ev("27", "sweep", 2.35)
ev("27", "pop", 2.95, 3.3, 3.65, 4.0)
ev("28", "whoosh", 0.45)
ev("28", "key", *[1.35 + i * 0.05 for i in range(10)])
ev("28", "pop", 2.5)
ev("28", "ding", 3.45)
# scene 7: quiz header, options, ring, verdict, demo, inset leave, code slide, table
ev("29", "thunk", 0.5)
ev("29", "pop", 2.35, 2.6, 2.85)
ev("29", "click", 3.6)
ev("31", "ding", 0.25)
ev("31", "thunk", 0.95)
ev("31", "sweep", 1.55)
ev("31", "whoosh", 2.55)
ev("31", "whoosh", 3.7)
ev("31", "whoosh", 5.05)
ev("31", "sweep", 5.85)
ev("31", "thunk", 7.35, 7.63, 7.91)
ev("31", "pop", 8.55)
# scene 8: title, module light-ups, arrows, final lock
ev("32", "pop", 0.95)
ev("32", "ding", 1.25, 5.45, 9.55, 13.55)
ev("32", "whoosh", 5.05, 9.15, 13.25)
ev("32", "sweep", 16.05)

# 1. rewrite D records + collect the audio plan
plan = []  # (kind, seconds) where kind = 'silence' | 'seg' | 'ticks' | 'chime'
shot_pos = {}  # shot id -> plan time when its span starts (for SFX events)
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
            # the ring starts after the 0.3s caption fade; the trailing
            # silence absorbs the settle tail + the closing caption fade,
            # keeping the plan sum equal to D
            plan.append(("silence", 0.3))
            plan.append(("ticks", timer_s))
            plan.append(("chime", 0.0))
            plan.append(("silence", new[shot] - 0.3 - timer_s))
            cursor += new[shot]
            continue
        if seg is None:
            new[shot] = float(old[shot])
            plan.append(("silence", new[shot]))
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

# interface SFX events (typing, clicks, whooshes, pops, thunks, dings, buzzes)
n_sfx = 0
for shot, events in SFX_EVENTS.items():
    base = shot_pos.get(shot)
    if base is None:
        continue
    for kind, t in events:
        at = base + t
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
