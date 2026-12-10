#!/usr/bin/env bash
# Precheck every block on an ISOLATED preview project: capture one frame per
# beat at 66% (focus moment) into qa-precheck/bNN/kNN.png for focus_audit
# --frames-dir. Never writes src/project.ts or dist/ (see tools/iso_precheck.mjs).
set -u
cd /home/thinh/proj/youtube/scene-compiler-upload || exit 1
exec 9>.precheck.lock
flock -w 7200 9 || { echo "REFUSING: another precheck holds .precheck.lock"; exit 1; }
n=$(grep -c "^import s" src/project.ts); [ "$n" -eq 159 ] || { echo "REFUSING: project.ts has $n imports"; exit 1; }
rm -rf qa-precheck
mkdir -p qa-precheck
for bi in $(seq 1 18); do
  echo "=== block $bi"
  node tools/iso_precheck.mjs --block "$bi" 2>&1 | tail -3 || echo "FAILED block $bi"
done
after=$(grep -c "^import s" src/project.ts)
echo "project.ts imports after precheck: $after"
[ "$after" -eq 159 ] || exit 1
echo done
