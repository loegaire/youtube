#!/usr/bin/env bash
# Push the idor batch TTS kernel, poll until complete, download + unzip segments.
# Output: batch-out/audio/seg_*.wav + durations.json
set -uo pipefail
cd "$(dirname "$0")"

KERNEL_SLUG="hajjilla/idor-tts"
MAX_WAIT_S=5400

echo ">> pushing batch kernel"
kaggle kernels push -p kernel-batch || exit 1

sleep 90

echo ">> polling status (queue + run can take 10-40 min)..."
start=$(date +%s)
while true; do
  st=$(kaggle kernels status "$KERNEL_SLUG" 2>&1 | tail -1)
  case "$st" in
    *COMPLETE*)
      echo ">> run COMPLETE"
      break
      ;;
    *ERROR*|*CANCEL*)
      echo ">> run FAILED: $st"
      rm -rf output && mkdir -p output
      kaggle kernels output "$KERNEL_SLUG" -p output -o || true
      cat output/*.log 2>/dev/null | tail -40 || true
      exit 1
      ;;
  esac
  now=$(date +%s)
  if (( now - start > MAX_WAIT_S )); then
    echo ">> TIMEOUT after ${MAX_WAIT_S}s; last status: $st"
    exit 2
  fi
  echo "$(date +%H:%M:%S)  queued/running... ($st)"
  sleep 60
done

echo ">> downloading output"
rm -rf batch-out && mkdir -p batch-out
kaggle kernels output "$KERNEL_SLUG" -p batch-out -o || exit 1
cd batch-out
unzip -o -q audio.zip || echo ">> WARNING: audio.zip unzip failed"
ls audio/ | head -5
echo ">> DONE: $(du -sh audio 2>/dev/null | cut -f1) in audio/"
