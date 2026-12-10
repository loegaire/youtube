#!/usr/bin/env python3
"""Build captions.srt for the path-traversal master.

Two timing modes:

REAL (default once the TTS track exists) — when
`path-traversal/narration-timing.json` (segment offsets from
scripts/assemble_narration.py) and `kaggle-tts/batch-out/transcript.json`
(faster-whisper word timestamps per segment) are present, every cue is timed
from the real spoken word boundaries, and the cue text stays the script's own
dialogue (what the narrator reads, readable on screen). Blocks are mapped to
their manifest segments by word alignment and asserted contiguous.

ESTIMATE (fallback) — the script's own production timecodes (block headers,
0:00-8:42) split proportionally to word count, for planning before the TTS run.

    python3 tools/make_captions_trav.py
"""
from __future__ import annotations

import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from stage_plan import parse_script, norm  # noqa: E402

SCRIPT = HERE / "../portswigger-series/scripts/path-traversal/script.md"
OUT = HERE / "captions.srt"
TIMING = HERE / "../path-traversal/narration-timing.json"
TRANSCRIPT = HERE / "../path-traversal/kaggle-tts/batch-out/transcript.json"
MANIFEST = HERE / "../path-traversal/kaggle-tts/manifest/segments.json"
AUDIO = HERE / "../path-traversal/kaggle-tts/batch-out/audio"
BLOCK_MAP = HERE / "out/block-segments-trav.json"
MAXW = 13


def chunk(text: str) -> list[str]:
    out: list[str] = []
    for sentence in re.split(r"(?<=[.!?])\s+", text.strip()):
        words = sentence.split()
        if len(words) <= MAXW:
            out.append(sentence)
            continue
        cur: list[str] = []
        for seg in re.split(r"(?<=[,;:])\s+", sentence):
            sw = seg.split()
            if cur and len(cur) + len(sw) > MAXW:
                out.append(" ".join(cur))
                cur = list(sw)
            else:
                cur += sw
        if cur:
            out.append(" ".join(cur))
    merged: list[str] = []
    for c in out:
        if merged and len(c.split()) <= 4 and len(merged[-1].split()) + len(c.split()) <= MAXW + 4:
            merged[-1] = merged[-1] + " " + c
        else:
            merged.append(c)
    return merged


