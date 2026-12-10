#!/usr/bin/env bash
# Poll an already-pushed batch kernel, then targeted-download + unzip its audio.
# Usage: ./wait-download.sh [slug]
set -euo pipefail
cd "$(dirname "$0")"
SLUG="${1:-hajjilla/bizlogic-tts}"

while true; do
  st=$(kaggle kernels status "$SLUG" 2>&1 | tail -1)
  case "$st" in
  *COMPLETE*)
    echo ">> run COMPLETE"
    break
    ;;
  *ERROR* | *CANCEL*)
    echo ">> run FAILED: $st"
    rm -rf err-out && mkdir -p err-out
    kaggle kernels output "$SLUG" -p err-out -o || true
    ls -la err-out
    tail -80 err-out/*.log 2>/dev/null || true
    exit 1
    ;;
  *)
    echo "$(date +%H:%M:%S)  $st"
    ;;
  esac
  sleep 60
done

rm -rf batch-out && mkdir -p batch-out
/usr/bin/python3 - "$SLUG" <<'PY'
import sys
from kaggle.api.kaggle_api_extended import KaggleApi
api = KaggleApi(); api.authenticate()
api.kernels_output(sys.argv[1], path="batch-out",
                   file_pattern=r"(audio\.zip$|durations\.json$|\.log$)", page_size=20)
PY
[[ -f batch-out/audio.zip ]] || { echo ">> WARNING: no audio.zip in output"; exit 1; }
unzip -o -q batch-out/audio.zip -d batch-out
python3 - <<'PY'
import json
from pathlib import Path
out = Path("batch-out")
dur = json.loads((out / "audio" / "durations.json").read_text())
wavs = sorted((out / "audio").glob("*.wav"))
print(f"  {len(wavs)} wav files, {len(dur)} durations")
for k, v in dur.items():
    wav = out / "audio" / f"{k}.wav"
    print(f"  {'OK ' if wav.exists() else 'MISSING'} {k}: {v if v else '-'}")
PY
echo ">> done: $(pwd)/batch-out/audio/"
