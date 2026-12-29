# STAGING STATE — PortSwigger series render+upload (2026-12-29)

Everything below is verified on disk. Giving the signal = run Section A (or B),
~15 min per lane, then push. No other prep needed.

## A. GraphQL (#11) — render + 4 gates + push
cd /home/thinh/proj/youtube/scene-compiler-graphql
node_modules/.bin/vite --host 127.0.0.1 --config vite.preview.config.ts --port 9047 --strictPort &   # own port
npm run build && rm -f output/graphql-explained.mp4
flock /home/thinh/proj/youtube/.render.lock -c 'node tools/render-chunked.mjs --url http://127.0.0.1:9047/ --output output/graphql-explained.mp4'   # BACKGROUND, ~12 min; never foreground-timeout it
/usr/bin/python3 tools/focus_audit.py output/graphql-explained.mp4 --tag v9       # want 0 MISMATCH (v8 had 53; 34 audit-derived re-points are baked into out/focus-map.json + emitted scenes)
/usr/bin/python3 /home/thinh/.hermes/skills/youtube-video-pipeline/scripts/verify_master.py output/graphql-explained.mp4 --scenes-manifest out/beat-manifest.json
/usr/bin/python3 tools/phone_qa.py output/graphql-explained.mp4
/usr/bin/python3 /home/thinh/.hermes/skills/youtube-video-pipeline/scripts/qa_coverage.py $PWD/output/graphql-explained.mp4 --captions captions.srt   # BACKGROUND log; push gate
/usr/bin/python3 scripts/make_thumbnail.py
/usr/bin/python3 scripts/push_graphql.py                                           # token at ~/.hermes/cache/scratch/yt/token.json (exported from gog tqt27)

## B. Host header (#13) — render + 4 gates + push
cd /home/thinh/proj/youtube/scene-compiler-host
node_modules/.bin/vite --host 127.0.0.1 --config vite.preview.config.ts --port 9048 --strictPort &
npm run build && rm -f output/host-header-explained.mp4
flock /home/thinh/proj/youtube/.render.lock -c 'node tools/render-chunked.mjs --url http://127.0.0.1:9048/ --output output/host-header-explained.mp4'   # ~10 min
/usr/bin/python3 /home/thinh/.hermes/skills/youtube-video-pipeline/scripts/verify_master.py output/host-header-explained.mp4 --scenes-manifest out/beat-manifest.json
/usr/bin/python3 tools/phone_qa.py output/host-header-explained.mp4
/usr/bin/python3 tools/focus_audit.py output/host-header-explained.mp4 --tag v1    # first real rendered audit for this lane
/usr/bin/python3 /home/thinh/.hermes/skills/youtube-video-pipeline/scripts/qa_coverage.py $PWD/output/host-header-explained.mp4 --captions captions.srt
/usr/bin/python3 scripts/make_thumbnail_host.py
MASTER=$PWD/output/host-header-explained.mp4 bash scripts/push_host.sh

## STAGED FACTS
- Chunk plans: graphql 16 chunks (out/render-chunks.json), host 10 chunks. 30-scene pages resolved frame-exact on a fresh vite server; the morning OOM-wedges were memory starvation (box had 0 free + full swap), NOT tooling. Renders need ~1.5-2 GB free; do not start below that.
- render-chunked.mjs (BOTH lanes) now bounds seeks (15 s wall clock, play() re-kick, throws so chunk retry recovers) — the old unbounded rAF loop hung forever when the player paused.
- graphql out/focus-map.json = 79 entries (53 from focus_assign + 34 audit-v8-derived overrides, overrides win). Scenes + dist are ALREADY emitted/built with it; project.ts is FULL (274 imports). If you re-emit, re-run focus_assign merge exactly as in git history.
- Audio on disk + verified: graphql narration-real.wav 585.935 s (21 segs, kernel hajjilla/graphql-tts), host narration-real.wav 529.468 s (19 segs, kernel hajjilla/host-tts, 142.6 WPM). webllm kaggle-tts/batch-out/audio 19 segs verified (kernel hajjilla/webllm-tts COMPLETE).
- v8 gate receipts (graphql, prior master since deleted): verify_master PASS, phone PASS, qa_coverage 93/93 PASS, focus 53 MISMATCH documented in qa-focus/v8/. v9 = same content + 34 focus re-points.
- After BOTH masters are up: shorts lanes (skill references/shorts.md), then webllm lane build (TTS audio ready in scene-compiler-webllm/kaggle-tts/batch-out; stage plan NOT yet authored — the next big authoring task), then 6 remaining scripts (clickjacking next; agy quota dead ~7 days so Hermes authors them).
- TOPICS.md statuses are current; all work committed through fd9123e + the staging commit.
