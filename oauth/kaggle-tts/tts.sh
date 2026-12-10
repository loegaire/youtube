#!/usr/bin/env bash
# Canonical batch TTS via Kaggle GPU — KittenTTS 2 voice cloning of voice.m4a.
# One command: build kernel-batch/ from manifest/segments.json + embedded voice.m4a,
# push (triggers the run), poll until COMPLETE/ERROR, download + unzip to batch-out/.
#
# OAuth variant: the house voice reference is a 129 s Japanese clip, so
#   - the builder embeds it as 24 kbps opus (Kaggle caps kernel source at 1 MB)
#   - the kernel auto-detects the reference language (Japanese transcript is expected)
#   - push RETRIES while the account is at the 2-batch-GPU-session cap
#   - the poll refuses a COMPLETE read until the new version has actually run,
#     and the download lands in batch-out-new/ and is verified before swapping
#     it over batch-out/ (a stale read must never clobber a good take).
#
# Usage: ./tts.sh            # slug comes from build_kernel.py
set -euo pipefail
cd "$(dirname "$0")"

SLUG=$(python3 -c "import build_kernel; print(build_kernel.SLUG)")

# 1. Build kernel dir
python3 build_kernel.py

# 2. Push (this triggers the run). Kaggle answers the 2-session cap with a
#    printed error and exit 0, so retry on the message itself.
echo ">> pushing kernel"
push_ok=0
for i in $(seq 1 60); do
  out=$(kaggle kernels push -p kernel-batch 2>&1 || true)
  echo "$out"
  if grep -qi "Maximum batch GPU session count" <<<"$out"; then
    echo ">> $(date +%H:%M:%S) GPU session slots busy (2 cap), retry #$i in 120 s"
    sleep 120
    continue
  fi
  if grep -qiE "error|denied|invalid" <<<"$out"; then
    echo ">> $(date +%H:%M:%S) push error, retry #$i in 60 s"
    sleep 60
    continue
  fi
  push_ok=1
  break
done
[ "$push_ok" -eq 1 ] || { echo ">> push never accepted"; exit 1; }

# 3. Grace period so status() doesn't read the previous version's status
sleep 90

# 4. Poll. Previous version is COMPLETE, so a COMPLETE reading only counts
#    after the new version has been observed QUEUED/RUNNING.
echo ">> polling status..."
seen_active=0
started=$(date +%s)
while true; do
  st=$(kaggle kernels status "$SLUG" 2>&1 | tail -1)
  case "$st" in
  *COMPLETE*)
    if [ "$seen_active" -eq 1 ]; then
      echo ">> run COMPLETE"
      break
    fi
    now=$(date +%s)
    if [ $((now - started)) -gt 2400 ]; then
      echo ">> never observed the new version running after 40 min: $st"
      exit 1
    fi
    echo "$(date +%H:%M:%S)  status still reads the previous COMPLETE, waiting..."
    ;;
  *QUEUED* | *RUNNING*)
    seen_active=1
    echo "$(date +%H:%M:%S)  queued/running..."
    ;;
  *ERROR* | *CANCEL*)
    echo ">> run FAILED: $st"
    rm -rf batch-out-new && mkdir -p batch-out-new
    kaggle kernels output "$SLUG" -p batch-out-new -o || true
    tail -60 batch-out-new/*.log 2>/dev/null || true
    exit 1
    ;;
  *)
    echo "$(date +%H:%M:%S)  $st"
    ;;
  esac
  sleep 60
done

# 5. Download outputs into a staging dir (targeted: skip stray files)
rm -rf batch-out-new && mkdir -p batch-out-new
/usr/bin/python3 - <<PY
from kaggle.api.kaggle_api_extended import KaggleApi
api = KaggleApi(); api.authenticate()
api.kernels_output("$SLUG", path="batch-out-new",
                   file_pattern=r"(audio\.zip$|durations\.json$|\.log$)", page_size=20)
PY
[[ -f batch-out-new/audio.zip ]] || { echo ">> WARNING: no audio.zip in output"; exit 1; }

# 6. Extract per-segment wavs
unzip -o -q batch-out-new/audio.zip -d batch-out-new

# 6b. Verify this take came from the NEW voice build before replacing batch-out/
LOG=$(ls batch-out-new/*.log 2>/dev/null | head -1)
if [ -n "$LOG" ]; then
  echo ">> take log: $LOG"
  grep -E "DETECTED_LANGUAGE|PROMPT_WINDOW|REFERENCE_TEXT|PROBE\[|CHOSEN|failed:|CHECK " "$LOG" | sed 's/^.*"data":"//' | cut -c1-220 || true
  grep -q "DETECTED_LANGUAGE" "$LOG" || { echo ">> STALE TAKE: log has no DETECTED_LANGUAGE (old kernel)"; exit 1; }
  grep -q "failed: \[\]" "$LOG" || { echo ">> take has failed segments — see log"; exit 1; }
  if grep -q 'DETECTED_LANGUAGE: ja' "$LOG"; then
    echo ">> reference language: ja (expected for the new voice)"
  fi
  grep -q "CHOSEN reference mode" "$LOG" || { echo ">> STALE TAKE: no A/B probe in log"; exit 1; }
else
  echo ">> WARNING: no kernel log downloaded"
  exit 1
fi

# 7. Swap in the verified take
rm -rf batch-out && mv batch-out-new batch-out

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
