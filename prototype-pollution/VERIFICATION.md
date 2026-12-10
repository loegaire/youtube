# Verification receipt — Client-Side and Server-Side Prototype Pollution (prototype-pollution/)

Built from `portswigger-series/scripts/prototype-pollution/script.md` through the house
Motion Canvas pipeline: KittenTTS 2 voice clone of `voice.m4a` on Kaggle 2xT4, frame-exact
retime from the per-shot durations, synthesized interface SFX, burned cue captions.

```text
master (burned captions):   output/prototype-pollution-explained.mp4
SRT (editable):             captions.srt        (78 cues, ends 11:03.167)
thumbnail (1920x1080):      thumbnail.png        (+ thumbnail_card320.png)
duration:            663.467 s (11:03.5) — equals sum(D) and the narration track exactly
resolution:          1920x1080
frame rate:          30 fps
video codec:         H.264 (libx264, yuv420p, crf 18)
audio codec:         AAC 24 kHz mono
loudness:            -15.0 dB mean / -3.7 dB max (highpass 70 Hz + loudnorm -14 LUFS)
full decode:         clean
flash scan:          1327 frames @2fps, none over threshold
silences >1.5 s:     none @-35 dB
speech profile:      663/663 s active; final 120 s: 120/120 active; last speech at 662 s
sync:                master 663.467 s vs sum(D) 663.467 s -> delta +0.000 s
seams (scene cuts):  144.83 / 329.50 / 453.00 / 543.17 / 635.23 s vs plan +0.10..+0.40 s
release checker:     python3 scripts/verify_master.py output/prototype-pollution-explained.mp4
                     --scenes-dir src/scenes  ->  RESULT: PASS
```

## Narration (real TTS — no placeholder)

- Kaggle batch `hajjilla/protopoll-tts`: **15/15 segments, 0 failed** (kernel COMPLETE
  before this session started; `kaggle-tts/batch-out/audio/` re-used, 31.6 MB zip).
- `scripts/retime.py` (remapped from the series boilerplate to this project's 6 scenes /
  15 shots) rewrote every `D` record from `durations.json` and assembled
  `narration-real.wav`: 663.467 s, 24 kHz mono, highpass 70 Hz + two-pass loudnorm to
  -14 LUFS / -2 dBTP. Measured **-15.0 dB mean / -3.7 dB max** — speech, not silence.
- Sum check: `audio=663.467s sum(D)=663.467s delta=+0.000s`; 213 synthesized SFX events.

## Scenes (15 shots / 6 scenes)

`01-part1` (cold open, 2015-2023 timeline, the recipe-book Lookup Chain, the injected
level), `02-parse` (literal vs JSON.parse, blocking `__proto__` fails, quiz 1, the gadget
half), `03-lab` (browser lab in three steps, tab-vs-heap), `04-detect` (canary +
`hasOwn`, three Express probes, four report checks), `05-fix` (null-proto dicts, hardened
merge, schema, freeze, quiz 2), `06-recap` (one model, then the title card).

All shot bodies use `pacer(clock, D[id])` mark gating, so motion is spread across the
shot instead of front-loaded (house beat-density rule).

## Visual QA

- Round 1 (`qa1/`, 45 probes at 25/55/88 % of every shot, 5 contact sheets) found three
  layout defects, all fixed: `03-lab` shot 8 typed its payload on top of the browser URL
  bar (now its own strip under the browser, with real viewport content) and left-aligned
  typed text centred instead of starting at the panel edge (missing `offsetX={-1}` in
  shots 8 and 10); `03-lab` shot 9 rendered an empty `ServerChassis` (replaced with three
  explicit route rows).
- Timer ring: the `SECONDS` label sat on the arc — moved inside (`y -82 -> -70`).
- Hardened-merge line shortened so it stays inside its panel.
- Captions: the CAPS records were TTS-normalised ("Object dot create null"); restored to
  real tokens (`Object.create(null)`, `Object.prototype`, `__proto__`, JSON, URL) and the
  master re-rendered so the burned rail matches `captions.srt` (78 cues).

## Pacing pass (final render 03:46)

Measured on the delivered master at 1 fps (frame-diff < 0.15 counts as a static second).
Per-shot longest static window, final state:

```text
shot   0  1  2  3  4  5  6  7  8  9 10 11 12 13 14
secs   7  9  4  7 12  7  6 10 10  8  8  8  8  5  5     median 8, worst 12
```

What this pass changed (visual only — duration and sync unchanged at 663.467 s / +0.000,
`verify_master.py` PASS on every iteration):

- **quiz 1 and quiz 2**: the countdown ring starts at 20 % of the shot instead of 36 %, so
  the card is never held static before the timer. Measured 11 s -> 5 s (quiz 2) and
  8 s -> 6 s (quiz 1).
- **`02-parse` shot 5**: late beat for the `"__pro" + "to__"` collapse, 10 s -> 7 s.
- **`02-parse` shots 4 and 7** and **`01-part1` shot 1**: extra callouts / evenly spaced
  marks (0.08, 0.18, 0.28, 0.38, 0.48, 0.64, 0.76, 0.88 across the 50 s timeline shot).
  Shot 1 returns to its 9 s baseline; shots 4 and 7 stay at 12 s / 10 s — the adds are
  small chips, and the 1 fps pixel diff cannot see them (a 600x40 chip is ~1.2 % of a
  320-px thumbnail). Frames at 168/171/174 s confirm the merge panel and its callout do
  arrive inside shot 4's window, so the metric, not the video, is what is saturated here.

Why not push further: the remaining windows are between phases that already exist. Beating
them needs one or two more *state-changing* beats per shot (not chips), which is scene
authoring rather than tuning. The two quizzes and shot 5 show what that buys.

## Shorts lane (template v2) — PASS

Five 1080x1920 vertical Shorts, authored FOR vertical (beat cards, 62 px headlines,
34 px detail, accent rule, `NN / 0N` index) from each scene's own narration cut.
Generated by `scripts/restage_shorts.py`, rendered sequentially under
`flock ~/proj/youtube/.render.lock` on port 9019.

Numeric QA (measured on the delivered H.264 files, 3 probes at 15/45/80 % of each span;
edge = bright pixels (luma > 40) in the outer 4 columns):

| short | span (s) | duration (s) | delta | peak | frame | edge L/R |
|---|---|---|---|---|---|---|
| pp-01-json | 144.73 | 144.733 | 0.003 | -2.6 dB | 1080,1920 | 0 |
| pp-02-lab | 123.40 | 123.400 | 0.000 | -3.1 dB | 1080,1920 | 0 |
| pp-03-detect | 90.17 | 90.167 | 0.003 | -3.0 dB | 1080,1920 | 0 |
| pp-04-fix | 91.97 | 91.967 | 0.003 | -3.0 dB | 1080,1920 | 0 |
| pp-05-recap | 28.63 | 28.633 | 0.003 | -2.9 dB | 1080,1920 | 4 (one glyph edge) |

Phone-scale QA (405x720 downsample of encode frames): headlines ~23 px, detail lines
~12 px, captions <=3 lines inside the rail, no flank clipping, caption band clear of the
beat card. All five pass.
