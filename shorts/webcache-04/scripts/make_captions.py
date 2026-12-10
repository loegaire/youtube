#!/usr/bin/env python3
"""Generate captions.srt from the scenes' CAPS records + cumulative D offsets.

Each shot's caption text is split into sentences; cue times are allocated
proportionally by word count across the shot's VO span (shot start .. shot
start + speech, where speech = D - 0.3 gap). Sentence text keeps the script's
real tokens ({{7*7}}, /etc/passwd, ...) — captions mirror the script, not the
TTS-normalized manifest.
"""
import json
import pathlib
import re

ROOT = pathlib.Path(__file__).resolve().parent.parent
FPS = 30

SCENES = [  # ordered scene stems (shots are read from each scene's D record)
    "01-hook", "02-cache", "03-keys", "04-quiz1", "05-poison", "06-attack",
    "07-test", "08-quiz2", "09-forms", "10-impact", "11-defense", "12-recap",
]
# quiz shots hold silence after the VO; captions must track the speech, not the
# whole hold, so cue spans use the real segment duration when it exists
DURATIONS = json.loads((ROOT / "kaggle-tts/batch-out/audio/durations.json").read_text())
# shot -> segment id, in project order (shot 0 is the silent title card)
SHOT_SEGS = {"0": None, **{str(i): f"{i:03d}" for i in range(1, 39)}}


def parse_scene(stem: str):
    src = (ROOT / "src/scenes" / f"{stem}.tsx").read_text()
    m = re.search(r"const D: Record<string, number> = \{([^}]*)\};", src)
    if not m:
        raise SystemExit(f"D record not found in {stem}")
    ds = [float(x) for _, x in re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1))]
    caps_m = re.search(r"const CAPS: Record<string, string> = \{(.*?)\};", src, re.S)
    if not caps_m:
        return ds, {}
    caps = {}
    for k, v in re.findall(r'"(\d+)":\s*"((?:[^"\\]|\\.)*)"', caps_m.group(1)):
        # JSON-safe unescape (handles \" and \\; keeps literal UTF-8 like — intact)
        caps[k] = json.loads(f'"{v}"')
    return ds, caps


def fmt(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def wrap(text: str, width: int = 84) -> str:
    words, lines, cur = text.split(), [], ""
    for w in words:
        if len(cur) + len(w) + 1 > width:
            lines.append(cur)
            cur = w
        else:
            cur = f"{cur} {w}".strip()
    if cur:
        lines.append(cur)
    return "\n".join(lines)


def sentences(text: str):
    parts = re.split(r"(?<=[.?!])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


cues = []
t = 0.0
shot_id = 0
for stem in SCENES:
    ds, caps = parse_scene(stem)
    for i, d in enumerate(ds):
        sid = str(shot_id)
        shot_id += 1
        text = caps.get(sid, "")
        if not text:
            t += d
            continue
        seg = SHOT_SEGS.get(sid)
        speech = DURATIONS[seg] if seg else d - 0.3  # VO span, not the quiz hold
        sents = sentences(text)
        words = [len(s.split()) for s in sents]
        total_w = sum(words)
        cursor = t
        for sent, w in zip(sents, words):
            dur = speech * w / total_w
            cues.append((cursor, cursor + dur, sent))
            cursor += dur
        t += d

out = []
for i, (a, b, text) in enumerate(cues, 1):
    out.append(f"{i}\n{fmt(a)} --> {fmt(b)}\n{wrap(text)}\n")
(ROOT / "captions.srt").write_text("\n".join(out))
print(f"captions.srt written: {len(cues)} cues, last ends at {fmt(cues[-1][1])}")
