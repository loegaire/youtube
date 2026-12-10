#!/usr/bin/env bash
# Run every release gate on the rendered master and log each output verbatim.
# Usage: scripts/run-gates.sh
set -uo pipefail
ROOT=/home/thinh/proj/youtube/scene-compiler-graphql
SK=/home/thinh/.hermes/skills/youtube-video-pipeline/scripts
MASTER=$ROOT/output/graphql-explained.mp4
cd "$ROOT" || exit 1

echo "=== gate 1: verify_master.py ==="
/usr/bin/python3 "$SK/verify_master.py" "$MASTER" \
  --scenes-dir "$ROOT/src/scenes" --scenes-manifest "$ROOT/out/beat-manifest.json" \
  > verify_master.log 2>&1
echo "exit=$?  -> verify_master.log"
tail -40 verify_master.log

echo "=== gate 2: qa_coverage.py ==="
/usr/bin/python3 "$SK/qa_coverage.py" "$MASTER" --captions "$ROOT/captions.srt" \
  --scenes-dir "$ROOT/src/scenes" > qa_coverage.log 2>&1
echo "exit=$?  -> qa_coverage.log"
tail -30 qa_coverage.log

echo "=== gate 3: focus_audit.py (every beat) ==="
/usr/bin/python3 tools/focus_audit.py "$MASTER" \
  --manifest "$ROOT/out/beat-manifest.json" --words "$ROOT/out/words.json" \
  --out "$ROOT/qa-focus" --tag gql > focus_audit.log 2>&1
echo "exit=$?  -> focus_audit.log"
tail -25 focus_audit.log
