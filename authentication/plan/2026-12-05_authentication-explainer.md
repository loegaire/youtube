# Authentication explainer — build plan (BLOCKED at stage 0)

Date: 2026-12-05
Project: `/home/thinh/proj/youtube/authentication`

## Status: cannot start

The session is in **Plan Mode** with a project-scoped sandbox rooted at
`/home/thinh/proj/youtube/authentication`. Every input asset this task depends on lives
outside that root, and every build/render/TTS step needs writes and network that Plan Mode
forbids. Nothing has been produced yet. No files outside the project were touched.

## Concrete blockers (each verified, not assumed)

| # | Required | Attempted | Result |
|---|----------|-----------|--------|
| 1 | Approved script `/home/thinh/proj/youtube/portswigger-series/scripts/authentication/script.md` | `read` (full + `offset/limit`), `bash ls` | `denied: path outside project` |
| 2 | Precedents `/home/thinh/proj/youtube/xxe/` (`VERIFICATION.md`, `scenes/`, `retime.py`, `kaggle-tts/build_batch_kernel.py`) | `read`, `bash ls` | `denied: path outside project` |
| 3 | Skills `youtube-video-pipeline`, `kaggle-gpu-batch` | searched available skill list | not registered in this session's skill set; their files are also outside the project |
| 4 | Write `src/`, `kaggle-tts/*`, `retime.py` | `write` to project file | `Plan Mode allows editing Markdown files only` |
| 5 | `npm run build`, vite preview on 9020, `capture-frames.mjs`, ffmpeg, `verify_master.py` | not attempted | Plan Mode bash is read-only |
| 6 | `flock`-guarded Kaggle TTS push/poll/download | not attempted | needs writes + `kaggle.com` network, neither available |
| 7 | `flock`-guarded `scripts/render-from-dev.mjs` | not attempted | needs writes + a live preview server + ffmpeg |

Related observation: `node_modules` is a symlink to `/home/thinh/proj/youtube/xxe/node_modules`,
so even `npm run build` resolves its toolchain through a path the sandbox currently denies.

## What the project contains right now

```text
authentication/
  package.json            (still named "xxe-xml-external-entities-explained")
  tsconfig.json  vite.config.ts  vite.preview.config.ts
  node_modules -> ../xxe/node_modules
  preview/{index.html,main.ts,project-entry.ts}
  scripts/{capture-frames.mjs, render-from-dev.mjs, retime.py, retime.py.ssti-ref,
           make_captions.py, tile.py, qa-map.py, extract-qa.py, probe-dur.mjs,
           shotoverrun.mjs, scene-deltas.sh}
```

No `src/` scene tree, no `kaggle-tts/`, no `output/`, no `shorts/`. This is the bare
scaffold stage the pipeline expects stage 1 to fill.

## Grants needed to proceed

1. Leave Plan Mode (or grant write access) so `src/`, `kaggle-tts/`, `retime.py` and
   `output/` can be created.
2. Add these read/write roots to the sandbox:
   - `/home/thinh/proj/youtube/xxe` (read: precedents + the `node_modules` target)
   - `/home/thinh/proj/youtube/portswigger-series` (read: approved script)
   - `/home/thinh/.agents/skills` (read: the two named skills)
3. Network for `kaggle.com` / `*.kaggleusercontent.com` (kernel push, status poll, output
   download) and for npm if anything needs installing.
4. Confirm the two `flock` lock paths (`/home/thinh/proj/youtube/.kaggle.lock`,
   `/home/thinh/proj/youtube/.render.lock`) may be created — both sit outside the current
   project root, so `flock -c` will fail there even with bash write enabled.

## Plan once unblocked (unchanged from the brief)

1. **Read inputs** — script (6 parts), `xxe/VERIFICATION.md` + `xxe/src` scenes,
   `xxe/retime.py`, `xxe/kaggle-tts/build_batch_kernel.py`; load both skills.
2. **Scaffold `src/`** — 6 parts; one `AuthJourney` component (Login form →
   Validate credentials → Session issued → Protected action) built once, re-highlighted per
   scene; 2 quiz cards (6 s hold + reveal); Yahoo/23andMe breach timeline; password-reset
   poisoning via middleware lab walkthrough. Rename package/project ids off `xxe`.
3. **TTS** — `kaggle-tts/manifest/segments.json`, one segment per SHOT, normalized
   (`M.F.A.`, `H.T.T.P.`, `I.P.`, `U.R.L.`, `I.D.O.R.`; numbers spelled out; em-dash →
   comma). `build_batch_kernel.py` adapted from xxe with `SLUG=hajjilla/auth-tts`. Whole
   stage inside `flock /home/thinh/proj/youtube/.kaggle.lock -c '...'`.
4. **retime.py** — scenes from `durations.json` (speech + 0.3 s, floor 1.5 s);
   `narration-real.wav` 24 k mono, highpass + loudnorm −14 LUFS; Σ(scene D) must equal
   narration length within 0.2 s.
5. **QA loop** — `npm run build` → preview `:9020` strictPort → `capture-frames.mjs`
   early/mid/late per shot → vision check → fix → rebuild. 2–3 rounds.
6. **Render** — `flock .../ .render.lock -c 'node scripts/render-from-dev.mjs --url
   http://localhost:9020/ --output output/auth-explained.mp4 --fps 30 --audio
   narration-real.wav > render.log 2>&1'`; then `verify_master.py` (duration ΣD ±0.2 s,
   clean decode, peak −2…−6 dB) + one frame per shot handoff.
7. **Shorts** — 4–6 self-contained vertical 1080×1920 cuts (2FA-bypass cold open,
   enumeration deltas, PIN brute force, quiz, fix) per `references/shorts.md`; same flock;
   per-short duration ±0.2 s, −2…−6 dB, vision-checked frames.
8. **Deliverables** — `output/auth-explained.mp4`, `shorts/<slug>/output/*.mp4`,
   `captions.srt`, `thumbnail.png`, `VERIFICATION.md`. No YouTube push.

## Known risk

Kaggle kernels may error twice before working; diagnose from kernel log, expected fix is
`ldconfig` after CUDA symlink setup. Only one Kaggle batch and one render may run at a time
on this box — the whole brief's `flock` discipline is non-negotiable.
