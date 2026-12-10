#!/usr/bin/env python3
"""Canonical batch TTS kernel builder — KittenTTS 2 voice cloning of voice.m4a.

Canonical builder from /home/thinh/proj/youtube/tts/build_kernel.py, SLUG set to
hajjilla/graphql-tts for this video (GraphQL API vulnerabilities explainer). See ../tts/README.md
for the reference rules. NOTE: the current voice.m4a is a 129 s Japanese clip;
whisper AUTO-DETECTS the language so reference_text matches the reference audio.

Usage: python3 build_kernel.py
Writes kernel-batch/ (kernel.py + kernel-metadata.json) for `kaggle kernels push`.
"""

import base64
import json
import subprocess
import tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / "manifest" / "segments.json"
VOICE = Path("/home/thinh/proj/youtube/voice.m4a")
SLUG = "hajjilla/graphql-tts"

TEMPLATE = """# ruff: noqa: E402
# pyright: reportMissingImports=false
# pylint: disable=wrong-import-position
import base64
import json
import subprocess
import sys
import zipfile
from pathlib import Path

SEGMENTS_JSON = __SEGMENTS_JSON__
VOICE_B64 = "__VOICE_B64__"


def sh(cmd):
    print("+", " ".join(cmd), flush=True)
    return subprocess.run(cmd, check=True)


sh([sys.executable, "-m", "pip", "install", "-q", "-U", "kittenml", "soundfile", "faster-whisper"])
# newer PyAV dropped av.open(metadata_errors=...) which faster-whisper's
# decode_audio() still passes; we also feed decoded samples instead (below)
sh([sys.executable, "-m", "pip", "install", "-q", "-U", "av==14.1.0"])
# ctranslate2 (faster-whisper) dlopens libcublas/libcudnn by soname; the image
# no longer ships them, so expose the pip nvidia libs system-wide
sh([sys.executable, "-m", "pip", "install", "-q", "-U", "nvidia-cublas-cu12", "nvidia-cudnn-cu12"])

import glob as _glob  # noqa: E402
import os  # noqa: E402
import site as _site  # noqa: E402

_sp = _site.getsitepackages()[0]
for _src in _glob.glob(_sp + "/nvidia/*/lib/*.so*"):
    try:
        os.symlink(_src, "/usr/local/lib/" + os.path.basename(_src))
    except FileExistsError:
        pass
# refresh the loader cache, then preload cublas/cudnn by absolute path so
# ctranslate2's soname lookups (libcublas.so.12, libcudnn.so.9) resolve
subprocess.run(["ldconfig"], check=False)
import ctypes  # noqa: E402

for _lib in _glob.glob(_sp + "/nvidia/*/lib/*.so.12*") + _glob.glob(_sp + "/nvidia/*/lib/*.so.9*"):
    try:
        ctypes.CDLL(_lib, mode=ctypes.RTLD_GLOBAL)
    except OSError as _e:
        print("preload skipped:", _lib, repr(_e), flush=True)

import soundfile as sf
import torch
from kittenml import KittenTTS

print("GPU count:", torch.cuda.device_count(), flush=True)

work = Path("/kaggle/working")
out_dir = work / "audio"
out_dir.mkdir(exist_ok=True)

voice_src = work / "voice.opus"
voice_wav = work / "voice_full.wav"
voice_src.write_bytes(base64.b64decode(VOICE_B64))
sh([
    "ffmpeg", "-y", "-v", "error",
    "-i", str(voice_src),
    "-vn", "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le",
    str(voice_wav),
])
voice_16k = work / "voice_16k.wav"
sh([
    "ffmpeg", "-y", "-v", "error",
    "-i", str(voice_src),
    "-vn", "-ac", "1", "-ar", "16000", "-c:a", "pcm_s16le",
    str(voice_16k),
])

# KittenTTS 2 clones from a 5-30s single-speaker reference. Whisper picks a
# sentence-aligned ~15s window so reference_text matches the audio exactly.
from faster_whisper import WhisperModel

wm = WhisperModel("small", device="cuda", compute_type="float16")
# pass decoded samples (16 kHz float32), NOT the file path: decode_audio()
# would hit av.open(metadata_errors=...) which PyAV >= 15 removed
import numpy as np  # noqa: E402

audio16, _sr16 = sf.read(str(voice_16k), dtype="float32", always_2d=False)
if audio16.ndim > 1:
    audio16 = audio16.mean(axis=1)
wsegs, winfo = wm.transcribe(audio16, language=None, beam_size=5, word_timestamps=True)
print("DETECTED_LANGUAGE:", winfo.language, f"({winfo.language_probability:.2f})", flush=True)
wsegs = list(wsegs)
print("FULL TRANSCRIPT:", " ".join(s.text.strip() for s in wsegs), flush=True)

cands = []
for i in range(len(wsegs)):
    for j in range(i, len(wsegs)):
        d = wsegs[j].end - wsegs[i].start
        if 5.0 <= d <= 30.0:
            cands.append((abs(d - 15.0), i, j))
        elif d > 30.0:
            break
if not cands:
    raise RuntimeError("no valid sentence-aligned prompt window in reference audio")
_, wi, wj = min(cands)
p0, p1 = wsegs[wi].start, wsegs[wj].end
reference_text = " ".join(wsegs[k].text.strip() for k in range(wi, wj + 1)).strip()
print(f"PROMPT_WINDOW: [{p0:.3f} -> {p1:.3f}] dur={p1 - p0:.2f}s", flush=True)
print("REFERENCE_TEXT:", repr(reference_text), flush=True)
if not reference_text:
    raise RuntimeError("empty whisper transcript of reference audio")

prompt_wav = work / "prompt.wav"
sh([
    "ffmpeg", "-y", "-v", "error",
    "-ss", f"{p0:.3f}", "-to", f"{p1:.3f}",
    "-i", str(voice_wav),
    "-vn", "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le",
    str(prompt_wav),
])

model = KittenTTS("KittenML/kitten-tts-2")
sr = model.sample_rate

try:
    segments = json.loads(SEGMENTS_JSON)
except json.JSONDecodeError as e:
    raise RuntimeError(f"embedded segments manifest is not valid JSON: {e}") from e
durations = {}
failed = []

for i, seg in enumerate(segments):
    sid = seg["id"]
    text = seg["text"]
    if not text.strip():
        durations[sid] = None
        print(f"[{i + 1}/{len(segments)}] {sid}: (no narration, skipped)", flush=True)
        continue
    ok = False
    for attempt in range(3):
        try:
            try:
                audio = model.generate(text, reference=str(prompt_wav),
                                       reference_text=reference_text)
            except TypeError:
                audio = model.generate(text, reference=str(prompt_wav))
            raw = out_dir / f"{sid}.raw.wav"
            sf.write(str(raw), audio, sr)
            sped = out_dir / f"{sid}.wav"
            sh(["ffmpeg", "-y", "-v", "error", "-i", str(raw),
                "-filter:a", "atempo=1.25", "-c:a", "pcm_s16le", str(sped)])
            import wave as _wv
            with _wv.open(str(sped)) as _f:
                durations[sid] = round(_f.getnframes() / _f.getframerate(), 3)
            print(f"[{i + 1}/{len(segments)}] {sid}: {durations[sid]:.2f}s", flush=True)
            ok = True
            break
        except Exception as e:
            print(f"{sid} attempt {attempt + 1} failed: {repr(e)}", flush=True)
            torch.cuda.empty_cache()
    if not ok:
        durations[sid] = None
        failed.append(sid)
    if (i + 1) % 5 == 0:
        torch.cuda.empty_cache()

(out_dir / "durations.json").write_text(json.dumps(durations, indent=1))
print("failed:", failed, flush=True)

zip_path = work / "audio.zip"
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_STORED) as z:
    for f in sorted(out_dir.iterdir()):
        z.write(f, f"audio/{f.name}")

total = sum(v for v in durations.values() if v)
print(f"DONE segments={len(durations)} failed={len(failed)} total_audio={total:.1f}s", flush=True)
"""


