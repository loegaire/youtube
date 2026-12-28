# BUILD BRIEF — HTTP Host header attacks (PortSwigger topic 13)

Read FIRST, in this order:
1. /home/thinh/.hermes/skills/youtube-video-pipeline/SKILL.md  (the pipeline + ALL traps — follow it exactly)
2. /home/thinh/.hermes/skills/youtube-video-pipeline/references/scene-compiler.md  (FOCUS-SYNC GATE, PACE MANDATE, anti-echo gate)
3. /home/thinh/.hermes/skills/youtube-video-pipeline/references/shorts.md  (shorts template v2)
4. This lane: README.md, DESIGN-RATIONALE.md, stage-plan-host.json (diff vs stage-plan-host.json.bak-focus), scripts/build_audio.py (docstring = segment mapping)
IGNORE REPORT.md — it is a stale copy from the oauth lane.

## CURRENT FACTS (verified 2026-12-28 — do not re-derive)
- Script APPROVED: ../portswigger-series/scripts/host-header/script.md (19 blocks, 7 labs, gate-run). Follow it to a T.
- Lane: /home/thinh/proj/youtube/scene-compiler-host — 154 scenes emitted (308 files), stage-plan-host.json + .bak-focus (a focus-fix pass was IN FLIGHT — finish it, do not restart the approach).
- TTS: kernel hajjilla/host-tts status COMPLETE (19 segments, quizzes split question/reveal, atempo 1.25). The batch audio is NOT on disk. Download: `kaggle kernels output hajjilla/host-tts -p kaggle-tts/batch-out` (run inside this lane; create kaggle-tts/). VERIFY every seg: volumedetect (max_volume near -90 dB = silent placeholder = FAILURE), durations.json present, spot-ASR 3-4 segments vs manifest text (faster-whisper lives in /home/thinh/.hermes/tools/python-3.14.9+20261021-linux-x64/bin/python3; decode via ffmpeg to float32 if transcribe() dies in av).
- node_modules is ABSENT: `npm install` then `npm install-scripts approve esbuild @ffmpeg-installer/linux-x64 @ffprobe-installer/linux-x64 && npm rebuild esbuild @ffmpeg-installer/linux-x64 @ffprobe-installer/linux-x64` (npm 11 blocks postinstall otherwise). Verify node_modules/.bin/vite --version + esbuild --version.
- preview/ dir may be missing (never committed): copy index.html/main.ts/project-entry.ts pattern from ../scene-compiler-graphql/preview/ (same serving contract: vite root=preview, publicDir=.. so /narration-real.wav resolves).
- narration-real.wav, out/*, output/*.mp4 were deleted in the repo cleanup — regenerate everything.

## WORK ITEMS (in order)
1. State audit: diff stage-plan-host.json vs .bak-focus; confirm src/scenes matches the CURRENT plan. If you change the plan: the paced emitter is STATEFUL — exactly ONE re-emit per plan revision (tools/emit_pace_host.py or emit_scenes_host.py — use whichever the lane wires), plan JSON and emitted blocks kept in sync.
2. Audio: download + verify TTS output (above), then scripts/build_audio.py -> narration-real.wav (24 kHz mono, -14 LUFS/-1.5 dBTP, sample-exact vs sum(D)), captions.srt, out/holds.json, out/audio-plan.json.
3. Focus flow: emit -> tools/focus_assign.py (whisper words via tools/transcribe_words.py narration-real.wav out/words.json; interpreter = the hermes tools python above) -> emit --focus out/focus-map.json. Aim: 0 MISMATCH predicted offline before rendering.
4. Pre-render gates: npm run build -> preview server on port 9048 ONLY (vite --host 127.0.0.1 --config vite.preview.config.ts --port 9048 --strictPort) -> node tools/coverage_probe.py (fix any stale oauth paths/ports in it first) -> fix every coverage FAIL at the STAGE (27px amber context lines per block for named sources; NARRATION_STOP only for plain sentence-initial verbs per its documented criterion — never loosen a check, never stage narration text).
5. Render: `flock /home/thinh/proj/youtube/.render.lock -c 'node tools/render-chunked.mjs --url http://127.0.0.1:9048/ --output output/host-header-explained.mp4'` — background + log file, NEVER pipe render stdout through head/grep. plan_chunks.py first (out/render-chunks.json); the runner asserts per-chunk frame counts.
6. Gates (write EVERY receipt to a file BEFORE claiming done):
   a. python3 scripts/verify_master_host.py output/host-header-explained.mp4 --scenes-dir src/scenes (or the skill's verify_master.py — use whichever matches the emitted scene format) -> PASS
   b. node tools/phone_qa.py or python3 tools/phone_qa.py -> edge fragments: none
   c. the lane's focus audit (tools/focus_audit_pace_host.py / focus_verdict2_host.py) -> 0 MISMATCH; every NO-FOCUS beat documented per-beat in qa-focus/<ver>/nofocus.md
   d. ABSOLUTE PUSH GATE: /usr/bin/python3 /home/thinh/.hermes/skills/youtube-video-pipeline/scripts/qa_coverage.py /home/thinh/proj/youtube/scene-compiler-host/output/host-header-explained.mp4 --captions captions.srt — run as a BACKGROUND process writing a log (10-20 min; a foreground timeout kills it with EXIT=143 and loses the verdict). Must pass 0 failing cues; fix + re-render if not (budget one fix-render round).
   e. scripts/encode-qa-host.py (45%/90% through every shot).
7. Shorts lane (REQUIRED): 4-6 vertical shorts per references/shorts.md template v2 (scaffold via the skill's scripts/scaffold_short.py if useful), audio cut from the master narration at scene spans, phone-scale QA each, output under shorts/<name>/output/*.mp4. NOT pushed — Hermes pushes.
8. output/VERIFICATION.md receipt: duration, codecs, loudness, TTS batch provenance, every gate number, QA rounds.

## HARD RULES
- One render at a time: flock /home/thinh/proj/youtube/.render.lock. One Kaggle GPU batch: flock /home/thinh/proj/youtube/.kaggle.lock. NEVER skip a lock.
- Your preview port is 9048 and only 9048. Do not kill other lanes' servers.
- Work ONLY inside /home/thinh/proj/youtube/scene-compiler-host/ (+ reading series scripts). No YouTube pushes, no video uploads. Do not delete or overwrite anything outside your lane.
- Never fabricate gate output. If a stage must stop, leave a precise written handoff naming exactly what remains.
