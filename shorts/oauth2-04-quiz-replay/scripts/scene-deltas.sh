#!/usr/bin/env bash
# Per-scene player-duration probe: rebuild with ONE scene imported, probe, next.
set -u
cd /home/thinh/proj/youtube/ssti
scenes="01-hook 02-history 03-engine 04-quiz1 05-traversal 06-detect 07-quiz2 08-ctf 09-checklist 10-outro"
for stem in $scenes; do
  cat > src/project.ts <<EOF
import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/${stem}?scene";
export default makeProject({
  scenes: [scene1],
  audio: "/narration-real.wav",
});
EOF
  npm run build >/dev/null 2>&1
  npx vite build --config vite.preview.config.ts >/dev/null 2>&1
  dur=$(node /home/thinh/.hermes/skills/youtube-video-pipeline/scripts/player-probe.mjs --url http://127.0.0.1:9012/ 2>/dev/null | grep -oE '"dur":[0-9]+' | tail -1 | cut -d: -f2)
  sumD=$(python3 - "$stem" <<'PY'
import re, sys
src = open(f"src/scenes/{sys.argv[1]}.tsx").read()
m = re.search(r'const D: Record<string, number> = \{([^}]*)\};', src)
print(sum(float(x) for _, x in re.findall(r'"(\d+)":\s*([\d.]+)', m.group(1))) * 30)
PY
)
  echo "$stem player=${dur}fr sumD=${sumD}fr delta=$(( ${dur:-0} - ${sumD%.*} ))fr"
done
# restore the full project + final build
cat > src/project.ts <<'EOF'
import { makeProject } from "@motion-canvas/core";
import scene1 from "./scenes/01-hook?scene";
import scene2 from "./scenes/02-history?scene";
import scene3 from "./scenes/03-engine?scene";
import scene4 from "./scenes/04-quiz1?scene";
import scene5 from "./scenes/05-traversal?scene";
import scene6 from "./scenes/06-detect?scene";
import scene7 from "./scenes/07-quiz2?scene";
import scene8 from "./scenes/08-ctf?scene";
import scene9 from "./scenes/09-checklist?scene";
import scene10 from "./scenes/10-outro?scene";

export default makeProject({
  scenes: [scene1, scene2, scene3, scene4, scene5, scene6, scene7, scene8, scene9, scene10],
  audio: "/narration-real.wav",
});
EOF
npm run build >/dev/null 2>&1
npx vite build --config vite.preview.config.ts >/dev/null 2>&1
echo "restored full project + rebuilt"
