#!/usr/bin/env python3
"""Canonical batch TTS kernel builder — KittenTTS 2 voice cloning of voice.m4a.

Canonical builder from /home/thinh/proj/youtube/tts/build_kernel.py, SLUG set to
hajjilla/protopoll-tts for this video (Prototype Pollution explainer). See ../tts/README.md for the reference rules.

Usage: python3 build_kernel.py
Writes kernel-batch/ (kernel.py + kernel-metadata.json) for `kaggle kernels push`.
"""

import base64
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent
MANIFEST = ROOT / "manifest" / "segments.json"
VOICE = Path("/home/thinh/proj/youtube/voice.m4a")
SLUG = "hajjilla/oauth-tts"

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
VOICE_EXT = "__VOICE_EXT__"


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

voice_src = work / f"voice_ref.{VOICE_EXT}"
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
# The NEW house voice.m4a is a JAPANESE clip: auto-detect the language instead
# of forcing English (forcing 'en' hallucinates an unrelated English paragraph
# over Japanese speech, which poisons the clone). A non-English transcript is
# expected and approved. Synthesis output stays English.
from faster_whisper import WhisperModel

wm = WhisperModel("small", device="cuda", compute_type="float16")
# pass decoded samples (16 kHz float32), NOT the file path: decode_audio()
# would hit av.open(metadata_errors=...) which PyAV >= 15 removed
import numpy as np  # noqa: E402
import re as _re  # noqa: E402

audio16, _sr16 = sf.read(str(voice_16k), dtype="float32", always_2d=False)
if audio16.ndim > 1:
    audio16 = audio16.mean(axis=1)
wsegs, winfo = wm.transcribe(audio16, beam_size=5, word_timestamps=True)
wsegs = list(wsegs)
print(
    "DETECTED_LANGUAGE:", getattr(winfo, "language", "?"),
    getattr(winfo, "language_probability", 0.0), flush=True,
)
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


def _norm_words(s):
    return _re.findall(r"[a-z0-9]+", s.lower())


def _asr_text(path, lang=None):
    tmp = work / "asr_16k.wav"
    sh(["ffmpeg", "-y", "-v", "error", "-i", str(path), "-vn", "-ac", "1",
        "-ar", "16000", "-c:a", "pcm_s16le", str(tmp)])
    a, _rt = sf.read(str(tmp), dtype="float32", always_2d=False)
    if a.ndim > 1:
        a = a.mean(axis=1)
    s, _i = wm.transcribe(a, language=lang, beam_size=5)
    return " ".join(x.text.strip() for x in s)


def _asr_score(target, got):
    t = set(_norm_words(target))
    if not t:
        return 1.0
    return len(t & set(_norm_words(got))) / len(t)


def _peak_db(path):
    a, _r = sf.read(str(path), dtype="float32", always_2d=False)
    if a.ndim > 1:
        a = a.mean(axis=1)
    pk = float(np.max(np.abs(a))) if len(a) else 0.0
    return 20.0 * np.log10(pk) if pk > 0 else -120.0


# A/B the reference conditioning on the first narration segment: a Japanese
# reference_text may be outside the model's text vocabulary, in which case the
# audio-only clone scores better. Pick empirically instead of guessing.
ref_text = reference_text
first_seg = next((s for s in segments if (s.get("text") or "").strip()), None)
if first_seg:
    best = None
    for label, rt in (("text", reference_text), ("audio", None)):
        try:
            kw = {"reference": str(prompt_wav)}
            if rt is not None:
                kw["reference_text"] = rt
            probe = model.generate(first_seg["text"], **kw)
            ppath = work / f"probe_{label}.wav"
            sf.write(str(ppath), probe, sr)
            heard = _asr_text(ppath, lang="en")
            score = _asr_score(first_seg["text"], heard)
            print(f"PROBE[{label}] score={score:.2f} peak={_peak_db(ppath):.1f}dB "
                  f"asr={heard[:140]!r}", flush=True)
            if best is None or score > best[1] + 0.05:
                best = (rt, score, label)
        except Exception as e:
            print(f"PROBE[{label}] failed: {e!r}", flush=True)
        torch.cuda.empty_cache()
    if best is not None:
        ref_text = best[0]
        print(f"CHOSEN reference mode: {best[2]} (score {best[1]:.2f})", flush=True)
    else:
        print("CHOSEN reference mode: audio (all probes failed)", flush=True)
        ref_text = None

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
            _kw = {"reference": str(prompt_wav)}
            if ref_text is not None:
                _kw["reference_text"] = ref_text
            try:
                audio = model.generate(text, **_kw)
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

