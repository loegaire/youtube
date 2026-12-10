#!/usr/bin/env bash
cd /home/thinh/proj/youtube/idor/kaggle-tts
sleep 90
while true; do
  st=$(kaggle kernels status hajjilla/idor-tts 2>&1 | tail -1)
  case "$st" in
    *COMPLETE*) echo COMPLETE >> poll-watch.log; break;;
    *ERROR*|*CANCEL*) echo "FAILED: $st" >> poll-watch.log; break;;
  esac
  sleep 45
done
if grep -q COMPLETE poll-watch.log; then
  rm -rf batch-out && mkdir -p batch-out
  kaggle kernels output hajjilla/idor-tts -p batch-out -o >> poll-watch.log 2>&1
  (cd batch-out && unzip -o -q audio.zip) >> poll-watch.log 2>&1
  echo DONE >> poll-watch.log
fi
