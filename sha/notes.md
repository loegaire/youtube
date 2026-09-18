
## Session 2 addendum (2026-08-29)

### Root causes found
1. **Inconsistent voice per line**: VoxCPM2 `generate()` with only `reference_wav_path` produces unstable/random voices per segment. Consistent cloning requires `prompt_wav_path` + `prompt_text` (exact transcript of the prompt wav, transcribed via faster-whisper) PLUS `reference_wav_path` (same file). Verified via F0 (autocorrelation) per segment vs reference — all within ±1.2 st after fix; user approved listening test.
2. **5 segments failing with bare AssertionError()**: the earlier text fix never applied — fix script matched 3-digit ids ("037") but manifest uses 2-digit ("37"). Always int-normalize ids when patching the manifest. v11 retry with real fixed texts succeeded.
3. **8.43s A/V desync**: Motion Canvas caches per-scene durations across HMR edits; the editor kept a stale 31,616-frame duration (authored: 31,869 + ceil ≈ 31,880). Render used stale scene boundaries → visuals shifted −8.45s from scene 03 on, last speech truncated. **Restart the dev server before rendering after re-timing scenes.** Confirmed: fresh restart showed [31880] and re-render (1062.72s) is fully synced.

### Verification battery (final render)
- ffprobe: 1062.720s, h264 + aac.
- Caption-cut probes at shots 16 / 30 / 111: on-time (no −8.45 shift).
- Audio tail: speech to ~1058.9s, silence after ~1060s — nothing truncated.
- Probe technique: `ffmpeg -ss lo -i file -frames:v 27 -vf scale=480:270,format=gray -f rawvideo` + numpy frame-diff max (never use `-to` after input seeking — it is output-relative).

## Session 3: voice.m4a redo (2026-08-29)

- **Echo artifact root cause**: old prompt_text was a loose whisper guess of a mid-sentence window; mismatch between prompt audio and prompt_text made VoxCPM2 vocalize garbled prompt words before each segment ("directory or inventory"-sounding). Fix: cut a sentence-aligned ~15s window using whisper WORD TIMESTAMPS so prompt_text matches the audio exactly. Validation showed zero leading junk in generated clips.
- New reference: voice.m4a (70s, F0 220.2 Hz). Validation v12 (3 clones, F0 ±1.3 st, transcripts exact) → user approved → batch v13: **112/112 segments, 0 failures, 845.9s**. Per-segment F0 spot-checks within ±0.5 st.
- assemble --apply: timeline 882.22s, narration.wav 883.22s. Fresh dev server → editor duration [26476] (fresh caches). Render: 882.581s h264+aac.
- Verified: caption cuts on time (shots 16/50/90/111), speech ends ~879s, silence after — nothing truncated.
- pkill lesson: `pkill -f vite` kills its own shell (self-match) — use `pkill -f "[v]ite"`.

## Session 4: house-palette recolor + re-render (2026-08-31)

- **Recolor**: sha was the last video on the old bright palette (#6cf265/#000000/#ffb86c/#e6f265/#65daf2/#f26565). Swapped to the shared house palette (bof1/ret2libc/protections/integer_vulns/uaf/heap_over_under_flow): bg #0A0D0B, panel #111713, raised #17201A, rule/grid #26332B, mint #8CCB9A (main), soft mint #B3D8C2 (neutral/output), amber #D8BE73 (important lines), muted #9EA8A0 (annotations), coral #F0786E (bug/danger), ink #F1F3EE (primary text). All colors centralized in Studio.tsx `C` — the 8 standalone components (BitStrip/CodeEditor/DatabaseViewer/HashRound/LoginPanel/MessageSchedule/RegisterBank/TerminalWindow) now import `C` instead of hardcoded hexes; zero hardcoded colors outside Studio.tsx. Panels use C.panel fill (flat, still no transparency/rounding). Captions: ink text, mint stroke.
- Old→new role mapping: lime→mint, yellow→amber, cyan→soft mint, orange→muted (annotations), red→coral, bg→#0A0D0B.
- README.md colorscheme bullet updated to document the house palette.
- **Re-render**: fresh dev server (scene-cache rule), Motion Canvas FFmpeg exporter, include-audio ON → output/project.mp4 882.581s h264+aac (31642316 B), renamed to sha-explainer.mp4. Verified: house colors present in frames at t=45/200/420/650/820 (pixel-sampled, no old-palette pixels), narration present across timeline (volumedetect −18..−21 dB; silence only after ~879s), caption-cut probes at shots 16/50/90/111 land on time. Note: durations.json has no entry (null) for shot 112 — that shot has no narration audio by design.
