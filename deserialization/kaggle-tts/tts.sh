#!/usr/bin/env bash
# Batch TTS via Kaggle GPU — KittenTTS 2 voice cloning of ../voice.m4a.
# Build kernel-batch/ from manifest/segments.json, push (triggers the run), poll
# until COMPLETE/ERROR, download + unzip to batch-out/.
#
# RESOURCE GUARD: run this ONLY inside
#   flock /home/thinh/proj/youtube/.kaggle.lock -c '.../tts.sh'
# (one Kaggle batch at a time on this box).
set -euo pipefail
cd "$(dirname "$0")"

SLUG=$(python3 -c "import build_kernel; print(build_kernel.SLUG)")

# 1. Build kernel dir
python3 build_kernel.py

# 2. Push (retry: Kaggle prints "Maximum batch GPU session count" and exits 0)
echo ">> pushing kernel $(date +%H:%M:%S)"
pushed=0
for attempt in $(seq 1 40); do
  out=$(kaggle kernels push -p kernel-batch 2>&1) || true
  echo "$out"
  if echo "$out" | grep -qi "Maximum batch GPU session count"; then
    echo "   session cap hit, waiting 90s (attempt $attempt)"
    sleep 90
    continue
  fi
  if echo "$out" | grep -qiE "Kernel version [0-9]+ (successfully )?pushed"; then
    pushed=1
    break
  fi
  echo "   push output unrecognised, retry in 30s (attempt $attempt)"
  sleep 30
done
if [ "$pushed" -ne 1 ]; then
  echo ">> PUSH FAILED after retries"
  exit 1
fi

# 3. Grace period so status() doesn't read the previous version's status
sleep 90

# 4. Poll (queue + kittenml download + generation; typically 5-20 min, queue can be hours)
echo ">> polling status $(date +%H:%M:%S)"
while true; do
  st=$(kaggle kernels status "$SLUG" 2>&1 | tail -1)
  case "$st" in
  *COMPLETE*)
    echo ">> run COMPLETE $(date +%H:%M:%S)"
    break
    ;;
  *ERROR* | *CANCEL*)
    echo ">> run FAILED: $st"
    rm -rf batch-out && mkdir -p batch-out
    kaggle kernels output "$SLUG" -p batch-out -o || true
    tail -80 batch-out/*.log 2>/dev/null || true
    exit 1
    ;;
  *)
    echo "$(date +%H:%M:%S)  queued/running..."
    ;;
  esac
  sleep 60
done

# 5. Download outputs (targeted: skip any stray files the kernel left in working)
rm -rf batch-out && mkdir -p batch-out
/usr/bin/python3 - <<PY
from kaggle.api.kaggle_api_extended import KaggleApi
api = KaggleApi(); api.authenticate()
api.kernels_output("$SLUG", path="batch-out",
                   file_pattern=r"(audio\.zip$|durations\.json$|\.log$)", page_size=20)
PY
[[ -f batch-out/audio.zip ]] || { echo ">> WARNING: no audio.zip in output"; exit 1; }

# 6. Extract per-segment wavs
unzip -o -q batch-out/audio.zip -d batch-out

echo ">> segments:"
python3 - <<'PY'
import json
from pathlib import Path

out = Path("batch-out")
dur = json.loads((out / "audio" / "durations.json").read_text())
wavs = sorted((out / "audio").glob("*.wav"))
print(f"  {len(wavs)} wav files, {len(dur)} durations")
missing = [k for k, v in dur.items() if not v]
for k, v in dur.items():
    wav = out / "audio" / f"{k}.wav"
    mark = "OK " if wav.exists() else "MISSING"
    print(f"  {mark} {k}: {v if v else '-'}")
print("  silent/failed:", missing)
PY
echo ">> done: $(pwd)/batch-out/audio/"
