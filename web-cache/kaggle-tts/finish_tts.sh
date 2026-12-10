#!/usr/bin/env bash
# Poll an already-pushed TTS kernel and download its output.
# Usage: ./finish_tts.sh  (SLUG comes from build_kernel.py)
set -euo pipefail
cd "$(dirname "$0")"
SLUG=$(python3 -c "import build_kernel; print(build_kernel.SLUG)")

echo ">> polling $SLUG"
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
    tail -80 batch-out/*.log 2>/dev/null || true
    exit 1
    ;;
  *)
    echo "$(date +%H:%M:%S)  queued/running..."
    ;;
  esac
  sleep 60
done

rm -rf batch-out && mkdir -p batch-out
/usr/bin/python3 - <<PY
from kaggle.api.kaggle_api_extended import KaggleApi
api = KaggleApi(); api.authenticate()
api.kernels_output("$SLUG", path="batch-out",
                   file_pattern=r"(audio\.zip$|durations\.json$|\.log$)", page_size=20)
PY
[[ -f batch-out/audio.zip ]] || { echo ">> WARNING: no audio.zip in output"; exit 1; }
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
print("  missing durations:", missing or "none")
for k, v in dur.items():
    wav = out / "audio" / f"{k}.wav"
    mark = "OK " if wav.exists() else "MISSING"
    print(f"  {mark} {k}: {v if v else '-'}")
PY
echo ">> done: $(pwd)/batch-out/audio/"
