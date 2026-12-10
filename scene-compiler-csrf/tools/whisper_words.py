#!/usr/bin/env python3
"""Whisper word-timestamp alignment for the race-conditions narration.

Writes out/words.json = [{"w": word, "start": s, "end": e, "prob": p}, ...]
(stdout log to tools/whisper.log). Reuses the cached Systran/faster-whisper
model when present; falls back to CPU int8 when CUDA/cuDNN is unavailable.
"""
import json
import sys
import time
import wave
from pathlib import Path

import numpy as np
from faster_whisper import WhisperModel

ROOT = Path(__file__).resolve().parent.parent
WAV = ROOT / "narration-real.wav"
OUT = ROOT / "out/words.json"

text = WAV.read_text if False else None


def read_wav(path: Path) -> np.ndarray:
    """16-bit PCM mono -> float32 [-1,1]. Keeps faster-whisper off `av`
    (the installed av 19 dropped the container API faster-whisper expects)."""
    with wave.open(str(path), "rb") as w:
        assert w.getnchannels() == 1, w.getnchannels()
        assert w.getsampwidth() == 2, w.getsampwidth()
        rate = w.getframerate()
        raw = w.readframes(w.getnframes())
    print(f"wav {rate} Hz, {len(raw) / 2 / rate:.3f} s", flush=True)
    audio = np.frombuffer(raw, dtype="<i2").astype(np.float32) / 32768.0
    if rate != 16000:
        # faster-whisper treats an ndarray as 16 kHz; resample with linear
        # interpolation so word timestamps land on the real master clock.
        n = int(round(len(audio) * 16000 / rate))
        audio = np.interp(
            np.arange(n) * (rate / 16000.0), np.arange(len(audio)), audio
        ).astype(np.float32)
        print(f"resampled {rate} -> 16000 Hz, {len(audio) / 16000:.3f} s", flush=True)
    return audio


def load():
    last = None
    for device, ctype in (("cuda", "float16"), ("cpu", "int8")):
        try:
            m = WhisperModel("small", device=device, compute_type=ctype,
                             download_root=str(Path.home() / ".cache/huggingface/hub"))
            print(f"model loaded on {device}/{ctype}", flush=True)
            return m, device
        except Exception as exc:  # noqa: BLE001
            last = exc
            print(f"{device} failed: {exc}", flush=True)
    raise SystemExit(f"no whisper backend: {last}")


def main() -> None:
    t0 = time.time()
    model, device = load()
    segments, info = model.transcribe(
        read_wav(WAV), language="en", word_timestamps=True,
        vad_filter=False, beam_size=5, condition_on_previous_text=False,
    )
    print(f"duration={info.duration:.2f}s language={info.language}", flush=True)
    words = []
    for si, seg in enumerate(segments):
        for w in seg.words or []:
            words.append({"w": w.word.strip(), "start": round(w.start, 3),
                          "end": round(w.end, 3), "prob": round(w.probability, 3)})
        print(f"seg {si:02d} [{seg.start:7.2f}-{seg.end:7.2f}] {seg.text.strip()[:90]}", flush=True)
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps({"device": device, "model": "small", "duration": info.duration,
                               "words": words}, indent=1))
    gaps = [words[i + 1]["start"] - words[i]["end"] for i in range(len(words) - 1)]
    print(f"words={len(words)} elapsed={time.time() - t0:.1f}s", flush=True)
    print(f"hmm max word gap={max(gaps):.2f}s median={sorted(gaps)[len(gaps)//2]:.3f}s", flush=True)


if __name__ == "__main__":
    main()
