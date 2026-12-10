#!/usr/bin/env bash
# Poll hajjilla/oauth-tts (already pushed + RUNNING) then download + verify.
set -uo pipefail
cd /home/thinh/proj/youtube/oauth/kaggle-tts
SLUG=hajjilla/oauth-tts
LOG=tts-speed.log
say() { echo "[$(date +%H:%M:%S)] $*" >> "$LOG"; }
: > "$LOG"
say "watching $SLUG"
for i in $(seq 1 90); do
  st=$(kaggle kernels status "$SLUG" 2>&1 | tail -1)
  case "$st" in
    *COMPLETE*) say "COMPLETE"; break ;;
    *ERROR*|*CANCEL*) say "FAILED: $st"
      rm -rf batch-out-new && mkdir -p batch-out-new
      kaggle kernels output "$SLUG" -p batch-out-new -o || true
      tail -40 batch-out-new/*.log >> "$LOG" 2>/dev/null
      exit 1 ;;
    *) say "${st##*KernelWorkerStatus.}" ;;
  esac
  sleep 60
done
rm -rf batch-out-new && mkdir -p batch-out-new
/usr/bin/python3 - <<PY
from kaggle.api.kaggle_api_extended import KaggleApi
api = KaggleApi(); api.authenticate()
api.kernels_output("$SLUG", path="batch-out-new",
                   file_pattern=r"(audio\.zip$|durations\.json$|\.log$)", page_size=20)
PY
[[ -f batch-out-new/audio.zip ]] || { say "no audio.zip"; exit 1; }
unzip -o -q batch-out-new/audio.zip -d batch-out-new
LOGK=$(ls batch-out-new/*.log 2>/dev/null | head -1)
grep -E "DETECTED_LANGUAGE|CHOSEN|failed:|atempo|DONE segments" "$LOGK" | sed 's/^.*"data":"//' | cut -c1-200 >> "$LOG" || true
grep -q "DETECTED_LANGUAGE" "$LOGK" || { say "STALE TAKE (no DETECTED_LANGUAGE)"; exit 1; }
grep -q "failed: \[\]" "$LOGK" || { say "take has failures"; exit 1; }
rm -rf batch-out && mv batch-out-new batch-out
say "swapped batch-out; durations:"
cat batch-out/audio/durations.json >> "$LOG"
say DONE
