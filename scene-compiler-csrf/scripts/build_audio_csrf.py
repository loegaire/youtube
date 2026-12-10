#!/usr/bin/env python3
"""Assemble the CSRF narration + captions from the Kaggle TTS batch.

Batch: hajjilla/csrf-tts (KittenTTS-2, voice.m4a, 24 kHz mono, atempo 1.25),
19 segments — one per script block, with the two quizzes split into
question / "Six seconds. <verdict>" so a real 6.0 s countdown hold sits between.

Pipeline (everything downstream is driven by REAL word timestamps):
  1. per-segment retime  atempo=SPEED  (the kernel's 1.25 came out at ~164 WPM;
     SPEED is solved so the assembled track lands in the 135-145 WPM band)
  2. assembly            per block: speech + 0.3 s gap; quiz blocks get the
     6.0 s hold spliced after "Six seconds." (silencedetect cut on the slowed
     segment)
  3. polish              highpass 70 Hz + two-pass loudnorm -14 LUFS / -1.5 dBTP,
     trimmed/padded to exactly sum(D) samples
  4. word timestamps     whisper 'small' on the FINAL narration -> out/words.json
  5. captions.srt        from those word times (sentence cues, holds empty)

Outputs: narration-real.wav, captions.srt, out/{audio-plan,holds,words}.json
"""
from __future__ import annotations

import json
import math
import re
import subprocess
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
TTS = ROOT / "kaggle-tts/batch-out/audio"
SR = 24000
FPS = 60
GAP = 0.3
HOLD = 6.0
TARGET_WPM = 143.0
MAX_SPEED_ADJUST = 0.80   # floor: never stretch the take more than 20%

SEGMENTS = [
    ["001"], ["002"], ["003"], ["004"], ["005"], ["006"], ["007", "008"],
    ["009"], ["010"], ["011"], ["012"], ["013"], ["014"], ["015", "016"],
    ["017"], ["018"], ["019"],
]

sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_script  # noqa: E402

SCRIPT = ROOT.parent / "portswigger-series/scripts/csrf/script.md"


def sh(cmd):
    return subprocess.run(cmd, capture_output=True, text=True)


def read_wav(p: Path):
    with wave.open(str(p), "rb") as w:
        assert w.getframerate() == SR and w.getnchannels() == 1, (p, w.getframerate(), w.getnchannels())
        assert w.getsampwidth() == 2
        return w.readframes(w.getnframes())


