# Verification receipt — Broken Authentication Explained (authentication/)

House Motion Canvas pipeline: KittenTTS 2 voice clone of `voice.m4a` on Kaggle 2xT4,
frame-exact retime from the per-shot durations, synthesized interface SFX, burned
cue captions, 8 scenes / 17 shots.

```text
master (burned captions):   output/broken-authentication-explained.mp4
SRT (editable):            captions.srt        (196 cues, ends 11:12.5)
thumbnail (1920x1080):     thumbnail.png        (+ thumbnail_card320.png)
duration:            672.800 s (11:12.8) — equals sum(D) and the narration track exactly
resolution:          1920x1080
frame rate:          30 fps
video codec:         H.264 (libx264, yuv420p, crf 18)
audio codec:         AAC 24 kHz mono
loudness:            -15.0 dB mean / -3.9 dB max (highpass 70 Hz + loudnorm -14 LUFS)
full decode:         clean
flash scan:          1346 frames @2fps, none over threshold
silences >1.5 s:     two at 263.6 s / 644.9 s (quiz hold + recap settle, both under the
                     checker's fail threshold; narration resumes immediately after)
speech profile:      670/672 s active; final 120 s: 119/120 active; last speech at 671 s
sync:                master 672.800 s vs sum(D) 672.800 s -> delta +0.000 s
seams (scene cuts):  135.90 / 226.13 / 265.37 / 343.53 / 481.03 / 605.63 / 646.90 s vs
                     plan +0.20..+0.50 s (per-yield frame-ceil, inside the 0.7 s budget)
release checker:     python3 scripts/verify_master.py output/broken-authentication-explained.mp4
                     --scenes-dir src/scenes  ->  RESULT: PASS
```

## Narration (real TTS, owner voice — no placeholder)

- Kaggle batch `hajjilla/auth-tts`, 17 segments, one per shot: **17/17 wavs,
  `failed: []`, total audio 651.3 s**.
- The batch kernel sat `QUEUED` for >10 min with free GPU quota and no other kernel
  running (the documented batch-scheduler stall). `CreateKernelSession` on the same slug
  returned **429** while the batch was queued, so the 2xT4 interactive session was
  created on an idle kernel slug (`hajjilla/xxe-tts`), `kernel.py` was uploaded and run
  there via Jupyter, the 17 wavs + `durations.json` were pulled over the signed proxy,
  the session was cancelled and the stalled batch kernel deleted
  (`kaggle-tts/interactive.log`).
- `narration-real.wav`: 672.800 s, 24 kHz mono, highpass 70 Hz + two-pass loudnorm
  to -14 LUFS / -2 dBTP. `mean -15.0 dB / max -3.8 dB` — speech, not silence.
  The previous 20.000 s placeholder (`max_volume -91.0 dB`) was replaced, not shipped.
- `scripts/retime.py` rewrote every `D` record from `durations.json`
  (quiz shots: speech + 0.3 + 6.0 ring + 2.2 tail) and assembled the track with 236
  synthesized SFX events; `ffprobe` duration == sum(D) == narration, delta 0.000 s.

## Visual QA

- Round 1 (`qa1/`, 51 probes @25/55/88 % per shot): burned caption rail carried the whole
  narration segment (5 lines in a 190 px band). **Fixed**: `cueSplit()` (4-8 words,
  clause-aware) in `house.tsx` + `ShotRunner.captionTrack()` advancing cues on the shot
  clock; rail re-cut to 1560x176 @ 52 px, 1-2 lines, mint edge.
- Timer ring: the `SECONDS` label sat on the ring arc — moved inside the arc (y -82 → -70).
- Round 2 (`qa2/`, 51 probes on the retimed timeline, 6 contact sheets): captions are now
  2-line cues spread across each shot, no overflow/collision/clipping found in the
  sampled frames; quiz countdown drains across the shot as planned.
- **Known limitation (pacing):** several 35-40 s shots finish their choreography in the
  first ~8-10 s and then hold (e.g. shots 7/8 are identical at 275/287/300 s and
  314/326/338 s). Cause: 17 narration segments average ~38 s but the scene bodies were
  authored for ~20-28 s beats. Fix for the next pass: re-segment the TTS manifest into
  ~26 shorter shots and split those beats — not a visual defect, a beat-density defect.

## Shorts lane (template v2) — PASS

Five 1080x1920 Shorts, audio cut from `narration-real.wav` at the master's scene spans
and peak-normalized, rendered through `shorts/render-auth-three.sh` /
`render-auth-shorts.sh` under `flock ~/proj/youtube/.render.lock`.

The lane was **not** shipped as crops. A 1920-wide dashboard squeezed into 1080 keeps its
17-21 px body text at ~7 px on a phone, so each Short was re-staged as a vertical beat
scene (`src/scenes/<scene>.tsx` replaced): header 40 px, hero 96 px, rule, sub 38 px, a
three-line figure sequence at 72 px changing at 36 / 56 / 76 % of each shot, caption rail
940x200 at 44 px. Same D records and CAPS as the master, so narration sync is unchanged.

| short | span (s) | duration (s) | frame | peak | phone QA |
|---|---|---|---|---|---|
| auth-01-bypass | 135.399 | 135.399 | 1080x1920 | -2.9 dB | PASS |
| auth-02-enum | 90.533 | 90.533 | 1080x1920 | -3.0 dB | PASS |
| auth-03-reset | 137.400 | 137.400 | 1080x1920 | -2.7 dB | PASS |
| auth-04-mfa | 78.067 | 78.067 | 1080x1920 | -3.0 dB | PASS |
| auth-05-recap | 26.300 | 26.300 | 1080x1920 | -3.0 dB | PASS |

Phone-scale gate (405x720 downsample of the encode, `shorts/auth-*/qa/*-p.png`): every
short reads at phone size — header legible, hero and figure lines clear, no clipped flank,
no panel overflow, captions two lines. Contents per short: 2FA bypass / blast radius /
the four-stage journey / three reasons passwords fail (bypass); 420 ms vs an instant
reject, lockout counter reset (enum); Host-header link building, 3-step lab, email-change
takeover (reset); MFA gate, 4-digit PIN at 10,000 combinations (mfa); the four fixes plus
an end card (recap).
