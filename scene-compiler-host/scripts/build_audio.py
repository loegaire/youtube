#!/usr/bin/env python3
"""Assemble the HTTP Host Header narration + captions from the Kaggle TTS batch.

Batch: kaggle-tts/batch-out/audio, SLUG hajjilla/host-tts. 19 segments: one per
script block, with the two quizzes split into question ("... Six seconds.") and
reveal so a real 6 s countdown hold can sit between them.

Block -> segments:
  b01..b06 -> 001..006
  b07      -> 007 (question + Six seconds.) + 6.0 s hold + 008 (reveal)
  b08..b13 -> 009..014
  b14      -> 015 (question + Six seconds.) + 6.0 s hold + 016 (reveal)
  b15..b17 -> 017..019

Outputs (frame-exact at 60 fps so the beat chain tiles the audio):
  narration-real.wav   24 kHz mono, -14 LUFS / -1.5 dBTP, sum(D) samples exactly
  captions.srt         sentence cues over the real speech spans (holds empty)
  out/holds.json       per-block absolute hold windows for emit_scenes
  out/audio-plan.json  per-block D records (sum == narration duration)
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
import wave
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
TTS = Path("/home/thinh/proj/youtube/host-header/kaggle-tts/batch-out/audio")
SR = 24000
FPS = 60
GAP = 0.3
HOLD = 6.0
ATEMPO = 0.9075  # host script TTS came in at 156 WPM; stretch to ~142 WPM
STRETCH = ROOT / "out/tts-stretched"

SEGMENTS = [
    ["001"], ["002"], ["003"], ["004"], ["005"], ["006"],
    ["007", "008"],
    ["009"], ["010"], ["011"], ["012"], ["013"], ["014"],
    ["015", "016"],
    ["017"], ["018"], ["019"],
]

sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_script  # noqa: E402

SCRIPT = ROOT.parent / "portswigger-series/scripts/host-header/script.md"


def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def read_wav(p: Path):
    STRETCH.mkdir(parents=True, exist_ok=True)
    q = STRETCH / p.name
    if not q.exists():
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", str(p), "-filter:a",
                        f"atempo={ATEMPO}", "-ar", str(SR), "-ac", "1",
                        "-c:a", "pcm_s16le", str(q)], check=True)
    p = q
    with wave.open(str(p), "rb") as w:
        assert w.getframerate() == SR and w.getnchannels() == 1, (p, w.getframerate(), w.getnchannels())
        assert w.getsampwidth() == 2
        return w.readframes(w.getnframes())


def sentences(text: str):
    return [p.strip() for p in re.split(r"(?<=[.?!])\s+", text.strip()) if p.strip()]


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


def main() -> None:
    _parts, blocks = parse_script(SCRIPT)
    if len(blocks) != len(SEGMENTS):
        raise SystemExit(f"{len(blocks)} script blocks vs {len(SEGMENTS)} segment groups")

    pieces = []
    plan = []
    holds = {}
    cues = []
    cursor = 0.0

    for bi, (blk, segs) in enumerate(zip(blocks, SEGMENTS), 1):
        dialogue = blk["dialogue"].strip()
        sents = sentences(dialogue)
        t0 = cursor
        hold_start = hold_end = None
        spans = []
        if len(segs) == 1:
            d = read_wav(TTS / f"{segs[0]}.wav")
            block_bytes = d
            spans.append((t0, len(d) / 2 / SR, sents))
        else:
            d0 = read_wav(TTS / f"{segs[0]}.wav")
            d1 = read_wav(TTS / f"{segs[1]}.wav")
            k = next((i for i, s in enumerate(sents) if s.lower().startswith("six seconds")), None)
            if k is None:
                raise SystemExit(f"quiz {bi}: no 'Six seconds.' sentence in the dialogue")
            p1 = len(d0) / 2 / SR
            p2 = len(d1) / 2 / SR
            hold_start = t0 + p1
            hold_end = hold_start + HOLD
            block_bytes = d0 + b"\x00\x00" * int(round(HOLD * SR)) + d1
            spans.append((t0, p1, sents[:k + 1]))
            spans.append((hold_end, p2, sents[k + 1:]))
            holds[bi] = [round(hold_start, 3), round(hold_end, 3)]
        dur = len(block_bytes) / 2 / SR
        D = round((dur + GAP) * FPS) / FPS
        pad = int(round(D * SR)) - len(block_bytes) // 2
        pieces.append(block_bytes + b"\x00\x00" * pad)

        for (s0, sd, ss) in spans:
            total_w = sum(len(s.split()) for s in ss) or 1
            c = s0
            for s in ss:
                w = len(s.split())
                d = sd * w / total_w
                cues.append((c, c + d, s))
                c += d
        plan.append({
            "block": bi, "segments": segs, "speech": round(dur, 3),
            "hold": [round(hold_start, 3), round(hold_end, 3)] if hold_start else None,
            "D": round(D, 3), "t0": round(t0, 3), "t1": round(t0 + D, 3),
        })
        cursor += D

    raw = ROOT / "out/narration-raw.wav"
    raw.parent.mkdir(exist_ok=True, parents=True)
    with wave.open(str(raw), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(b"".join(pieces))
    total = sum(p["D"] for p in plan)
    if round(total * FPS) % 2:
        plan[-1]["D"] = round(plan[-1]["D"] + 1 / FPS, 4)
        plan[-1]["t1"] = round(plan[-1]["t1"] + 1 / FPS, 4)
        total += 1 / FPS
    print(f"blocks={len(plan)} raw={cursor:.3f}s plan={total:.3f}s frames={round(total * FPS)}")

    pol = ROOT / "out/narration-polished.wav"
    r = sh(["ffmpeg", "-y", "-hide_banner", "-i", str(raw), "-af",
            "highpass=f=70,loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json",
            "-ar", str(SR), "-ac", "1", "-c:a", "pcm_s16le", str(pol)])
    if r.returncode:
        raise SystemExit(r.stderr[-2000:])

    with wave.open(str(pol), "rb") as w:
        pol_frames = w.readframes(w.getnframes())
    want = int(round(total * SR))
    have = len(pol_frames) // 2
    if have > want:
        pol_frames = pol_frames[: want * 2]
    elif have < want:
        pol_frames += b"\x00\x00" * (want - have)
    out = ROOT / "narration-real.wav"
    with wave.open(str(out), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(pol_frames)
    print(f"narration-real.wav: {want / SR:.3f}s ({want} samples)")

    srt = []
    for i, (a, b, t) in enumerate(cues, 1):
        srt.append(f"{i}\n{fmt(a)} --> {fmt(b)}\n{wrap(t)}\n")
    (ROOT / "captions.srt").write_text("\n".join(srt), encoding="utf-8")
    words = sum(len(t.split()) for _a, _b, t in cues)
    print(f"captions: {len(cues)} cues, last end {fmt(cues[-1][1])}, "
          f"{words} words -> {words / (cues[-1][1] / 60):.1f} WPM")

    (ROOT / "out/holds.json").write_text(json.dumps(holds, indent=1))
    (ROOT / "out/audio-plan.json").write_text(json.dumps({"total": round(total, 6), "blocks": plan}, indent=1))
    print(f"holds: {holds}")


if __name__ == "__main__":
    main()
