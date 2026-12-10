#!/usr/bin/env python3
"""ASR-verify every TTS segment against its manifest text (whole batch).

Whisper 'small' on CPU int8 (the local GPU has 6 GB and is reserved for
rendering). Writes out/tts-asr.json with, per segment, the transcript, a word
diff ratio against the manifest text and the words that differ, then prints a
summary. A segment is FLAGGED when the diff ratio exceeds 0.18 or more than two
of the manifest's content words are missing.
"""
from __future__ import annotations

import json
import re
import sys
import wave
from difflib import SequenceMatcher
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
AUDIO = ROOT / "kaggle-tts/batch-out/audio"
MANIFEST = ROOT / "kaggle-tts/manifest/segments.json"


def read(path: Path) -> np.ndarray:
    with wave.open(str(path), "rb") as w:
        assert w.getsampwidth() == 2
        rate = w.getframerate()
        raw = w.readframes(w.getnframes())
    a = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    if a.ndim > 1:
        a = a.mean(axis=1)
    if rate != 16000:
        n = int(round(len(a) * 16000 / rate))
        a = np.interp(np.arange(n) * (rate / 16000.0), np.arange(len(a)), a).astype(np.float32)
    return a


def norm(s: str) -> list[str]:
    return re.findall(r"[a-z0-9]+", s.lower())


def main() -> None:
    segs = {s["id"]: s["text"] for s in json.loads(MANIFEST.read_text())}
    model = WhisperModel("small", device="cpu", compute_type="int8",
                         download_root=str(Path.home() / ".cache/huggingface/hub"))
    out = []
    bad = []
    for sid in sorted(segs):
        wav = AUDIO / f"{sid}.wav"
        parts, info = model.transcribe(read(wav), language="en", beam_size=5,
                                       word_timestamps=False, vad_filter=False,
                                       condition_on_previous_text=False)
        got = " ".join(p.text.strip() for p in parts).strip()
        want = norm(segs[sid])
        have = norm(got)
        sm = SequenceMatcher(None, want, have, autojunk=False)
        ratio = 1.0 - sm.ratio() if want else 0.0
        # content words of the manifest missing from the transcript
        stop = set("a an the and or of to in on for with that this is are was were be as at by it its from "
                   "your their they them we you our i he she his her there here what which who when while then "
                   "than so such not no do does did has have had will would can could should may might must".split())
        missing = [w for w in dict.fromkeys(want) if w not in stop and len(w) >= 4 and w not in have]
        flag = ratio > 0.18 or len(missing) > 2
        out.append({"id": sid, "dur": round(len(read(wav)) / 16000, 2), "asr": got,
                    "ratio": round(ratio, 3), "missing": missing, "flag": flag})
        if flag:
            bad.append(sid)
        print(f"{sid} ratio={ratio:.3f} missing={missing[:6]} {'FLAG' if flag else 'ok'} :: {got[:120]}", flush=True)
    (ROOT / "out").mkdir(exist_ok=True)
    (ROOT / "out/tts-asr.json").write_text(json.dumps(out, indent=1))
    print(f"\nsegments={len(out)} flagged={bad if bad else 'none'}")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
