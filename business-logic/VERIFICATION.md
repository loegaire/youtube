# VERIFICATION — Business Logic Vulnerabilities Explained

Slug: `business-logic-explained` · 11:10 · 1920×1080 @ 30 fps · house flat near-black system.
Built under the youtube-video-pipeline + motion-canvas-ctf-explainer + thinh-youtube-house-style rules.

## Deliverables

| Item | Path | State |
| --- | --- | --- |
| Master MP4 (caption-carrying rail) | `output/business-logic-explained.mp4` | PASS |
| Editable captions | `captions.srt` | 64 cues, last ends 00:11:09,733 |
| Thumbnail | `thumbnail.png` (+ `thumbnail-320.png` card-scale proof) | PASS |
| Narration | `narration-real.wav` | 670.033 s, real owner-voice batch |
| Retimed D records | `src/scenes/*.tsx` | Σ D = 670.033 s (frame-exact) |
| Vertical shorts (template v2) | `~/proj/youtube/shorts/biz-0{1,2,3,4}-*/output/*.mp4` | 4 shorts PASS |
| QA evidence | `qa1*/`, `qa2*/`, `qa-frames.json`, `encode-qa-jobs.json`, `render.log` | archived |

## Narration (Kaggle batch inside `flock .kaggle.lock`)

- kernel `hajjilla/bizlogic-tts`, batch run `kaggle-tts/tts-run.log`: **28/28 segments OK**, one per shot.
- download: `kaggle-tts/batch-out/audio/` (1:1 with the manifest ids), assembled into `narration-real.wav`.
- final track: **670.033 s**, mono 24 kHz, peak-normalised; `verify_master.py` speech profile reports
  **670/670 s speech-active, final 120 s: 120/120 active, last speech at 669 s (tail silence 0 s)** —
  i.e. no silent placeholder and no padded tail.
- no tempo fitting was needed beyond the batch's own speed; pilots were the first three shots before bulk.

## Master render (inside `flock /home/thinh/proj/youtube/.render.lock`)

`node scripts/render-from-dev.mjs --url http://127.0.0.1:9022/ --output output/business-logic-explained.mp4 --fps 30`

- 20,118 frames, libx264 crf18 + aac 192 k, `+faststart`; render.log archived.
- **Render trap found and fixed**: `vite.preview.config.ts` sets `publicDir: ".."`, so every write to the
  project root (`render.log`, the growing `output/*.mp4`, extracted QA frames) triggered a full page
  reload and killed the first render at frame 9,946/20,118 with
  `page.evaluate: Execution context was destroyed, most likely because of a navigation`.
  Fixed by adding `server.watch.ignored` for `output/**, dist/**, qa*/**, shorts/**, kaggle-tts/**, *.log,
  *.mp4, *.png, *.wav` and re-running the render to completion. The truncated mp4 was deleted first.

## verify_master.py receipt (verbatim)

```text
media: h264=True aac=True 1920x1080 @ 30/1 fps, 24000 Hz, 670.033 s
full decode: clean
sync: master 670.033 s vs sum(D) 670.033 s -> delta -0.000 s
flash scan: 1340 frames @2fps, flags>60: none
silences >1.5 s @-35 dB: none
speech profile: 670/670 s active; final 120 s: 120/120 active; last speech at 669 s (tail silence 0 s)
loudness: -15.0 dB mean / -3.7 dB max
seam scenes 1|2: cut at 144.30 s (plan 144.10, drift +0.20 s)
seam scenes 2|3: cut at 310.57 s (plan 310.27, drift +0.30 s)
seam scenes 3|4: cut at 455.83 s (plan 455.43, drift +0.40 s)
seam scenes 4|5: cut at 542.37 s (plan 541.87, drift +0.50 s)
seam scenes 5|6: cut at 642.30 s (plan 641.80, drift +0.50 s)

RESULT: PASS
```

Seam drifts are the designed 0.3 s caption + 0.4 s world fade at each scene boundary (tolerance 0.7 s).

## Visual QA

