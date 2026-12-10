#!/usr/bin/env bash
# One-command batch TTS via Kaggle GPU (VoxCPM2 voice cloning): all 15 scene
# segments in a single kernel run. Adapted from sha/kaggle-tts/tts.sh.
#
# Usage: ./tts.sh
#   1. (re)builds kernel-batch/ from manifest/segments.json + embedded voice.m4a
#   2. pushes the kernel (this triggers the run)
#   3. polls status until COMPLETE / ERROR / CANCEL
#   4. downloads output, extracts audio.zip + durations.json into output/
set -euo pipefail
cd "$(dirname "$0")"

KERNEL_SLUG="hajjilla/sqli-tts"

# 1. Build kernel dir
python3 build_batch_kernel.py

# 2. Push (this triggers the run)
echo ">> pushing kernel"
kaggle kernels push -p kernel-batch

# 3. Grace period so status() doesn't read the previous version's status
sleep 90

# 4. Poll (queue + VoxCPM2 model download + 15 segments can take a while)
echo ">> polling status (queue + model download + generation can take 30-60 min)..."
while true; do
  st=$(kaggle kernels status "$KERNEL_SLUG" 2>&1 | tail -1)
  case "$st" in
  *COMPLETE*)
    echo ">> run COMPLETE"
    break
    ;;
  *ERROR* | *CANCEL*)
    echo ">> run FAILED: $st"
    rm -rf output && mkdir -p output
    kaggle kernels output "$KERNEL_SLUG" -p output -o || true
    cat output/*.log 2>/dev/null | tail -60 || true
    exit 1
    ;;
  *)
    echo "$(date +%H:%M:%S)  queued/running..."
    ;;
  esac
  sleep 60
done

# 5. Download outputs
rm -rf output && mkdir -p output
kaggle kernels output "$KERNEL_SLUG" -p output -o

if [[ ! -f output/durations.json ]]; then
  echo ">> WARNING: no durations.json in kernel output"
  ls -la output/
  exit 1
fi

# 6. Extract per-segment wavs
if [[ -f output/audio.zip ]]; then
  unzip -o -j output/audio.zip -d output/audio
fi

echo ">> segments:"
python3 - <<'PY'
import json
from pathlib import Path

out = Path("output")
dur = json.loads((out / "durations.json").read_text())
wavs = sorted((out / "audio").glob("*.wav"))
print(f"  {len(wavs)} wav files, {len(dur)} durations")
for k, v in dur.items():
    wav = out / "audio" / f"{k}.wav"
    mark = "OK " if wav.exists() else "MISSING"
    print(f"  {mark} {k}: {v:.1f}s")
PY
echo ">> done: $(pwd)/output/audio/"
