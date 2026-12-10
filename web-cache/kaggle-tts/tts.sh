#!/usr/bin/env bash
# Canonical batch TTS via Kaggle GPU — KittenTTS 2 voice cloning of voice.m4a.
# One command: build kernel-batch/ from manifest/segments.json + embedded voice.m4a,
# push (triggers the run), poll until COMPLETE/ERROR, download + unzip to batch-out/.
#
# Usage: ./tts.sh            # slug comes from build_kernel.py (edit per video)
set -euo pipefail
cd "$(dirname "$0")"

SLUG=$(python3 -c "import build_kernel; print(build_kernel.SLUG)")

# 1. Build kernel dir
python3 build_kernel.py

# 2. Push (this triggers the run). Kaggle caps concurrent batch GPU sessions;
# keep retrying instead of dying when another session is still queued/running.
echo ">> pushing kernel"
while true; do
  out=$(kaggle kernels push -p kernel-batch 2>&1 || true)
  echo "$out" | tail -2
  if echo "$out" | grep -qi "push error\|maximum batch gpu session"; then
    echo "$(date +%H:%M:%S)  GPU session slot busy — retrying in 180s"
    sleep 180
    continue
  fi
  break
done

# 3. Grace period so status() doesn't read the previous version's status
sleep 90

# 4. Poll (queue + kittenml download + generation; typically 5-20 min total)
echo ">> polling status..."
while true; do
  st=$(kaggle kernels status "$SLUG" 2>&1 | tail -1)
  case "$st" in
  *COMPLETE*)
    echo ">> run COMPLETE"
    break
    ;;
  *ERROR* | *CANCEL*)
    echo ">> run FAILED: $st"
    rm -rf batch-out && mkdir -p batch-out
    kaggle kernels output "$SLUG" -p batch-out -o || true
    tail -60 batch-out/*.log 2>/dev/null || true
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
for k, v in dur.items():
    wav = out / "audio" / f"{k}.wav"
    mark = "OK " if wav.exists() else "MISSING"
    print(f"  {mark} {k}: {v if v else '-'}")
PY
echo ">> done: $(pwd)/batch-out/audio/"
