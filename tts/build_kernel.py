#!/usr/bin/env python3
"""Canonical batch TTS kernel builder — KittenTTS 2 voice cloning of voice.m4a.

Canonical replacement for the VoxCPM2 pipelines (sha/sqli/idor kaggle-tts).
- segments come from manifest/segments.json ([{"id": ..., "text": ...}, ...])
- the full voice.m4a reference is base64-embedded (dataset mounts are unreliable)
- whisper picks a sentence-aligned ~15s prompt window + exact reference_text
- KittenTTS 2 clones from that single window; no other reference, no preset voices

Usage: python3 build_kernel.py
Writes kernel-batch/ (kernel.py + kernel-metadata.json) for `kaggle kernels push`.
"""

import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / "manifest" / "segments.json"
VOICE = Path("/home/thinh/proj/youtube/voice.m4a")
SLUG = "hajjilla/kitten-tts"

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

import soundfile as sf
import torch
from kittenml import KittenTTS

print("GPU count:", torch.cuda.device_count(), flush=True)

work = Path("/kaggle/working")
out_dir = work / "audio"
out_dir.mkdir(exist_ok=True)

voice_m4a = work / "voice.m4a"
voice_wav = work / "voice_full.wav"
voice_m4a.write_bytes(base64.b64decode(VOICE_B64))
sh([
    "ffmpeg", "-y", "-v", "error",
    "-i", str(voice_m4a),
    "-vn", "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le",
    str(voice_wav),
])

# KittenTTS 2 clones from a 5-30s single-speaker reference. Whisper picks a
# sentence-aligned ~15s window so reference_text matches the audio exactly.
from faster_whisper import WhisperModel

wm = WhisperModel("small", device="cuda", compute_type="float16")
wsegs, _ = wm.transcribe(str(voice_wav), language="en", beam_size=5, word_timestamps=True)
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
    voice_b64 = base64.b64encode(VOICE.read_bytes()).decode("ascii")

    seg_json = json.dumps(segments, ensure_ascii=True, separators=(",", ":"))
    src = TEMPLATE.replace("__SEGMENTS_JSON__", repr(seg_json)).replace(
        "__VOICE_B64__", voice_b64
    )

    out_dir = ROOT / "kernel-batch"
    out_dir.mkdir(exist_ok=True)
    (out_dir / "kernel.py").write_text(src, encoding="utf-8")

    metadata = {
        "id": SLUG,
        "title": "kitten-tts",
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
