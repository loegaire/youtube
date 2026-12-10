# Verification receipt — OS Command Injection Explained (command-injection/)

Built from `portswigger-series/scripts/command-injection/script.md` through the house
Motion Canvas pipeline: KittenTTS 2 voice clone of `voice.m4a` on Kaggle 2xT4, frame-exact
retime, 279 synthesized SFX events, burned cue captions.

**Re-segmented build (v2):** narration is split into **34 segments** (was 15) so each shot
carries roughly one idea, which fixes the pacing floor of v1 (median 8 s / worst 10 s
static window). 34 shots across 6 scenes.

```text
master (burned captions):   output/command-injection-explained.mp4
SRT (editable):             captions.srt        (84 cues, ends 11:40.433)
thumbnail (1920x1080):      thumbnail.png        (+ thumbnail_card320.png, output/)
duration:            700.733 s (11:40.7) — equals sum(D) and the narration track
resolution:          1920x1080 at 30 fps, H.264 (crf 18) + AAC 24 kHz mono
loudness:            -15.0 dB mean / -3.7 dB max (highpass 70 Hz + loudnorm -14 LUFS)
full decode:         clean · flash scan 1400 frames @2fps: none
silences >1.5 s:     none @-35 dB
speech profile:      700/700 s active; final 120 s: 120/120 active
sync:                master 700.733 s vs sum(D) 700.733 s -> delta +0.000 s
seams (scene cuts):  153.00 / 308.27 / 485.20 / 569.27 / 667.83 s vs plan +0.10..+0.50 s
release checker:     python3 scripts/verify_master.py output/command-injection-explained.mp4
                     --scenes-dir src/scenes  ->  RESULT: PASS
```

## Narration

- Kaggle `hajjilla/cmdi-tts` **v2, 34 segments** — COMPLETE, 34/34 wavs, 690.5 s,
  `failed: []` (v1's 15-segment take was 669.2 s).
- `scripts/retime.py` remapped to 34 shots (`MIN_QUIZ = {"14": 10.4, "31": 10.4}`), wrote
  every `D` record and assembled `narration-real.wav`: 700.733 s, 24 kHz mono, highpass
  70 Hz + two-pass loudnorm -14 LUFS / -2 dBTP. `audio == sum(D)`, delta +0.000.

## Scenes (34 shots / 6 scenes)

`01-part1` 7 · `02-labs` 8 · `03-oob` 8 · `04-detect` 4 · `05-fix` 5 · `06-recap` 2.
Split by rewriting each scene's shot list from a per-shot op table, then **building and
probing every scene's duration** before moving on (v1's rebuild failed because six scenes
were split before any was verified).

Three real defects fixed during the rebuild:

1. `06-recap` (single shot in v1) had no `resetCamera()` helper — its new sub-shot bodies
   called it and the scene duration collapsed to 0. Added.
2. `05-fix`'s quiz-answer shot zeroed the scene: the fatal pair was
   `waitFor(max(0, budget * 0.62 - T()))` + `why13().opacity(...)`. Dropped; scene builds at
   3003 frames.
3. `01-part1`'s closing push cropped the `Output / OOB` box at the right edge; softened from
   scale 1.16 to 1.08 with a small x shift.

## Shorts lane (template v2) — PASS

Five 1080x1920 beat-card Shorts, re-cut against the new narration
(`loudnorm I=-16:TP=-3` per cut) and re-rendered sequentially under
`flock ~/proj/youtube/.render.lock` on port 9025.

| short | span (s) | duration (s) | delta | peak | frame | edge L/R |
|---|---|---|---|---|---|---|
| cmdi-01-cold | 152.9 | 152.900 | 0.000 | -4.3 dB | 1080,1920 | 0 |
| cmdi-02-seam | 155.067 | 155.067 | 0.000 | -3.4 dB | 1080,1920 | 0 |
| cmdi-03-blind | 176.833 | 176.833 | 0.000 | -4.5 dB | 1080,1920 | 0 |
| cmdi-04-fix | 98.467 | 98.467 | 0.000 | -4.2 dB | 1080,1920 | 0 |
| cmdi-05-recap | 33.4 | 33.400 | 0.000 | -4.1 dB | 1080,1920 | 0 |

Phone-scale QA (405x720 from the finished encodes): headlines ~23 px, detail ~12 px,
captions <=3 lines inside the rail, no flank clipping, caption band clear of the beat card.

## Pacing, measured on the delivered master (v1 vs v2)

1 fps frame-diff, longest static window per shot, final state:

```text
v1  15 shots:  worst 10 s   median 8 s   quiet 74 %
v2  34 shots:  worst 10 s   median 6 s   quiet 71 %
```

The 16 s outlier that survived three "pacing" attempts was **not a pacing problem**: shot 10
of `02-labs` opens the `w5` world and my split op table omitted that world's fade-in, so the
shot rendered **empty** for 17 s. Every beat added to it was invisible because the frames
were blank, which is why camera moves and chips alike "failed to move the metric". Adding
`yield* w5().opacity(1, 0.45, easeOutCubic)` at the shot head took it from 16 s to 5 s and
made the shot render at all.

That also produced a better QA check than the diff metric: scanning the master for
near-blank seconds (bright-pixel count in the content band) now reports **none** apart from
the t=0 fade-in from black. Every other shot that opens a world already carried its fade.

Remaining 10 s windows: shots 17 (`03-oob` redirection), 28 (`05-fix` bridge), 32
(`06-recap` first half) — normal long shots, not blanks.

## Standing QA step (added after this build)

Blank-shot scan — sample the master every 2 s and count bright pixels in the content band
(excluding masthead and caption rail); two consecutive samples under threshold mean the shot
is rendering empty. The frame-diff metric cannot see this: a blank shot and a static shot
both read as "quiet", which is how a 17 s empty shot in `02-labs` survived three pacing
attempts. Run it next to `verify_master.py` on every video.

Current result for this master: **no blank stretches** (only the t=0 fade from black).
Cross-checked the other three masters the same way: `deserialization` none,
`authentication` none, `prototype-pollution` a ~2-4 s near-blank at its scene 3|4 seam
(454 s) — separate project, worth a look.

## Known limits

- v1 snapshot kept at `.v1/` (master 673.767 s, 15-shot scenes, old narration) purely as a
  rollback; it is not part of the deliverable.
- Shorts are beat-card re-stagings, not crops of the master — the master's dashboards are
  ~19 px body copy and stay illegible at phone width.
