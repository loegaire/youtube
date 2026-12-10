#!/usr/bin/env python3
"""Whisper-align the narration: per-word [start,end] floats for the focus audit."""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

wav = Path(sys.argv[1] if len(sys.argv) > 1 else "/home/thinh/proj/youtube/oauth/narration-real.wav")
out = Path(sys.argv[2] if len(sys.argv) > 2 else "out/words.json")

model = WhisperModel("small", device="cpu", compute_type="int8", cpu_threads=12)
raw = subprocess.run(
    ["ffmpeg", "-v", "error", "-i", str(wav), "-f", "s16le", "-ac", "1", "-ar", "16000", "-"],
    check=True, capture_output=True).stdout
audio = np.frombuffer(raw, np.int16).astype(np.float32) / 32768.0
segments, info = model.transcribe(audio, beam_size=5, word_timestamps=True,
                                  vad_filter=False, language="en")
words = []
segs = []
for s in segments:
    segs.append({"start": round(s.start, 3), "end": round(s.end, 3), "text": s.text.strip()})
    for w in (s.words or []):
        words.append({"w": w.word.strip(), "start": round(w.start, 3),
                      "end": round(w.end, 3), "p": round(w.probability, 3)})
    print(f"[{s.start:8.2f}-{s.end:8.2f}] {s.text.strip()}", flush=True)

out.parent.mkdir(parents=True, exist_ok=True)
out.write_text(json.dumps({"language": info.language, "duration": info.duration,
                           "segments": segs, "words": words}, indent=1, ensure_ascii=False))
print(f"words={len(words)} segments={len(segs)} -> {out}")
