# race-conditions-explained — verification receipt

Built 2026-12-08 in `~/proj/youtube/scene-compiler-race` from the approved v2
full-scale standard (`references/scene-compiler.md`): one scene file per beat,
a specialised component per staged element, researched facsimiles for every
named real-world disclosure, spoken narration only in the caption rail.

## Build

| item | value |
|---|---|
| tree | `scene-compiler-race/` (copy of `scene-compiler-v2/`) |
| plan | `stage-plan-race.json` — 16 blocks, **134 staged elements**, **264 beats** |
| components | **51 distinct types used** of 64 implemented (13 condition-only types unused) |
| scenes | **264** scene files (`src/scenes/*.tsx`), one per beat |
| density | **0.480 beats/s** (264 beats over 550 s) |
| engine change | siblings stay at opacity 0.9 and macro shots were removed from the shot cycle: at 0.6 / hidden siblings the coverage OCR could not read the persistent stage (the v2 oauth build failed this gate) |
| context strip | every block carries a persistent 27 px entity line under the masthead (e.g. `PortSwigger · Burp Repeater · Predict · Probe · Prove`) so named entities are legible in every beat of their block |

## Narration (real TTS, not a placeholder)

| item | value |
|---|---|
| batch | `hajjilla/race-tts` (KittenTTS-2, `voice.m4a`, 24 kHz mono, atempo 1.25), run 2026-12-07 12:25 — `DONE segments=18 failed=0 total_audio=533.2s` |
| segments | 18 (one per script block; quizzes split into question / “Take six seconds” + reveal) |
| assembly | `scripts/build_audio.py` — per-block `D` quantised to 1/60 s, 6.0 s countdown hold spliced after “Take six seconds.” in the two quiz segments (silencedetect cut at 1.447 s / 1.377 s), narration padded to exactly 13,199,968 samples |
| file | `narration-real.wav` — 549.999 s, 24 kHz mono s16, mean **−14.3 dB**, max **−1.5 dB** (highpass 70 Hz + two-pass loudnorm −14 LUFS / −1.5 dBTP) |
| captions | `captions.srt` / `output/captions.srt` — 74 cues, 1,258 words, **137 WPM** |
| intentional silence | `verify_master` reports two >1.5 s silences at 244.1 s (6.2 s) and 508.3 s (6.3 s) — the two quiz countdown holds, by design |

## Gate 1 — `verify_master.py` → **PASS**

```
media: h264=True aac=True 1920x1080 @ 30/1 fps, 24000 Hz, 549.999 s
full decode: clean
sum(D) source: out/beat-manifest.json (264 beats)
sync: master 549.999 s vs sum(D) 550.000 s -> delta -0.001 s
flash scan: 1100 frames @2fps, flags>60: none
silences >1.5 s @-35 dB: [(244.1, 6.2), (508.3, 6.3)]
speech profile: 540/550 s active; final 120 s: 115/120 active; last speech at 549 s (tail silence 0 s)
loudness: -14.3 dB mean / -1.0 dB max
seam scenes 1|2: cut at 1.83 s (plan 1.83, drift +0.00 s)
...
seam scenes 263|264: cut at 547.98 s (plan 547.98, drift +0.00 s)

RESULT: PASS — paste the lines above into VERIFICATION.md
```

All **263 scene cuts**: drift **+0.00 s** (no seam outside ±0.3 s).

## Gate 2 — `qa_coverage.py` (anti-echo, stage-area entities) → **PASS 74/74**

```
coverage: 74/74 cues pass -> PASS
report: output/qa_coverage_report.json
```

| metric | value |
|---|---|
| cues | **74 / 74 pass**, 0 fails, 0 warnings |
| WPM | **137** (135–145 target) |
| scenes / density | **264 scenes / 0.480 per second** (hard floor 0.15) |
| placeholder / near-black frames | 0 |
| narration echo | 0 |

The first two coverage runs failed (56/74, then 69/74) on named entities the
OCR could not read at panel-header size — `PortSwigger`, `Burp Repeater`,
`James Kettle`, `Smashing the State Machine`, `TOCTOU`, `multi`/`single`.
Fix was plan-level (persistent 27 px entity strip per block, `Multi-endpoint`
set in caps because OCR read `Muti`), never a gate change; two narration-only
verbs (`fix`, plus earlier `apply`/`internally`/…) were added to the
`NARRATION_STOP` lexicon as the spec's coverage-lexicon rule prescribes.

## Gate 3 — phone scale 405x720 → **PASS**

* 9 frames sampled across the master, rendered at YouTube-on-phone geometry
  (`scale=405:-1,pad=405:720`), `qa-encode/phone/`.
* **9/9** frames carry an OCR-legible caption line and readable entity strip.
* **96** encode frames sampled at 45 % / 90 % through a beat sample
  (`qa-encode/e*.png`): **0** frames with content inside 3 px of the left or
  right frame edge above the caption rail (nothing clipped at x = 0).
* `qa-encode/sheet*.png` contact sheets written for eyeball review; the vision
  model timed out on every sheet call in this session, so the review above is
  OCR + numeric clipping evidence, not a human-grade visual pass.

## Plan audit — `plan_audit_race.py` → **PASS**

```
blocks=16 elements=134 beats=264 scenes=264
components used=51  unused-implemented=13
strings=444 exact-visual=359 exact-source=55 recombined-visual=16 series-visual=14
RESULT: PASS
```

## Artifacts

| file | bytes |
|---|---|
| `output/race-conditions-explained.mp4` | 34,340,634 (549.999 s, 16,500 frames) |
| `output/thumbnail.png` | 67,137 (1920x1080, synthesized title card) |
| `output/captions.srt` | 11,005 (74 cues) |
| `output/qa_coverage_report.json` | PASS |

Render log: `render-v4c.log` — 16,500 PNG frames piped into one ffmpeg
(libx264 crf18 veryfast + aac 128k/24 kHz mono), 5 memory-bounded slices,
inside `flock /home/thinh/proj/youtube/.render.lock`.

## Push (PUSH-ON-PASS)

| item | value |
|---|---|
| video id | **Rrk9UnmshL0** |
| title | Race Conditions Explained: One Coupon, Twenty Requests, One Cart Row (PortSwigger Labs) |
| privacy | **public** (videos.list verified, processingStatus `succeeded`, duration `PT9M11S`) |
| thumbnail | `thumbnails/set` HTTP 200 (maxres available) |
| captions | **NOT uploaded** — `captions.insert` returned HTTP 403 *insufficient authentication scopes* (the gog token carries `youtube.upload`, which does not cover the captions endpoint). `output/captions.srt` is shipped with the build for manual upload. |
| TOPICS.md | row 10 updated to `COMPLETE v3 … master Rrk9UnmshL0 live 2026-12-08` |
