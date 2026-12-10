#!/usr/bin/env bash
# poll kernel status until terminal; used as a notify hook
while true; do
  st=$(kaggle kernels status hajjilla/ssti-tts 2>&1 | tail -1)
  case "$st" in
    *COMPLETE*|*ERROR*|*CANCEL*) echo "KERNEL TERMINAL: $st"; exit 0;;
  esac
  sleep 60
done
