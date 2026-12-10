#!/usr/bin/env bash
# Full TTS stage for this video: build kernel -> push (retry on slot error) ->
# poll -> targeted download -> unzip. Must run inside the shared FBI:
#   flock /home/thinh/proj/youtube/.kaggle.lock -c '<this script>'
set -euo pipefail
cd "$(dirname "$0")"

SLUG=$(python3 -c "import build_kernel; print(build_kernel.SLUG)")
echo ">> building kernel for $SLUG"
python3 build_kernel.py

echo ">> pushing kernel"
ok=0
for attempt in 1 2 3 4 5 6; do
  out=$(kaggle kernels push -p kernel-batch 2>&1) || true
  echo "$out"
  if grep -q "Maximum batch GPU session count" <<<"$out"; then
    echo ">> GPU session slot busy (attempt $attempt) — retrying in 120s"
    sleep 120
    continue
  fi
  if grep -qiE "error|failed|denied|unauthor" <<<"$out"; then
    echo ">> push reported an error (attempt $attempt) — retrying in 60s"
    sleep 60
    continue
  fi
  ok=1
  break
done
[[ "$ok" == 1 ]] || { echo ">> push never succeeded"; exit 1; }

echo ">> pushed; polling via wait-download.sh"
./wait-download.sh "$SLUG"
echo ">> TTS STAGE DONE"
