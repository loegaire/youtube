#!/usr/bin/env python3
"""Retime the compiler beat plan onto the REAL narration timing.

The scene compiler validated its geometry on a 704.8 s caption timeline; the
shipped narration (NEW voice, atempo 1.25) is 562.865 s. To hit that override it
padded the tail with ~56 duplicate beats of the final sentence; those carry no
content and are dropped here.

Every remaining beat boundary is rebuilt from the audio itself:
  1. segment offsets from kaggle-tts/batch-out/audio/durations.json
     (+0.3 s inter-segment gap, the retime.py assembly),
  2. word times from the actual speech spans found by silencedetect (silence
     does not consume word-time, so pauses don't stretch words),
  3. each beat's first word located in the narration token stream
     (diff-aligned; acronym spellings J.S.O.N. vs JSON normalised).

Writes beat-plan-retimed.json (runtime = real audio duration).
"""
from __future__ import annotations

import json
import re
import subprocess
import sys
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path("/home/thinh/proj/youtube")
OAUTH = ROOT / "oauth"
PLAN = ROOT / "scene-compiler" / "beat-plan.json"
OUT = OAUTH / "beat-plan-retimed.json"
WAV = OAUTH / "narration-real.wav"
GAP = 0.3

TOK = re.compile(r"[a-z0-9']+")


def tokens(text: str) -> list[str]:
    return TOK.findall(text.lower().replace("\u2019", "'"))


def merge_acronyms(toks: list[str]) -> list[tuple[str, int, int]]:
    """Collapse single-letter runs (j s o n -> json). Returns (tok, i0, i1)."""
    out, i = [], 0
    while i < len(toks):
        if len(toks[i]) == 1 and toks[i].isalnum():
            j = i
            while j < len(toks) and len(toks[j]) == 1 and toks[j].isalnum():
                j += 1
            if j - i >= 2:
                out.append(("".join(toks[i:j]), i, j))
                i = j
                continue
        out.append((toks[i], i, i + 1))
        i += 1
    # glue a lone letter onto a preceding vowel-final token ("openi d")
    fixed, k = [], 0
    while k < len(out):
        if (k + 1 < len(out) and len(out[k + 1][0]) == 1
                and len(out[k][0]) > 3 and out[k][0][-1] in "aeiou"):
            fixed.append((out[k][0] + out[k + 1][0], out[k][1], out[k + 1][2]))
            k += 2
            continue
        fixed.append(out[k])
        k += 1
    return fixed


def probe_duration(path: Path) -> float:
    r = subprocess.run(["ffprobe", "-v", "error", "-show_entries",
                        "format=duration", "-of", "csv=p=0", str(path)],
                       capture_output=True, text=True, check=True)
    return float(r.stdout.strip())


def silences(path: Path, noise="-32dB", dur=0.18) -> list[tuple[float, float]]:
    r = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(path),
                        "-af", f"silencedetect=noise={noise}:d={dur}", "-f", "null", "-"],
                       capture_output=True, text=True)
    out, start = [], None
    for line in r.stderr.splitlines():
        m = re.search(r"silence_start:\s*([\d.]+)", line)
        if m:
            start = float(m.group(1))
            continue
        m = re.search(r"silence_end:\s*([\d.]+)", line)
        if m and start is not None:
            out.append((start, float(m.group(1))))
            start = None
    return out


def speech_spans(total: float, sil: list[tuple[float, float]]) -> list[tuple[float, float]]:
    spans, cur = [], 0.0
    for a, b in sorted(sil):
        a, b = max(0.0, a), min(total, b)
        if a > cur:
            spans.append((cur, a))
        cur = max(cur, b)
    if cur < total:
        spans.append((cur, total))
    return [s for s in spans if s[1] - s[0] > 0.02]


def drop_padding(beats: list[dict]) -> list[dict]:
    """The compiler padded a too-long override with repeated final beats."""
    last = beats[-1]["text"].strip()
    j = len(beats) - 1
    while j > 0 and beats[j]["text"].strip() == last:
        j -= 1
    keep = j + 2                       # include ONE copy: it is the real final beat
    if len(beats) - keep >= 3 and keep > 0:
        print(f"dropping {len(beats) - keep} padding beats (repeated final text)")
        return beats[:keep]
    return beats