**Round 1 — preview frames** (`qa1/`, 84 stills = 3 per shot at 25/55/85 % through the shot, tiled into
`qa1-sheet1..10.png`): composition, safe margins, hierarchy, connected geometry, caption wrap. Clean;
the only skims followed to full resolution were the shot-2 `NOT ENFORCED` stamp, the shot-1
`ORDER CONFIRMED` stamp and the shot-6 callout — all read as deliberate stamps/callouts, no text
collision, nothing inside the outer 4 columns.

**Round 2 — encode frames** (`qa2/`, 56 stills from the FINISHED mp4 at 45 % and 90 % through every shot
per `encode-qa-jobs.json`, tiled into `qa2-sheet1..10.png`): every shot handoff, stale-world check,
quiz countdown/answer states, code-panel builds. Result: no clipped or overflowing text, no missing
shot clears, no white flash, no dead tail. Staged build-up frames (code panels filling after their
window appears) are intentional beats, each carrying other simultaneous motion.

## Shorts lane (template v2, `references/shorts.md`)

Scaffolded with the skill's `scaffold_short.py`, then converted by `scripts/v2_convert.py`:
focal crop at S>1 (vector scale, never the banned 0.5625 whole-scene fit), short header, bottom caption
band (panel bottom edge y=+870, 42 px type, ≤3 lines), burned caption text rewritten to ≤3 lines,
audio cut from the master at the D-ledger span and peak-normalised to −3 dB.

| Short | Span (s) | Render dur | max dB | outer-4-col bleed | beats vision-checked at 405×720 |
| --- | --- | --- | --- | --- | --- |
| `biz-01-one-cent` | 0.000 + 32.10 | 32.100 | −3.0 | 0 | 0.6 s, 3 s, 9 s, 12 s, 24 s (stamp), 31 s |
| `biz-02-crypto` | 32.10 + 31.07 | 31.070 | −2.9 | 0 | 3.1 s, 9.3 s, 17 s, 24.9 s, 29.5 s |
| `biz-03-negative-qty` | 203.10 + 47.77 | 47.770 | −2.7 | 0 | 4.8 s, 14.3 s, 26.3 s, 38.2 s, 45.4 s |
| `biz-04-money-loop` | 393.57 + 23.47 | 23.470 | −2.9 | 0 | 0.6 s, 2.4 s, 7 s, 12.9 s, 22.3 s |

QA gate per short: duration equals the master span to the millisecond, 1080×1920 @30 fps,
max_volume inside −2…−6 dB, numeric flank test (no non-background pixel in the outer 4 columns),
≤3 caption lines, and a phone-scale (405×720) legibility pass. All four pass.

Fixes made during the short QA loop (each re-rendered and re-checked):

- biz-01: 0.95/1.4 frames clipped the cart panel and left the wrong column focal → single S=1.5 framing
  that contains both focal panels; caption reduced from 6 lines to 3.
- biz-02: the `cause:` line was clipped at the panel edge → shortened copy, S=1.15.
- biz-03: the 4-step TrustedFlow strip cannot survive a focal crop and left a clipped stub at the frame
  edge → hidden in the short copy (`opacity={0}`).
- biz-04: right-hand rule cards were clipped at the edge (removed from the copy, pacing preserved with
  equivalent waits) and the short opened on 2.4 s of empty canvas → cold open now shows the loop by 0.4 s.

## Notes and deliberate deviations

- **Captions**: the master carries the house `CaptionRail` overlay (the film's own narration band), so the
  separate captioned master would double-print; `captions.srt` is the editable, source-correct sidecar for
  the upload, matching the sibling episodes (web-cache / ssti / dom).
- **Thumbnail**: shot 0 opens directly on the jacket/balance metaphor — there is no built title card — so the
  card was synthesised with `scripts/make_thumbnail.py` in the same flat system (`$0.01` hero, tri-colour
  underline, masthead, topic line), verified at 1920×1080 and 320×180.
- **Shorts are 4 of the 4–6 target**; the quiz and workflow-race spans were left for a later pass because
  their cards need a type bump in the per-short copy to stay legible at a focal crop.
- Reused mechanics: house `Backdrop`, `Chip`, `Stamp`, `Win`, `TrustedFlow`, `pacer`/`ShotRunner`,
  `cameraTravel` (kept in the long form, neutralised by the crop in the shorts), `countTxt`.