def write_wav(p: Path, frames: bytes):
    with wave.open(str(p), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(SR)
        w.writeframes(frames)


def detect_silences(path: Path, min_d=0.12):
    r = sh(["ffmpeg", "-hide_banner", "-i", str(path), "-af",
            f"silencedetect=noise=-32dB:d={min_d}", "-f", "null", "-"])
    starts = [float(m) for m in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    ends = [float(m) for m in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    return list(zip(starts, ends))


def retime(seg_id: str, speed: float, tmp: Path) -> bytes:
    """atempo a segment (pitch-preserving) and return its PCM bytes."""
    src = TTS / f"{seg_id}.wav"
    dst = tmp / f"{seg_id}.rt.wav"
    r = sh(["ffmpeg", "-y", "-v", "error", "-i", str(src),
            "-filter:a", f"atempo={speed:.4f}", "-ar", str(SR), "-ac", "1",
            "-c:a", "pcm_s16le", str(dst)])
    if r.returncode:
        raise SystemExit(r.stderr[-1500:])
    return read_wav(dst)


def split_after_six(pcm: bytes, tmp: Path) -> tuple[bytes, bytes, float]:
    """Split a quiz segment after 'Six seconds.' at the first usable pause."""
    p = tmp / "split.wav"
    write_wav(p, pcm)
    sil = detect_silences(p)
    cand = sorted([s for s in sil if 0.6 <= s[0] <= 3.4 and (s[1] - s[0]) >= 0.10])
    if not cand:
        raise SystemExit(f"no pause after 'Six seconds.' in {p} (silences={sil})")
    a, b = cand[0]
    cut_t = (a + b) / 2
    cut = int(round(cut_t * SR))
    print(f"  split at {cut_t:.3f}s (pause {a:.2f}-{b:.2f}s)")
    return pcm[: cut * 2], pcm[cut * 2:], cut_t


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


def norm_tok(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def transcribe_final(path: Path) -> list[dict]:
    from faster_whisper import WhisperModel
    with wave.open(str(path), "rb") as w:
        rate = w.getframerate()
        raw = w.readframes(w.getnframes())
    a = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    if rate != 16000:
        n = int(round(len(a) * 16000 / rate))
        a = np.interp(np.arange(n) * (rate / 16000.0), np.arange(len(a)), a).astype(np.float32)
    model = WhisperModel("small", device="cpu", compute_type="int8",
                         download_root=str(Path.home() / ".cache/huggingface/hub"))
    segs, info = model.transcribe(a, language="en", word_timestamps=True,
                                  beam_size=5, vad_filter=False,
                                  condition_on_previous_text=False)
    words = []
    for s in segs:
        for w in s.words or []:
            words.append({"w": w.word.strip(), "start": round(w.start, 3),
                          "end": round(w.end, 3), "prob": round(w.probability, 3)})
    print(f"whisper: {len(words)} words, duration {info.duration:.2f}s")
    return words


def main() -> None:
    parts, blocks = parse_script(SCRIPT)
    if len(blocks) != len(SEGMENTS):
        raise SystemExit(f"{len(blocks)} script blocks vs {len(SEGMENTS)} segment groups")

    # ---- 1. solve the retime speed from the raw batch duration -------------
    raw_total = sum(float(sh(["ffprobe", "-v", "error", "-show_entries", "format=duration",
                              "-of", "csv=p=0", str(TTS / f"{s}.wav")]).stdout.strip() or 0)
                    for g in SEGMENTS for s in g)
    words_total = sum(len(b["dialogue"].split()) for b in blocks)
    # holds + gaps are silence and count in the WPM span; solve for speech time
    span_target = words_total / TARGET_WPM * 60.0          # total narration seconds
    speech_target = span_target - GAP * len(blocks) - HOLD * 2
    speed = raw_total / speech_target
    speed = max(MAX_SPEED_ADJUST, min(1.15, speed))
    print(f"raw batch {raw_total:.2f}s / {words_total} words -> target speech "
          f"{speech_target:.2f}s (span {span_target:.2f}s) -> atempo {speed:.3f}")

    tmp = Path(tempfile.mkdtemp(prefix="csrf_audio_"))
    pieces, plan, holds, cues = [], [], {}, []
    cursor = 0.0

    for bi, (blk, segs) in enumerate(zip(blocks, SEGMENTS), 1):
        dialogue = blk["dialogue"].strip()
        sents = sentences(dialogue)
        t0 = cursor
        block_bytes = b""
        hold_start = hold_end = None
        spans = []                     # (abs_start, speech_seconds, [sentences])
        if len(segs) == 1:
            d = retime(segs[0], speed, tmp)
            block_bytes = d
            spans.append((t0, len(d) / 2 / SR, sents, 0.0))
        else:
            q, reveal = retime(segs[0], speed, tmp), retime(segs[1], speed, tmp)
            a_part, b_part, cut = split_after_six(reveal, tmp)
            k = next((i for i, s in enumerate(sents) if s.lower().startswith("six seconds")), None)
            if k is None:
                raise SystemExit(f"quiz {bi}: no 'Six seconds' sentence")
            p1 = len(q) / 2 / SR
            p2 = len(a_part) / 2 / SR
            hold_start = t0 + p1 + p2
            hold_end = hold_start + HOLD
            block_bytes = q + a_part + b"\x00\x00" * int(round(HOLD * SR)) + b_part
            spans.append((t0, p1 + p2, sents[: k + 1], 0.0))
            spans.append((hold_end, len(b_part) / 2 / SR, sents[k + 1:], 0.0))
            holds[bi] = [round(hold_start, 3), round(hold_end, 3)]
        dur = len(block_bytes) / 2 / SR
        # frame-exact D: the scene chain tiles whole 1/60 s beats and sums to D
        D = round((dur + GAP) * FPS) / FPS
        pad = int(round(D * SR)) - len(block_bytes) // 2
        pieces.append(block_bytes + b"\x00\x00" * pad)
        for (s0, sd, ss, _x) in spans:
            total_w = sum(len(s.split()) for s in ss) or 1
            c = s0
            for s in ss:
                w = len(s.split())
                d = sd * w / total_w
                cues.append((bi, c, c + d, s))
                c += d
        plan.append({"block": bi, "segments": segs, "speech": round(dur, 3),
                     "hold": [round(hold_start, 3), round(hold_end, 3)] if hold_start else None,
                     "D": round(D, 4), "t0": round(t0, 4), "t1": round(t0 + D, 4)})
        cursor += D

    total = sum(p["D"] for p in plan)
    if round(total * FPS) % 2:
        plan[-1]["D"] = round(plan[-1]["D"] + 1 / FPS, 4)
        plan[-1]["t1"] = round(plan[-1]["t1"] + 1 / FPS, 4)
        total += 1 / FPS
    print(f"blocks={len(plan)} assembled={cursor:.3f}s plan={total:.3f}s frames={round(total * FPS)}")

    raw = ROOT / "out/narration-raw.wav"
    raw.parent.mkdir(exist_ok=True, parents=True)
    write_wav(raw, b"".join(pieces))

    pol = ROOT / "out/narration-polished.wav"
    r = sh(["ffmpeg", "-y", "-hide_banner", "-i", str(raw), "-af",
            "highpass=f=70,loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), "-ac", "1",
            "-c:a", "pcm_s16le", str(pol)])
    if r.returncode:
        raise SystemExit(r.stderr[-1500:])
    data = read_wav(pol)
    want = int(round(total * SR))
    have = len(data) // 2
    data = data[: want * 2] if have > want else data + b"\x00\x00" * (want - have)
    out = ROOT / "narration-real.wav"
    write_wav(out, data)
    print(f"narration-real.wav: {want / SR:.3f}s ({want} samples)")

    # ---- 4. word timestamps on the FINAL file ------------------------------
    words = transcribe_final(out)
    (ROOT / "out/words.json").write_text(json.dumps({"model": "small", "duration": want / SR,
                                                    "words": words}, indent=1))

    # ---- 5. captions from those word times ---------------------------------
    # anchor whisper words onto the script dialogue token stream
    dlg = []
    for (bi, a, z, text) in cues:
        for w in text.split():
            dlg.append((bi, a, z, w))
    wh = [(norm_tok(w["w"]), w) for w in words]
    from difflib import SequenceMatcher
    sm = SequenceMatcher(None, [norm_tok(w[3]) for w in dlg], [w[0] for w in wh], autojunk=False)
    anchor = {}
    for a, b, size in sm.get_matching_blocks():
        for off in range(size):
            anchor[a + off] = b + off
    print(f"caption words {len(dlg)} vs whisper {len(wh)}: {len(anchor)} anchored")

    idx = sorted(anchor)
    times = []
    for i, (bi, a, z, w) in enumerate(dlg):
        if i in anchor:
            times.append(wh[anchor[i]][1]["start"])
        else:
            prev = max((j for j in idx if j < i), default=None)
            nxt = min((j for j in idx if j > i), default=None)
            if prev is None and nxt is None:
                times.append(a)
            elif prev is None:
                times.append(wh[anchor[nxt]][1]["start"] - 0.18 * (nxt - i))
            elif nxt is None:
                times.append(wh[anchor[prev]][1]["start"] + 0.18 * (i - prev))
            else:
                ta = wh[anchor[prev]][1]["start"]
                tb = wh[anchor[nxt]][1]["start"]
                times.append(ta + (tb - ta) * (i - prev) / (nxt - prev))
    # sentence cue = the words of one cue record; snap ends to the next cue start
    srt, k = [], 0
    for (bi, a, z, text) in cues:
        n = len(text.split())
        ts = times[k: k + n]
        k += n
        s0 = max(a, ts[0] - 0.10)
        s1 = min(z, (ts[-1] + 0.55))
        if s1 - s0 < 0.9:
            s1 = s0 + 0.9
        srt.append((s0, s1, text))
    for i in range(len(srt) - 1):
        if srt[i][1] > srt[i + 1][0] - 0.04:
            srt[i] = (srt[i][0], max(srt[i][0] + 0.5, srt[i + 1][0] - 0.04), srt[i][2])
    (ROOT / "captions.srt").write_text(
        "\n".join(f"{i}\n{fmt(a)} --> {fmt(b)}\n{wrap(t)}\n" for i, (a, b, t) in enumerate(srt, 1)),
        encoding="utf-8")
    wpm = words_total / (srt[-1][1] / 60)
    print(f"captions: {len(srt)} cues, last end {fmt(srt[-1][1])}, {wpm:.1f} WPM")

    (ROOT / "out/holds.json").write_text(json.dumps(holds, indent=1))
    (ROOT / "out/audio-plan.json").write_text(json.dumps(
        {"total": round(total, 6), "speed": round(speed, 4), "blocks": plan}, indent=1))
    print(f"holds: {holds}")


if __name__ == "__main__":
    main()
