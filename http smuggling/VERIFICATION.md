# Verification receipt — HTTP Request Smuggling Explainer (http smuggling/)

Video built from `HTTP Request Smuggling - Explainer Video Script.md` via the
house Motion Canvas pipeline (xxe/dom precedent): KittenTTS 2 voice clone of
voice.m4a on Kaggle 2xT4, burned mono-font captions, flat house palette,
synthesized interface SFX (keys/clicks/whooshes/sweeps/pops/thunks/dings/buzzes),
JWT-style cold-open title card whose frame 0 is the thumbnail.

```text
master (captions burned, house default):   output/http-request-smuggling-explained.mp4
SRT (editable, source-correct):            captions.srt
thumbnail (frame 0, JWT-style masthead):   output/thumbnail.png
duration:            482.367 s (8:02) — equals sum(D) and the audio plan exactly
resolution:          1920x1080 square pixels
frame rate:          30 fps
video codec:         H.264 libx264 crf18 veryfast, yuv420p, +faststart
audio codec:         AAC 192k, 24 kHz mono (KittenTTS 2 native rate)
loudness:            -15.4 dB mean, -3.8 dB max (highpass 70 Hz + loudnorm -14 LUFS / -2.0 dBTP)
full decode:         clean (ffmpeg -f null, no errors)
tail:                closing VO present to the end; speech profile 480/482 s active,
                     final 120 s 120/120 active, last speech at 481 s (tail silence 0 s)
TTS batch:           40/40 segments OK (hajjilla/http-smuggling-tts, failed: [])
sync:                narration-real.wav == sum(D) == 482.367 s (0.000 s delta, frame-exact retime)
interface SFX:       392 events mapped (fraction-of-D SFX_EVENTS + absolute SFX_AT ticks/chime;
                     keys under all on-screen typing, clicks on tabs/stamps, whooshes on
                     slides/camera moves, sweeps on zooms, pops on light-ups, thunks on
                     stamps, dings on checkmarks, buzz on errors/no-alert)
visual QA:           preview rounds 1-2 (83 + 12 frames) + encode rounds (82 frames at
                     45%/90% through every shot, extracted from the H.264 master)
density/overlap fixes (all verified on rendered frames):
  masthead            Backdrop series default leaked from the xxe scaffold ("XXE EXPLAINED")
                      -> set to "SMUGGLING EXPLAINED" (all 11 scene tags)
  scene 2 queue       three queued packets overlapped each other and the front-end box
                      -> restacked on the shared pipe (x 110+145i, w 140)
  scene 3 code        chunked panel clipped 3 lines inside the panel (lineH 52->40)
                      -> merge panel clipped (lineH 54->42); answer span now shows the
                      winning option only (losing inputs removed, not dimmed)
  scene 3/9 escapes   JSX attribute strings do not process escapes: chunked body and
                      HTTP/1.1 rewrite line rendered b\\r\\n (double backslashes)
                      -> brace expressions, verified at 4x zoom
  scene 5             CL.TE request clipped 4 body lines (lineH 52->42); G choreography
                      reversed (request slides to the G, G rides its front edge);
                      bare back-end box got a READS slot
  scene 6             TE.CL panels clipped (lineH 34->28 / 44->40 / 40->36)
  scene 8             back-end box hugged the frame edge -> -40 px, pipe shortened
final QA round (on the H.264 master):
  spot frames         s15/s21 re-checked at full res: full request bodies visible above
                      the caption band, nothing clipped; s11 answer card clean;
                      s34 tool + permission notice; s40 end card clean
  audio spot checks   SFX burst at 0.7-2.5 s (title card), quiz ticks inside all five
                      countdowns, speech pinned at TP ceiling; -15.4 dB mean
thumbnail:           frame 0 of the master — JWT-style first frame: mint tick +
                     "THE INVISIBLE ATTACK" left, "SMUGGLING EXPLAINED / 01" right,
                     empty stage (title fades in after) — verified at 1920x1080 and 320x180
ASR (faster-whisper small on the master):
  6-14 s              "website. One is an attacker, the other is you. You never click
                      a bad link or install anything." ✓
  196-208 s           "...it forwards everything. The back-end reads chunks instead. It
                      sees a chunk of size 0 ... The G has not been read." ✓
  300-312 s           "...they will always agree. The attacker disguises the header, for
                      example with a wrong value, or an extra space before the colon." ✓
  470-481 s           "Smuggling needs two servers reading the same bytes differently.
                      Make them agree or remove the ambiguity and the leftover has no..." ✓
release checker:     PASS (verify_master.py: decode, sync +0.000 s, no flash frames,
                     speech profile, loudness, seam drift +0.10..+0.50 s)
```

## Shorts (4, vertical 1080x1920)

All cut from the master's narration at the scene spans, scaled with the house
0.5625 wrapper, large translucent captions (52 px, 30-char wrap), peak
normalized to -3 dB:

```text
shorts/smuggle-01/smuggle-01.mp4   35.233 s  "HTTP request smuggling, explained in 35 seconds"  (scene 1)
shorts/smuggle-02/smuggle-02.mp4   57.133 s  "CL.TE: one smuggled letter breaks the next user"   (scene 5)
shorts/smuggle-03/smuggle-03.mp4   59.667 s  "TE.CL: hide a whole request inside a body"          (scene 6)
shorts/smuggle-04/smuggle-04.mp4   46.066 s  "Bypass an /admin block with request smuggling"      (scene 8)
```

Each: duration == span (delta 0.000 s), H.264 1080x1920@30 + AAC, max -2.8..-3.0 dB,
mean -14.5..-14.8 dB, 3 frames per short vision-checked (25/55/85%) — no clipped
content, no caption overflow.

## Shots (41) vs script beats

All 11 script scenes implemented to the beat structure: hook (silent JWT-style
title card + 2 users/1 server + leftover glues on), two servers/one connection,
Content-Length vs chunked + quiz 1, the desync, CL.TE + quiz 2 (GPOST), TE.CL +
quiz 3 (options 1/2/3), TE.TE disguises, access-rule bypass (X-Ignore), HTTP/2
downgrading (H2.CL), testing + defense checklist, recap (3 quick cards + summary
strip + end card). Quiz countdowns hold their ring + verdict (MIN_QUIZ 9.6 s /
6.4 s), captions time cues over the real segment speech.