def main() -> int:
    plan = json.loads(PLAN.read_text())
    beats = drop_padding(plan["beats"])
    segs = json.loads((OAUTH / "kaggle-tts/manifest/segments.json").read_text())
    durs = json.loads((OAUTH / "kaggle-tts/batch-out/audio/durations.json").read_text())
    total = probe_duration(WAV)

    # ---- narration word times: words fill speech spans, pauses are skipped
    spans = speech_spans(total, silences(WAV))
    narr_tok: list[str] = []
    narr_time: list[float] = []
    start = 0.0
    for s in segs:
        d = durs[s["id"]]
        s0, s1 = start, start + d
        start += d + GAP
        merged = merge_acronyms(tokens(s["text"]))
        local = [(a, b) for a, b in spans if a >= s0 - 0.05 and b <= s1 + 0.05] or [(s0, s1)]
        speech = sum(b - a for a, b in local)
        n = len(merged)
        for k, (tok, _i0, _i1) in enumerate(merged):
            rem = k / n * speech
            rt = local[-1][0]
            for a, b in local:
                if rem <= b - a:
                    rt = a + rem
                    break
                rem -= b - a
            narr_tok.append(tok)
            narr_time.append(rt)

    # ---- beat token stream
    beat_tok, owner = [], []
    for bi, b in enumerate(beats):
        for tok, _a, _b in merge_acronyms(tokens(b["text"])):
            beat_tok.append(tok)
            owner.append(bi)

    sm = SequenceMatcher(None, beat_tok, narr_tok, autojunk=False)
    match: dict[int, float] = {}
    for a, b, n in sm.get_matching_blocks():
        for k in range(n):
            match[a + k] = narr_time[b + k]
    ratio = sm.ratio()

    first: dict[int, int] = {}
    for i, bi in enumerate(owner):
        first.setdefault(bi, i)

    bounds = [0.0]
    unresolved = 0
    for bi in range(1, len(beats)):
        i = first[bi]
        guess = next((match[k] for k in range(i, min(i + 6, len(beat_tok))) if k in match), None)
        if guess is None:
            guess = next((match[k] for k in range(i - 1, max(i - 7, -1), -1) if k in match), None)
        if guess is None:
            unresolved += 1
            guess = max(bounds[-1] + 0.45, (bi / len(beats)) * total)
        bounds.append(max(guess, bounds[-1] + 0.45))
    bounds.append(total)
    if bounds[-1] > total:                      # squeeze the tail if needed
        bounds = [b * total / bounds[-1] for b in bounds]
    bounds = [round(x, 3) for x in bounds[:-1]] + [round(total, 3)]

    for bi, b in enumerate(beats):
        b["t0"], b["t1"] = bounds[bi], bounds[bi + 1]
    plan["beats"] = beats
    plan["runtime"] = round(total, 3)
    plan["retimed_from"] = {"source_runtime": 704.8, "audio": WAV.name,
                            "segments": len(segs), "match_ratio": round(ratio, 4)}
    ds = [b["t1"] - b["t0"] for b in beats]
    plan["stats"] = dict(plan.get("stats", {}), beats=len(beats),
                         total_s=round(sum(ds), 3), density=round(len(beats) / total, 3),
                         min_beat=round(min(ds), 3), max_beat=round(max(ds), 3))
    plan["stats"]["templates"] = {t: sum(1 for b in beats if b["template"] == t)
                                  for t in {b["template"] for b in beats}}
    OUT.write_text(json.dumps(plan, ensure_ascii=False))
    print(f"audio {total:.3f}s  beats {len(beats)}  match {ratio:.4f}  unresolved {unresolved}")
    print(f"sum(D) {sum(ds):.3f}  min/med/max {min(ds):.3f}/{sorted(ds)[len(ds)//2]:.3f}/{max(ds):.3f}")
    print(f"density {len(beats) / total:.3f}/s")
    print("wrote", OUT)
    return 0


if __name__ == "__main__":
    sys.exit(main())
