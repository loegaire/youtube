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

SCENES = [  # ordered; shot ids are local per scene
    "01-part1", "02-flows", "03-redirect", "04-detect", "05-fix", "06-recap",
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
for stem in SCENES:
    ds, caps = parse_scene(stem)
    # CAPS are keyed by the scene's LOCAL shot id: looking them up with a
    # global counter silently drops every scene after the first (only 01's
    # local ids 0..3 coincide with global 0..3), leaving ~15 cues instead of
    # one cue per sentence across all six scenes.
    for i, d in enumerate(ds):
        sid = str(i)
        text = caps.get(sid, "")
        if not text:
            t += d
            continue
        speech = d - 0.3  # seg + gap; cue over the speech span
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
