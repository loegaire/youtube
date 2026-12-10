#!/usr/bin/env bash
# RESOURCE GUARD: whole TTS stage (push + poll + download) inside the shared
# .kaggle.lock so parallel video builds cannot fight over the 2 GPU slots.
set -euo pipefail
cd "$(dirname "$0")"
exec flock /home/thinh/proj/youtube/.kaggle.lock -c './tts.sh > tts-run.log 2>&1'