def main() -> None:
    try:
        segments = json.loads(MANIFEST.read_text())
    except (OSError, ValueError) as exc:
        raise SystemExit(
            f"build_kernel: cannot read manifest {MANIFEST}: {exc}\n"
            f"  create manifest/segments.json ([{{\"id\": ..., \"text\": ...}}, ...])"
        ) from exc
    # Embed a 24 kbps mono opus transcode of the reference: raw m4a as base64
    # pushed kernel.py past Kaggle's SaveKernel request limit (HTTP 400).
    with tempfile.TemporaryDirectory() as td:
        opus = Path(td) / "voice.opus"
        subprocess.run(
            ["ffmpeg", "-y", "-v", "error", "-i", str(VOICE), "-vn",
             "-ac", "1", "-ar", "24000", "-c:a", "libopus", "-b:a", "24k", str(opus)],
            check=True,
        )
        voice_b64 = base64.b64encode(opus.read_bytes()).decode("ascii")

    seg_json = json.dumps(segments, ensure_ascii=True, separators=(",", ":"))
    src = TEMPLATE.replace("__SEGMENTS_JSON__", repr(seg_json)).replace(
        "__VOICE_B64__", voice_b64
    )

    out_dir = ROOT / "kernel-batch"
    out_dir.mkdir(exist_ok=True)
    (out_dir / "kernel.py").write_text(src, encoding="utf-8")

    metadata = {
        "id": SLUG,
        "title": "graphql-tts",
        "code_file": "kernel.py",
        "language": "python",
        "kernel_type": "script",
        "is_private": True,
        "enable_gpu": True,
        "enable_internet": True,
        "machine_shape": "NvidiaTeslaT4",
        "dataset_sources": [],
        "competition_sources": [],
        "kernel_sources": [],
        "model_sources": [],
    }
    (out_dir / "kernel-metadata.json").write_text(json.dumps(metadata, indent=2) + "\n")
    print(f"built {out_dir}/kernel.py ({len(src)} bytes, {len(segments)} segments)")


if __name__ == "__main__":
    main()
