# Verification receipt — OS Command Injection Explained (command-injection/)

Built from `portswigger-series/scripts/command-injection/script.md` through the house
Motion Canvas pipeline: KittenTTS 2 voice clone of `voice.m4a` on Kaggle 2xT4, frame-exact
retime, synthesized interface SFX, burned cue captions.

```text
master (burned captions):   output/command-injection-explained.mp4
SRT (editable):             captions.srt        (81 cues, ends 11:13.467)
thumbnail (1920x1080):      thumbnail.png        (+ thumbnail_card320.png)
duration:            673.767 s (11:13.8) — equals sum(D) and the narration track
resolution:          1920x1080
frame rate:          30 fps
video codec:         H.264 (libx264, yuv420p, crf 18)
audio codec:         AAC 24 kHz mono
loudness:            -14.9 dB mean / -3.8 dB max (highpass 70 Hz + loudnorm -14 LUFS)
full decode:         clean
flash scan:          1348 frames @2fps, none over threshold
silences >1.5 s:     none @-35 dB
speech profile:      673/673 s active; final 120 s: 120/120 active; last speech at 672 s
sync:                master 673.767 s vs sum(D) 673.767 s -> delta +0.000 s
seams (scene cuts):  146.53 / 293.77 / 466.47 / 546.23 / 641.83 s vs plan +0.10..+0.40 s
release checker:     python3 scripts/verify_master.py output/command-injection-explained.mp4
                     --scenes-dir src/scenes  ->  RESULT: PASS
```

## Narration (real TTS — no placeholder)

- Kaggle batch `hajjilla/cmdi-tts` (pushed 04:09, COMPLETE 04:35): **15/15 segments,
  0 failed**, 669.2 s of raw audio. Kernel title had to match the slug (`cmdi-tts`) or
  `SaveKernel` returns 409.
- `scripts/retime.py` (remapped to this project's 6 scenes / 15 shots, quizzes at shots 6
  and 13, ring 6 s) rewrote every `D` record and assembled `narration-real.wav`:
  673.767 s, 24 kHz mono, highpass 70 Hz + two-pass loudnorm to -14 LUFS / -2 dBTP.
  Measured **-14.9 dB mean / -3.8 dB max**. Sum check `audio=673.767 sum(D)=673.767
  delta=+0.000`, 213 synthesized SFX events.

## Scenes (15 shots / 6 scenes), all authored this build

`01-part1` (stock-check cold open, 2014-2024 timeline, The Shell Pipeline seam, echoed
simple case), `02-labs` (six separators with A/B exit-code blocks, quote contexts, quiz 1),
`03-oob` (timing + redirection, Collaborator DNS, exfiltration walkthrough), `04-detect`
(shell-prone features + four-step probe ladder, verification checklist), `05-fix` (sever the
shell, argv[] and allowlists, quiz 2), `06-recap` (pipeline bypassed, four callouts, title
card). `src/components/pipeline.tsx` is the new recurring `ShellPipeline` primitive
(5 stages, `sever()`, `bridgeIn()`, `highlight()`, `pulse()`).

## Visual QA (round 1, 45 probes at 25/55/88 % per shot, 5 contact sheets)

Four defects found and fixed before the shipped render:

1. **Pipeline clipped at both frame edges** — 5 stages at PITCH 420 spanned 1980 px on a
   1920 canvas. PITCH reduced to 372 (1788 px), verified in shot 2/4/7/12/14 frames.
2. **Separator row 6 (`\n / %0a`) rendered outside its panel**, overlapping the chip
   below; rewritten as an explicit row with a two-line symbol cell and fenced text.
3. **The sever X sat over `App builds`** instead of `Shell parses` (stage index 2) — cut
   node moved to x=0; bridge label cleared off the boxes.
4. **`CORRECT` badges were clipped at the right edge** in both quizzes — moved from
   x=700 to x=540.

Captions: the CAPS records carried TTS-normalised phrasing ("dollar-sign parentheses",
"percent zero a"); restored to real tokens (`$( )`, `|`, `%0a`, `/bin/sh`,
`/var/www/images`, `shell=False`, `execFile`, `whoami`) and the master re-rendered so the
burned rail matches `captions.srt` (verified: frame at 10 s reads
"append a | and whoami to the store ID").

## Pacing pass (05:54 render)

Measured on the delivered master at 1 fps (a second with frame-diff < 0.15 counts as
static). Per-shot longest static window, before -> after this pass:

