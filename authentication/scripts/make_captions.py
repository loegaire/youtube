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

SCENES = [  # ordered; stem + number of shots (ids are global, 0-based, in order)
    "01-part1", "02-enum", "03-quiz1", "04-mfa", "05-reset",
    "06-detect", "07-quiz2", "08-recap",
]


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


def wrap(text: str, width: int = 48) -> str:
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


def cues_of(text: str, max_words: int = 8):
    """Must mirror cueSplit() in src/components/house.tsx: 4-8 words, clause-aware."""
    words = text.strip().split()
    cues, cur = [], []
    for w in words:
        cur.append(w)
        clause_end = bool(re.search(r"[,.;:!?]$", w))
        if len(cur) >= max_words or (clause_end and len(cur) >= 4):
            cues.append(" ".join(cur))
            cur = []
    if cur:
        cues.append(" ".join(cur))
    return cues


cues = []
t = 0.0
shot_id = 0
for stem in SCENES:
    ds, caps = parse_scene(stem)
    for d in ds:
        sid = str(shot_id)
        shot_id += 1
        text = caps.get(sid, "")
        if not text:
            t += d
            continue
        speech = d - 0.3  # seg + gap; cue over the speech span
        sents = cues_of(text)
        words = [len(s.split()) for s in sents]
        total_w = sum(words)
        cursor = t
        for sent, w in zip(sents, words, strict=True):
            dur = speech * w / total_w
            cues.append((cursor, cursor + dur, sent))
            cursor += dur
        t += d

out = []
for i, (a, b, text) in enumerate(cues, 1):
    out.append(f"{i}\n{fmt(a)} --> {fmt(b)}\n{wrap(text)}\n")
(ROOT / "captions.srt").write_text("\n".join(out))
print(f"captions.srt written: {len(cues)} cues, last ends at {fmt(cues[-1][1])}")
