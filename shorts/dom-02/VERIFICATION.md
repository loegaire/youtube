# Verification receipt — DOM-Based Vulnerabilities Explainer (dom/)

Video built from `DOM-Based Vulnerabilities Explainer Video Script.md` via the
house Motion Canvas pipeline (xss/ precedent): KittenTTS 2 voice clone of
voice.m4a on Kaggle 2xT4, burned mono-font captions, flat house palette,
synthesized interface SFX (keys/clicks/whooshes/pops/thunks/dings/buzzes).

```text
clean/captioned master (burned captions are the house default): output/dom.mp4
SRT (editable, source-correct):                                captions.srt
thumbnail (caption-free hero frame):                           output/thumbnail.png
duration:            515.333 s (8:35) — equals sum(D) and the audio plan exactly
resolution:          1920x1080 square pixels
frame rate:          30 fps
video codec:         H.264 libx264 crf18 veryfast, yuv420p, +faststart
audio codec:         AAC 192k, 24 kHz mono (KittenTTS 2 native rate)
loudness:            -14.5 dB mean, -1.1 dB max (highpass 70 Hz + loudnorm -14 LUFS / -1.5 dBTP)
full decode:         clean (ffmpeg -f null, no errors)
tail:                closing VO present to the end; audio peak-profile verified on the master
TTS batch:           27/27 segments OK (hajjilla/dom-tts) + fix batch 4/4 OK
                     (hajjilla/dom-tts-fix1: segments 011/017/023/026 re-recorded, failed: [])
renumbered dialogue: quiz answers now count options 1/2/3 on screen AND in narration
                     ("Option 2.", "2. Browsers that follow...", "2. It closes...",
                     "Option 3. Fix one is solid...") — faster-whisper-verified
sync:                narration-real.wav == sum(D) == 515.333 s (0.000 s delta, frame-exact retime)
interface SFX:       246 events mapped shot-relative (synthesized in retime.py — no assets):
                     keystrokes under all on-screen typing (scenes 1/5/6), clicks on tab/
                     button presses, whooshes on pane slides + camera moves, sweeps on
                     zooms/wipes, pops on element light-ups, thunks on stamps, dings on
                     checkmarks/alerts, buzz on 404/no-alert; countdown ticks + closing
                     chord unchanged; event positions = plan positions (cursor-advanced
                     per shot in the plan walk — verified: bursts land at 4.05/4.83 s in
                     shot 0, ticks 6/6 in the quiz-1 countdown, keys peak ~25% vs speech)
visual QA:           preview rounds 1-3 (66 + 30 + 10 frames) + encode rounds on the
                     H.264 master — all shots pass
density/overlap fixes (QA round 3, all verified on rendered frames):
  scene 1            three annotation chips stacked vertically at distinct y (was
                     chip-on-chip); caption clearance preserved
  scene 3            rule label chip moved clear of the column headers (y -97 -> -88);
                     source rows end above the caption band; quiz-1 option tabs 1/2/3
  scene 4            alert dialog dropped below the track-panel header (header readable);
                     if-line zoom panel carries both code lines inside its box
  scene 5            verdict chips 1/x 2/check 3/x with lanes clear of the console strip
  scene 6            checklist rows compacted (22px pitch) above the caption; canary/
                     text-node chips moved below the VERIFICATION header; 2x2 sink grid
                     cells de-numbered (numbers were redundant with the caption); quiz
                     shot dims BOTH DevTools and checklist; tick marks restored as the
                     checklist returns; quiz options 1/2/3
  scene 7            quiz options 1/2/3 with caption "Option 3."; options fade out before
                     the demo/table (de-densifies the answer span)
  scene 8            module titles fs 22 -> 20 (no wrap)
retime/SFX pipeline:  scripts/retime.py — plan walk advances cursor per shot (seg
                     durations from durations.json); D records frame-exact; tick spans
                     emit silent frames (compression bug from round 1 stays fixed);
                     SFX_SAMPLES synthesized at 24 kHz, SFX_EVENTS per shot, overlay
                     bounded to the master length
final QA round (on the H.264 master):
  audio spot checks  typing keystrokes audible in shot 0 (peak 25%, 29 active 100 ms
                     bins), quiz-1 ticks 6/6, renumbered VO + closing speech at full
                     level; -14.5 dB mean; clean full decode
  spot frames        rule + grid frames re-checked on the master: label clear of the
                     headers, grid cells unnumbered, checklist dimmed, caption correct
thumbnail:           scene-2 hero frame (fully built tree + JS badge + power chips),
                     verified legible at 1920x1080; caption band present (house style)
```

## Shots (33) vs script beats

All 8 scenes implemented to the script's beat structure: 1A-1D typing/cut/run/name,
2A-2D round trips/transition/live tree/attack surface, 3A-3D pipeline + quiz 1,
4A-4C three exploit paths, 5A-5C quiz 2, checks 1-5 with quiz 3 inside check 4,
7A-7C quiz 4 audit, closing map with the four-module light-up and cut to black.
Four 6-second radial countdowns (2:52 / 5:03 / 6:44 / 7:44 plan positions —
actual positions follow the real TTS durations).