# end-to-end self-check on the take we will actually ship: real speech (not a
# silent placeholder) and intelligible English matching the manifest text
for sid in [segments[0]["id"], segments[-1]["id"]]:
    p = out_dir / f"{sid}.wav"
    if p.exists() and durations.get(sid):
        tgt = next((s["text"] for s in segments if s["id"] == sid), "")
        heard = _asr_text(p, lang="en")
        print(f"CHECK {sid} peak={_peak_db(p):.1f}dB score={_asr_score(tgt, heard):.2f} "
              f"asr={heard[:160]!r}", flush=True)

zip_path = work / "audio.zip"
with zipfile.ZipFile(zip_path, "w", zipfile.ZIP_STORED) as z:
    for f in sorted(out_dir.iterdir()):
        z.write(f, f"audio/{f.name}")

total = sum(v for v in durations.values() if v)
print(f"DONE segments={len(durations)} failed={len(failed)} total_audio={total:.1f}s", flush=True)
"""


# Kaggle rejects a kernel source >= 1 megabyte. A raw voice.m4a base64 is
# ~2.8 MB for a long clip, so encode the reference as 24 kbps mono opus at
# 24 kHz first (speech-grade, plenty for a speaker embedding) and embed that.
# The kernel still decodes it with ffmpeg and lets whisper pick the window.
SRC_LIMIT = 900_000  # headroom under Kaggle's 1 MB source cap


def encode_voice(path: Path) -> tuple[str, str]:
    import subprocess
    import tempfile

    with tempfile.TemporaryDirectory() as td:
        for kbps in (24, 16, 12):
            out = Path(td) / f"voice_{kbps}.ogg"
            subprocess.run(
                [
                    "ffmpeg", "-y", "-v", "error", "-i", str(path),
                    "-vn", "-ac", "1", "-ar", "24000",
                    "-c:a", "libopus", "-b:a", f"{kbps}k", str(out),
                ],
                check=True,
            )
            b64 = base64.b64encode(out.read_bytes()).decode("ascii")
            if len(b64) < SRC_LIMIT:
                print(f"voice ref: opus {kbps} kbps, {len(b64) / 1e6:.2f} MB b64")
                return "ogg", b64
    # tiny fallback: keep the original bytes (only sane for short references)
    b64 = base64.b64encode(path.read_bytes()).decode("ascii")
    print(f"voice ref: raw {path.suffix}, {len(b64) / 1e6:.2f} MB b64")
    return path.suffix.lstrip("."), b64


def main() -> None:
    try:
        segments = json.loads(MANIFEST.read_text())
    except (OSError, ValueError) as exc:
        raise SystemExit(
            f"build_kernel: cannot read manifest {MANIFEST}: {exc}\n"
            f"  create manifest/segments.json ([{{\"id\": ..., \"text\": ...}}, ...])"
        ) from exc
    voice_ext, voice_b64 = encode_voice(VOICE)

    seg_json = json.dumps(segments, ensure_ascii=True, separators=(",", ":"))
    src = (
        TEMPLATE.replace("__SEGMENTS_JSON__", repr(seg_json))
        .replace("__VOICE_B64__", voice_b64)
        .replace("__VOICE_EXT__", voice_ext)
    )
    if len(src.encode("utf-8")) >= 1_000_000:
        raise SystemExit(
            f"build_kernel: kernel.py is {len(src.encode('utf-8')) / 1e6:.2f} MB "
            "(Kaggle caps at 1 MB) — shrink the voice reference"
        )

    out_dir = ROOT / "kernel-batch"
    out_dir.mkdir(exist_ok=True)
    (out_dir / "kernel.py").write_text(src, encoding="utf-8")

    metadata = {
        "id": SLUG,
        "title": "oauth-tts",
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
