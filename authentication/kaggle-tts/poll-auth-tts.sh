#!/usr/bin/env bash
# Poll hajjilla/auth-tts until COMPLETE, then download + verify the 17 wavs.
# The kernel is already pushed and queued (13:17), so this does NOT re-push.
# Run detached: setsid nohup flock /home/thinh/proj/youtube/.kaggle.lock -c '...' &
set -uo pipefail
cd /home/thinh/proj/youtube/authentication/kaggle-tts
SLUG=hajjilla/auth-tts
LOG=tts-poll2.log

say() { echo "[$(date +%H:%M:%S)] $*" | tee -a "$LOG"; }
tick=0
beat() { tick=$((tick+1)); echo "{\"progress\":{\"current\":$tick,\"message\":\"$1\"}}"; }
: > "$LOG"

say "watching $SLUG"
while true; do
  st=$(kaggle kernels status "$SLUG" 2>&1 | tail -1)
  case "$st" in
  *COMPLETE*)
    say "COMPLETE"
    break
    ;;
  *ERROR* | *CANCEL*)
    say "FAILED: $st"
    rm -rf batch-out && mkdir -p batch-out
    kaggle kernels output "$SLUG" -p batch-out -o || true
    tail -60 batch-out/*.log 2>/dev/null | tee -a "$LOG"
    exit 1
    ;;
  *QUEUED* | *RUNNING*)
    say "${st##*KernelWorkerStatus.}"
    beat "${st##*KernelWorkerStatus.}"
    ;;
  *)
    say "unrecognised status: $st"
    ;;
  esac
  sleep 60
done

rm -rf batch-out && mkdir -p batch-out
/usr/bin/python3 - <<PY 2>&1 | tee -a "$LOG"
from kaggle.api.kaggle_api_extended import KaggleApi
api = KaggleApi(); api.authenticate()
api.kernels_output("$SLUG", path="batch-out",
                   file_pattern=r"(audio\\.zip$|durations\\.json$|\\.log$)", page_size=20)
PY
[[ -f batch-out/audio.zip ]] || { say "no audio.zip in output"; exit 1; }
unzip -o -q batch-out/audio.zip -d batch-out
/usr/bin/python3 - <<'PY' 2>&1 | tee -a "$LOG"
import json, pathlib
out = pathlib.Path("batch-out")
dur = json.loads((out / "audio" / "durations.json").read_text())
wavs = sorted((out / "audio").glob("*.wav"))
bad = [k for k, v in dur.items() if not v]
print(f"{len(wavs)} wav, {len(dur)} durations, failed={bad}, total={sum(v for v in dur.values() if v):.1f}s")
print("SILENT" if bad else "OK")
PY
say "DONE"
