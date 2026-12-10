#!/usr/bin/env bash
# Poll an ALREADY-PUSHED Kaggle TTS kernel, then download + unzip its outputs.
# Use when the push already happened (tts.sh resumes at the poll stage). Never
# pushes a new version, so a live run is not reset.
# RESOURCE GUARD: run inside `flock /home/thinh/proj/youtube/.kaggle.lock -c '...'`.
set -euo pipefail
cd "$(dirname "$0")"

SLUG="${1:-$(python3 -c "import build_kernel; print(build_kernel.SLUG)")}"

echo ">> polling $SLUG $(date +%H:%M:%S)"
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
    echo "$(date +%H:%M:%S)  $st"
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
for k, v in dur.items():
    wav = out / "audio" / f"{k}.wav"
    mark = "OK " if wav.exists() else "MISSING"
    print(f"  {mark} {k}: {v if v else '-'}")
print("  silent/failed:", missing)
print("  total:", round(sum(v for v in dur.values() if v), 2), "s")
PY
echo ">> done: $(pwd)/batch-out/audio/"
