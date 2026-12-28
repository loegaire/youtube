# BUILD BRIEF — Web LLM attacks (PortSwigger topic 14) — NEW LANE

Read FIRST, in this order:
1. /home/thinh/.hermes/skills/youtube-video-pipeline/SKILL.md  (the pipeline + ALL traps — follow it exactly)
2. /home/thinh/.hermes/skills/youtube-video-pipeline/references/scene-compiler.md  (compiler PROTOCOL: you generate the stage plan yourself from this reference; FOCUS-SYNC GATE; PACE MANDATE chunky 3-4s beats; anti-echo gate — never stage spoken narration text)
3. /home/thinh/.hermes/skills/youtube-video-pipeline/references/shorts.md  (shorts template v2)
4. /home/thinh/proj/youtube/portswigger-series/WRITER-BRIEF.md (the script format)

## CURRENT FACTS (verified 2026-12-28 — do not re-derive)
- Script APPROVED (Hermes-gated): /home/thinh/proj/youtube/portswigger-series/scripts/web-llm-attacks/script.md — follow it to a T. 8-lab track (NOT 7). Do not re-teach XSS/SSRF/CSRF/OAuth/command-injection/web-cache mechanics; name them only.
- The NEWEST finished sibling lane is /home/thinh/proj/youtube/scene-compiler-graphql — scaffold YOUR lane /home/thinh/proj/youtube/scene-compiler-webllm from it: package.json, tsconfig, vite configs, scripts/, tools/, src/components family, preview/ (it exists there now). SKIP its src/scenes, out/, output/, kaggle-tts/batch-out, qa-probe, captions/narration fixtures.
- node_modules: SYMLINK to ../scene-compiler-graphql/node_modules (deps identical, vite 5.4.21 + esbuild 0.21.5 already built under node v24). VERIFY node_modules/.bin/vite --version + esbuild --version through the symlink; if broken, npm install standalone + approve/rebuild postinstalls.
- NEVER symlink fixtures (captions/narration/batch-out) across lanes — own copies only.
- Kaggle TTS kernel hajjilla/webllm-tts does NOT exist yet — you create and push it.

## WORK ITEMS (in order)
1. TTS (long pole — start early): copy kaggle-tts/build_kernel.py FROM ../scene-compiler-graphql/kaggle-tts/ (verify it carries the atempo 1.25 step + the faster-whisper ffmpeg-decode workaround). Write kaggle-tts/manifest/segments.json from the script: one segment per SHOT (quiz = question segment + literal 6 s hold + reveal segment), ids 001.., TTS-normalized (acronyms spelled with dots: L.L.M., A.P.I., J.S.O.N.; numbers written out; em-dashes -> commas; no code symbols spoken). SLUG hajjilla/webllm-tts; kernel metadata title MUST resolve to the slug. Push inside `flock /home/thinh/proj/youtube/.kaggle.lock -c '...'` with a retry loop; capture push output; NEVER treat 'Maximum batch GPU session count of 2 reached' (or any error after exit 0) as success.
2. While the batch queues: stage plan (per the compiler protocol) -> emit (copy tools/emit_scenes_graphql.py + author_plan tooling, adapt names) -> preview lane up. Do not idle while QUEUED; poll `kaggle kernels status hajjilla/webllm-tts` as ground truth. If QUEUED >30 min with free quota and nothing RUNNING: interactive-session escape hatch per kaggle-gpu-batch/references/interactive-session.md.
3. On COMPLETE: targeted download -> kaggle-tts/batch-out/audio (seg_*.wav + durations.json). VERIFY: `failed: []` in the kernel log; volumedetect EVERY segment (max_volume near -90 dB = silent placeholder = FAILURE); ASR the WHOLE batch with faster-whisper (interpreter /home/thinh/.hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3; decode via ffmpeg to float32 if transcribe() dies in av) and diff each segment vs its manifest text; MEASURE assembled WPM (must land 135-145, correct per segment with pitch-preserving atempo if not).
4. build_audio analog of graphql's scripts/build_audio.py: narration-real.wav 24 kHz mono, -14 LUFS/-1.5 dBTP, sample-exact vs sum(D); captions.srt from CAPS records (sentence cues timed by word count; quiz cues over real speech, not the hold); out/holds.json + out/audio-plan.json.
5. Focus flow: transcribe_words.py -> out/words.json; emit -> tools/focus_assign.py -> emit --focus out/focus-map.json. 0 MISMATCH predicted offline before rendering.
6. Pre-render gates: npm run build -> preview server on port 9049 ONLY -> tools/coverage_probe.py (adapt paths/ports from graphql's copy) -> fix every coverage FAIL at the STAGE (27px amber context lines per block; NARRATION_STOP only for plain sentence-initial verbs per its documented criterion).
7. Render: plan_chunks.py first, then `flock /home/thinh/proj/youtube/.render.lock -c 'node tools/render-chunked.mjs --url http://127.0.0.1:9049/ --output output/webllm-explained.mp4'` — background + log file, NEVER pipe render stdout through head/grep.
8. Gates (EVERY receipt to a file BEFORE claiming done): verify_master.py PASS (skill scripts dir); phone_qa edge fragments none; focus audit 0 MISMATCH with every NO-FOCUS beat documented per-beat in qa-focus/<ver>/nofocus.md; ABSOLUTE PUSH GATE /usr/bin/python3 /home/thinh/.hermes/skills/youtube-video-pipeline/scripts/qa_coverage.py <ABS master> --captions <ABS captions.srt> as a BACKGROUND process writing a log (10-20 min; foreground timeout kills it with EXIT=143) — 0 failing cues, fix + re-render if not (budget one fix-render round); encode QA 45%/90% sweep.
9. Shorts lane (REQUIRED): 4-6 vertical shorts per references/shorts.md template v2, audio cut from the master narration at scene spans, phone-scale QA each, under shorts/<name>/output/*.mp4. NOT pushed — Hermes pushes.
10. output/VERIFICATION.md receipt: duration, codecs, loudness, TTS batch provenance, every gate number, QA rounds.

## HARD RULES
- One render at a time: flock /home/thinh/proj/youtube/.render.lock. One Kaggle GPU batch: flock /home/thinh/proj/youtube/.kaggle.lock. NEVER skip a lock.
- Your preview port is 9049 and only 9049. Do not kill other lanes' servers.
- Work ONLY inside /home/thinh/proj/youtube/scene-compiler-webllm/ (+ reading series scripts + the graphql lane read-only). No YouTube pushes, no video uploads. Do not delete or overwrite anything outside your lane.
- Never fabricate gate output. If a stage must stop, leave a precise written handoff naming exactly what remains.