```text
shot   0   1   2   3   4   5   6   7   8   9  10  11  12  13  14
before 6  10  11   7   8  10   9   9  11   9   7   7  10  10   8   (worst 11, median 9, 75 % quiet)
after  7   9   9   4   8  10   9   9   6   9   7   7  10  10   8   (worst 10, median 9, 74 % quiet)
```

Four closing camera pushes replaced long tails (all inside `pacer().at()` marks, per-shot
`resetCamera()` keeps them from leaking):

- shot 1: push onto the 2024 Ivanti card instead of holding the wide timeline — 10 s -> 9 s
- shot 2: push into the severed shell stage over the contractor note — 11 s -> 9 s
- shot 3: push into the two split processes on "echoed" — 7 s -> 4 s
- shot 8: push onto the Collaborator log after the DNS queries land — 11 s -> 6 s

Still 10 s: shots 5 (separator ladder), 12 (fix panels) and 13 (quiz 2). Those windows sit
between phases that already exist; cutting them further needs an extra state-changing beat
per shot rather than camera work, which is the same limit recorded in the
prototype-pollution receipt.

### Second pacing pass (06:22 render)

Two more shots got a real mid/late state change, both measured:

- shot 12 (`05-fix`): a coral strike through the unsafe `exec("ping -c 1 " + host)` line
  plus a "concatenation is the bug, not the payload" chip at 36 % — **10 s -> 8 s**.
- shot 13 (quiz 2): a post-reveal chip ("the shell never left · only the separator list
  changed") at 62 %, after the CORRECT badge — **10 s -> 8 s**.

Result: worst 10 s (unchanged), **median 9 s -> 8 s**, quiet seconds 74 %.

Shot 5 (separator ladder, 10 s) — third attempt, still 10 s. A new `Line` + `Chip` inside
that world zeroed the scene duration in the pass (the classic Motion Canvas "duration
sticks at 0" failure), so `02-labs` was bisected (`duration 0` vs `05-fix duration 2870`)
and that version reverted. The replacement re-drives **existing** nodes instead — Command B
dims to 0.25 at 42 % while Command A pulses at 52 %, the `&&`/`!exit 0` consequence — and
`02-labs` keeps its 4416-frame duration. The measured window does not move: a 520x92 block
dimming is below the 1 fps / 320-px diff threshold, so the metric cannot see it even though
the frames show it. Shot 5's remaining 10 s is therefore the metric's floor, not an
untouched shot.

Final state: median 8 s, worst 10 s (shot 5 only), 74 % quiet seconds.

### Audio-provenance check (shorts vs master)

Each short's `narration-cut.wav` is a real slice of the delivered `narration-real.wav`,
not a stale or re-synthesised take. Verified by 1-second window cross-correlation at the
scene offsets derived from the current D records (`max corr` over offsets -64..+64 samples):

```text
cmdi-01-cold   1.0000  (+0)
cmdi-02-seam   1.0000  (-8)
cmdi-03-blind  1.0000  (+8)
cmdi-04-fix    1.0000  (-8)
cmdi-05-recap  1.0000  (-8)
```

The +-8-sample (0.33 ms) boundary difference is ffmpeg's `-ss/-t` rounding versus the
`round(start * sr)` slice, not drift: cut duration equals the scene span to 0.000 s for all
five (146.433 / 147.133 / 172.600 / 95.600 / 32.333 s).

## Shorts lane (template v2) — PASS

Five 1080x1920 vertical Shorts, authored FOR vertical (beat cards, 62 px headlines, 34 px
detail, accent rule, `NN / 0N` index) from each scene's own narration cut, rendered
sequentially under `flock ~/proj/youtube/.render.lock` on port 9025.

Numeric QA (delivered H.264 files, 3 probes at 15/45/80 % of each span; edge = bright
pixels (luma > 40) in the outer 4 columns):

| short | span (s) | duration (s) | delta | peak | frame | edge L/R |
|---|---|---|---|---|---|---|
| cmdi-01-cold | 146.43 | 146.433 | 0.003 | -2.9 dB | 1080,1920 | 0 |
| cmdi-02-seam | 147.13 | 147.133 | 0.003 | -2.9 dB | 1080,1920 | 0 |
| cmdi-03-blind | 172.6 | 172.600 | 0.000 | -3.0 dB | 1080,1920 | 0 |
| cmdi-04-fix | 95.6 | 95.600 | 0.000 | -2.9 dB | 1080,1920 | 0 |
| cmdi-05-recap | 32.33 | 32.333 | 0.003 | -3.0 dB | 1080,1920 | 0 |

Phone-scale QA (405x720 from the finished encodes): headlines ~23 px, detail ~12 px,
captions <=3 lines inside the rail, no flank clipping, caption band clear of the beat card.
All five pass.
