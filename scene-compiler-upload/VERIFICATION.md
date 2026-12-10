# file-upload-explained — build receipt (v3.2 chunky-paced)

Built 2026-12-09 in `~/proj/youtube/scene-compiler-upload` (SCALE standard: one
scene file per beat, 51 components, researched facsimiles for CVE-2020-25213 /
CVE-2016-3714 / CVE-2018-9206).

## Build

| item | value |
|---|---|
| plan | `stage-plan-upload.json` — 18 blocks, 145 elements, **159 beats** (143 info @3.48/3.70/3.90 s + 16 silent holds) |
| scenes | **159**, density 0.286 beats/s |
| narration | `narration-paced.wav` — **555.201 s** = narration 529.601 + 25.600 s of 16 documented silent holds (`out/holds.json`) |
| captions | `captions-paced.srt` (master timeline, 90 cues), shipped as `output/captions.srt` |
| render | 16,656 output frames (33,312 @60fps), 7 isolated chunks ALL frame-exact, ffmpeg exit 0, 555.200 s |
| master | `output/file-upload-explained.mp4` — 20,914,499 bytes, md5 8938ac8c46ee417f… |
| thumbnail | `output/thumbnail.png` (1920x1080 house card, hero "UPLOAD", SERIES / 09) |

`tsc --noEmit` PASS · `vite build` PASS (1,589 modules, 353.60 kB).

## Gate 1 — `verify_master.py` → **PASS**

```
media: h264=True aac=True 1920x1080 @ 30/1 fps, 24000 Hz, 555.200 s
full decode: clean
sum(D) source: out/beat-manifest.json (159 beats)
sync: master 555.200 s vs sum(D) 555.201 s -> delta -0.001 s
flash scan: 1110 frames @2fps, flags>60: none
silences >1.5 s @-35 dB: [(25.7, 2.3), (75.1, 2.1), (101.5, 2.3), (121.1, 2.2), (149.0, 2.2), (183.1, 2.2), (211.8, 2.2), (236.5, 6.1), (276.8, 2.0), (310.7, 2.0), (342.4, 2.4), (373.6, 2.4), (402.2, 2.1), (434.4, 2.1), (458.6, 6.3), (494.9, 2.2), (527.3, 2.1), (553.1, 2.0)]
speech profile: 525/555 s active; final 120 s: 110/120 active; last speech at 553 s (tail silence 1 s)
loudness: -14.7 dB mean / -1.2 dB max
RESULT: PASS
```

18/18 detected silences map 1:1 onto the 18 entries of `out/holds.json` (16
inserted-finish holds, 1.6 s each + 2 quiz countdowns, 6.0 s each; detected
starts run 0.3-0.5 s early because `silencedetect` opens when speech ends,
before the inserted zero block). All 158 scene cuts drift **+0.00 s**.

## Gate 2 — `qa_coverage.py --captions captions-paced.srt` → **PASS**

```
coverage: 90/90 cues pass -> PASS
```

duration 555.2 · cues 90 · wpm 139 · scenes 159 · scenes/s 0.286 · fails 0 ·
warnings 2 (density advisory + one missing-entity warning at 457.79 s with no
problem attached). Report: `output/qa_coverage_report.json`.

## Gate 3 — FOCUS-SYNC audit (every beat, on the master) → **PASS**

`tools/focus_audit.py` (word-timestamp windows on the PACE timeline, per-beat
frame, OCR of the amber focus region):

```
TOTAL beats=159 {'MATCH': 109, 'MISMATCH': 0, 'NO-FOCUS': 50} -> out/focus-audit.json
RESULT: PASS
```

NO-FOCUS breakdown: 16 silent holds (documented in `out/holds.json`), 24
narration-only windows, 7 below the 1080p OCR floor (plan text is the focused
region), 3 abstract sentences.

Preflight (isolated per-block preview projects, `qa-precheck/`):

```
TOTAL beats=159 {'MATCH': 110, 'MISMATCH': 0, 'NO-FOCUS': 49} -> out/focus-audit-precheck.json
RESULT: PASS
```

## Gate 4 — phone scale 405×720

`tools/phone_qa.py --times 8,60,125,190,250,315,380,445,515` → `qa-phone.log`:
9/9 frames carry a caption line at native 405 px, **no left/right edge
fragments**.

## Fixes landed this round (all verified before the final render)

1. **project.ts clobber — root cause.** `focus-precheck.mjs` and
   `render-chunked.mjs` rewrote `src/project.ts` (and the shared `dist/`) per
   block/chunk; a crash between stub-write and restore, or two concurrent runs
   (each restoring the stub it had read), left a one-block stub behind, and a
   fixed preview port could be owned by a stale server (blocks 16-18 had read
   the csrf project). Both tools now build a private tree under `$TMPDIR`
   (`tools/iso_lib.mjs`: real sources via symlinks, own `project.ts`/`dist`,
   OS-assigned port via vite's programmatic server). `src/project.ts` and
   `dist/` are read-only during precheck and render; a 159-import assertion
   aborts any render of an incomplete project (`--full-check` also asserts the
   assembled project plays 555.201 s).
2. **Silent holds ran 0.15 s short** (trailing wait budgeted the 0.31 s
   entrance but only 0.16 s elapses): 16 holds × 9 frames = 144 frames, the
   whole project played 552.80 s instead of 555.20 s. The hold now tops off on
   its own clock (+0.5 frame for the player's floor); `--full-check` reads
   555.200 s.
3. **Scene captions were cut against narration-time words while the plan is on
   the PACE timeline**, so late blocks repeated one word ("upload.", "bug.",
   "mapping."). Re-emitted from `captions-paced.srt`: caps are now the words
   spoken inside each master-time beat.
4. **Focus cues moved onto the material the words name** (13 MISMATCH → 0):
   b06#2 proxy-history table, b07#3 Content-Type request line, b07#4 header
   diff, b10#6 .htaccess directive line, b12#6 response START row (+END row
   revealed), b18 recap re-ordered (route/checklist callouts instead of the
   6-checkpoint counter).
5. **qa_coverage gaps closed with stage text, not gate edits**: the Wordfence
   card kicker carries "1 September 2020" (its 14 px date gate was never
   revealed), the response body panel names "Carlos's secret", and block 10's
   header panel is the beat's object with "Server Apache" revealed.
6. Audit rule fixes (documented, not loosened): silent hold beats are NO-FOCUS
   by construction, and a cue whose own region's plan text carries the spoken
   material is a legibility note, not "staged elsewhere".

## Push

See TOPICS.md row 9 for the video id.