def ts(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600000)
    m, ms = divmod(ms, 60000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def map_blocks(blocks, segs) -> list[list[str]]:
    """Align script dialogue words to manifest words; return block -> segment ids."""
    dw: list[str] = []
    spans = []
    for b in blocks:
        ws = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((len(dw), len(dw) + len(ws)))
        dw += ws
    sw: list[str] = []
    sspans = []
    for s in segs:
        ws = [w for w in s["text"].split() if norm(w)]
        sspans.append((len(sw), len(sw) + len(ws)))
        sw += ws
    sm = SequenceMatcher(None, [norm(w) for w in dw], [norm(w) for w in sw], autojunk=False)
    d2s = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2s[a + off] = bb + off
    out = []
    for (d0, d1) in spans:
        idx = [d2s[i] for i in range(d0, d1) if i in d2s]
        if not idx:
            raise SystemExit(f"script words [{d0}:{d1}] did not align to the manifest")
        lo, hi = min(idx), max(idx) + 1
        ids = [segs[k]["id"] for k, (s0, s1) in enumerate(sspans) if not (hi <= s0 or lo >= s1)]
        if not ids:
            raise SystemExit(f"no manifest segment covers script words [{d0}:{d1}]")
        out.append(ids)
    # every segment must belong to exactly one block, in order
    flat = [sid for ids in out for sid in ids]
    if flat != [s["id"] for s in segs]:
        raise SystemExit(f"block->segment map is not a contiguous partition: {flat}")
    return out


def word_times(block_words, t_words):
    """Map script words onto spoken word midpoints. Returns (tmid per word, matched ratio)."""
    a = [norm(w) for w in block_words]
    b = [norm(w["w"]) for w in t_words]
    sm = SequenceMatcher(None, a, b, autojunk=False)
    hits: dict[int, int] = {}
    for x, y, size in sm.get_matching_blocks():
        for off in range(size):
            hits[x + off] = y + off
    mids = [(w["t0"] + w["t1"]) / 2 for w in t_words]
    anchors = sorted(hits)
    if not anchors:
        raise SystemExit("block did not align to its spoken words")

    def approx(i: int) -> float:
        if i in hits:
            return mids[hits[i]]
        prev = [k for k in anchors if k < i]
        nxt = [k for k in anchors if k > i]
        if prev and nxt:
            p, n = prev[-1], nxt[0]
            return mids[hits[p]] + (mids[hits[n]] - mids[hits[p]]) * (i - p) / (n - p)
        if prev:
            return mids[hits[prev[-1]]] + 0.32 * (i - prev[-1])
        return mids[hits[nxt[0]]] - 0.32 * (nxt[0] - i)

    return [approx(i) for i in range(len(a))], len(hits) / max(1, len(a))


def speech_bounds(wav: Path) -> tuple[float, float, float]:
    """First/last non-silent sample (20 ms windows, |x|>400) + duration."""
    import array
    import wave

    with wave.open(str(wav), "rb") as w:
        sr, n = w.getframerate(), w.getnframes()
        a = array.array("h")
        a.frombytes(w.readframes(n))
    win = int(0.02 * sr)
    first = last = 0
    for i in range(0, n - win, win):
        if max(abs(x) for x in a[i:i + win]) > 400:
            if not first:
                first = i
            last = i + win
    return first / sr, last / sr, n / sr


def real_rows(blocks, segs):
    timing = json.loads(TIMING.read_text(encoding="utf-8"))
    transcript = json.loads(TRANSCRIPT.read_text(encoding="utf-8"))
    off = {s["id"]: s["start"] for s in timing["segments"]}
    runtime = timing["runtime"]
    block_segs = map_blocks(blocks, segs)
    BLOCK_MAP.parent.mkdir(parents=True, exist_ok=True)
    BLOCK_MAP.write_text(json.dumps(
        {f"block{bi:02d}": ids for bi, ids in enumerate(block_segs, 1)}, indent=1))

    rows = []
    match_note = []
    for bi, (b, ids) in enumerate(zip(blocks, block_segs), 1):
        words = b["dialogue"].split()
        tw = []
        for sid in ids:
            base = off[sid]
            for w in transcript[sid]["words"]:
                tw.append({"w": w["w"], "t0": base + w["t0"], "t1": base + w["t1"]})
        if not tw:
            raise SystemExit(f"block {bi}: no transcript words")
        times, ratio = word_times(words, tw)
        match_note.append(f"b{bi:02d}:{ratio:.2f}")

        cues = chunk(b["dialogue"])
        n = [len(c.split()) for c in cues]
        if sum(n) != len(words):
            raise SystemExit(f"block {bi}: chunked {sum(n)} words vs dialogue {len(words)}")
        # real spoken window of this block (first segment's speech onset ..
        # last segment's speech offset), so boundary-in-gap math in the
        # emitter lands in the inter-segment gaps even where whisper dropped
        # a trailing word
        lead, _le, _ld = speech_bounds(AUDIO / f"{ids[0]}.wav")
        _ll, send, sdur = speech_bounds(AUDIO / f"{ids[-1]}.wav")
        t0 = off[ids[0]] + max(0.0, lead - 0.05)
        t1 = off[ids[-1]] + min(send, sdur)
        lo = 0
        cue_rows = []
        for c, k in zip(cues, n):
            hi = lo + k
            a = max(0.0, times[lo] - 0.10)
            z = times[hi - 1] + 0.28
            cue_rows.append([a, z, c])
            lo = hi
        cue_rows[0][0] = t0
        cue_rows[-1][1] = max(t1, cue_rows[-1][0] + 0.15)
        for i in range(1, len(cue_rows)):
            if cue_rows[i][0] < cue_rows[i - 1][1]:
                mid = (cue_rows[i][0] + cue_rows[i - 1][1]) / 2
                cue_rows[i - 1][1] = mid
                cue_rows[i][0] = mid
        rows += cue_rows

    rows[0][0] = 0.0
    rows[-1][1] = runtime
    for i in range(1, len(rows)):
        if rows[i][0] < rows[i - 1][0]:
            raise SystemExit(f"cue {i + 1} starts before cue {i}")
    print("alignment per block:", " ".join(match_note))
    print(f"block->segments: {BLOCK_MAP}")
    return rows, runtime


def estimate_rows(blocks):
    rows = []
    for b in blocks:
        cues = chunk(b["dialogue"])
        counts = [max(1, len(c.split())) for c in cues]
        total = sum(counts)
        span = b["h1"] - b["h0"]
        t = b["h0"]
        for i, (c, n) in enumerate(zip(cues, counts)):
            end = b["h1"] if i == len(cues) - 1 else t + span * n / total
            rows.append((t, end, c))
            t = end
    return rows, rows[-1][1]


def main():
    _parts, blocks = parse_script(SCRIPT)
    segs = json.loads(MANIFEST.read_text(encoding="utf-8"))
    if TIMING.exists() and TRANSCRIPT.exists():
        rows, runtime = real_rows(blocks, segs)
        mode = "REAL (TTS word timestamps)"
    else:
        rows, runtime = estimate_rows(blocks)
        mode = "ESTIMATE (script timecodes)"
    lines = []
    for i, (a, z, text) in enumerate(rows, 1):
        lines.append(f"{i}\n{ts(a)} --> {ts(z)}\n{text}\n")
    OUT.write_text("\n".join(lines), encoding="utf-8")
    print(f"wrote {OUT}: {len(rows)} cues, {runtime:.3f}s, "
          f"{sum(len(r[2].split()) for r in rows)} words — {mode}")


if __name__ == "__main__":
    main()
