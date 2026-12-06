import re
from pathlib import Path
import subprocess
import torch
import soundfile as sf
import os
import sys

# House TTS since the 2026-11-26 bake-off: KittenTTS 2 (see /home/thinh/proj/youtube/tts/README.md)
os.environ.setdefault("HF_HOME", "/home/thinh/proj/youtube/.kitten-models")
os.environ.setdefault("HF_HUB_DISABLE_TELEMETRY", "1")

import subprocess as _sp
_sp.run([sys.executable, "-m", "pip", "install", "-q", "-U", "kittenml", "soundfile"], check=True)

from kittenml import KittenTTS

scenes = [
    'intro.tsx', 'gfMath.tsx', 'stateMatrix.tsx', 'subBytes.tsx',
    'shiftRows.tsx', 'mixColumns.tsx', 'addRoundKey.tsx', 'keyExpansion.tsx',
    'roundStructure.tsx', 'walkthrough.tsx', 'decryption.tsx', 'conclusion.tsx'
]
lines = []
for idx, scene in enumerate(scenes):
    p = Path('/home/thinh/proj/youtube/aes/project/src/scenes') / scene
    content = p.read_text()
    for m in re.finditer(r"showCaption\([^,]+,\s*'([^']+)',\s*([0-9.]+)\)", content):
        lines.append({
            'id': f"{idx:02d}_{len(lines):02d}",
            'text': m.group(1),
            'duration': float(m.group(2))
        })

REFERENCE = Path('/home/thinh/proj/youtube/voice.m4a')
OUTPUT_DIR = Path('/home/thinh/proj/youtube/aes/project/audio/kitten-clips')
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

# KittenTTS 2 clones from a 5-30s sentence-aligned window of voice.m4a; the window
# below is the whisper-aligned cut from the 2026-11-26 bake-off (prep.json windows_large.w15)
REF_WAV = Path('/home/thinh/proj/youtube/tts-voice-bakeoff/prep/w15.wav')
REF_TEXT = ("the quiet hum of the afternoon was interrupted only by the rhythmic "
            "clicking of the garden gate a sound that seemed to echo through the "
            "stillness of the valley it is truly fascinating how a simple sequence "
            "of words can carry such distinct weight")
if not REF_WAV.exists():
    REF_WAV = OUTPUT_DIR / "ref_window.wav"
    _sp.run(["ffmpeg", "-y", "-v", "error", "-ss", "1.17", "-to", "16.09", "-i",
             str(REFERENCE), "-vn", "-ac", "1", "-ar", "24000", "-c:a", "pcm_s16le",
             str(REF_WAV)], check=True)

print("Loading model...")
torch.set_num_threads(2)
torch.set_num_interop_threads(1)
try:
    model = KittenTTS("KittenML/kitten-tts-2", backend="torch", device="cuda")
except Exception as exc:
    print(f"cuda load failed ({exc!r}); falling back to cpu", file=sys.stderr)
    model = KittenTTS("KittenML/kitten-tts-2", backend="torch", device="cpu")

concat_file = OUTPUT_DIR / "concat.txt"
concat_lines = []

for entry in lines:
    segment_id = entry['id']
    text = entry['text']
    target_duration = entry['duration']
    
    raw = OUTPUT_DIR / f"{segment_id}-raw.wav"
    fitted = OUTPUT_DIR / f"{segment_id}.wav"
    
    print(f"Generating {segment_id}...")
    with torch.inference_mode():
        try:
            wav = model.generate(text, reference=str(REF_WAV), reference_text=REF_TEXT)
        except TypeError:
            wav = model.generate(text, reference=str(REF_WAV))
    sf.write(str(raw), wav, model.sample_rate)
    
    res = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "default=noprint_wrappers=1:nokey=1", str(raw)], capture_output=True, text=True, check=True)
    raw_duration = float(res.stdout.strip())
    
    tempo = max(1.0, raw_duration / target_duration)
    filters = []
    if tempo > 1.001:
        filters.append(f"atempo={tempo:.6f}")
    filters.extend([
        "loudnorm=I=-18:TP=-1.5:LRA=7",
        "apad",
        f"atrim=duration={target_duration:.3f}",
    ])
    
    subprocess.run([
        "ffmpeg", "-y", "-v", "error", "-i", str(raw),
        "-af", ",".join(filters), "-ar", "44100", "-ac", "2",
        "-c:a", "pcm_s16le", str(fitted),
    ], check=True)
    
    concat_lines.append(f"file '{fitted.name}'")

concat_file.write_text("\n".join(concat_lines) + "\n")

final_output = Path('/home/thinh/proj/youtube/aes/project/audio/narration.wav')
subprocess.run([
    "ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", str(concat_file),
    "-ar", "44100", "-ac", "2", "-c:a", "pcm_s16le", str(final_output)
], check=True, cwd=str(OUTPUT_DIR))

print(f"Done! Created {final_output}")
