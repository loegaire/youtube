# Verification receipt — SSTI Explained (ssti/)

Video built from `SSTI Explainer Video Script (8 min).md` via the house Motion
Canvas pipeline (dom/ precedent): KittenTTS 2 voice clone of voice.m4a on Kaggle
2xT4, burned mono-font captions, flat house palette, synthesized interface SFX
(keys/clicks/whooshes/sweeps/pops/thunks/dings), countdown ticks + closing chord.

```text
clean/captioned master (burned captions are the house default): output/ssti-explained.mp4
SRT (editable, source-correct):                                captions.srt
thumbnail (JWT-style opening title card, caption-free):        output/thumbnail.png
duration:            610.400 s (10:10) — equals sum(D) and the audio plan exactly
                     (script's "8 min" assumed 155-160 wpm; KittenTTS 2 speaks this
                     voice at ~137 wpm — runtime follows real TTS durations, house rule)
resolution:          1920x1080 square pixels
frame rate:          30 fps
video codec:         H.264 libx264 crf18 veryfast, yuv420p, +faststart
audio codec:         AAC 192k, 24 kHz mono (KittenTTS 2 native rate)
loudness:            -14.4 dB mean, -1.4 dB max (highpass 70 Hz + loudnorm -14 LUFS / -1.5 dBTP)
full decode:         clean (ffmpeg -f null, no errors)
flash scan:          1221 frames @2fps, no white flashes
silences >1.5 s:     none; speech profile 610/610 s active; last speech at 609 s (0 s tail)
TTS batch:           26/26 segments OK (hajjilla/ssti-tts, failed: [])
                     kernel fix of record: decode voice via ffmpeg to s16le/16k float32 and
                     pass SAMPLES to faster-whisper transcribe (new av on Kaggle breaks
                     decode_audio's metadata_errors kwarg — hit 2026-12-02, fixed from dom's
                     kernel, NOT yet backported to the canonical tts/build_kernel.py)
quiz numbering:      digits everywhere (options labeled 1/2/3/4 on screen AND in narration;
                     quiz 3 = T/F chips). ASR-verified "Option 1/2/3..." on the master.
sync:                narration-real.wav == sum(D) == 610.400 s (delta +0.000 s, frame-exact
                     retime); player measures 18334 fr vs sum(D) 18312 fr — the +22 fr
                     per-yield ceil leak is absorbed by the -shortest mux (same as dom)
interface SFX:       197 events + 16 countdown ticks + 3 chimes + closing chord, all
                     positioned as FRACTIONS of each shot's real D (resolved inside the
                     plan walk — stays aligned when TTS durations shift; verified: 0-6 s
                     burst scan shows only title-card events, 6/6 + 5/5 + 5/5 ticks inside
                     the three countdown spans, keys under on-screen typing)
retime pipeline:     scripts/retime.py — plan walk advances cursor per shot, D records
                     frame-exact (whole 30 fps frames), tick spans emit silent frames,
                     highpass + two-pass loudnorm; also writes encode-qa-jobs.json
captions:            scripts/make_captions.py — sentence cues timed by word count from the
                     CAPS records + cumulative D (94 cues, ends 10:10.1); JSON-safe unescape
                     (unicode_escape mangles UTF-8 em-dashes — fixed)
scene pacing:        every shot body reads the shot clock (T() = clock() - 0.3), no t-ledger
                     drift; fraction-of-budget beats keep visuals filling the VO span
thumbnail:           scene-1 title card frame @2.5 s (giant SSTI + tri-color underline +
                     subtitle + topic chips — JWT opening-card style), verified legible
                     at 320x180; caption band absent by design (thumbnail crop)

visual QA:
  preview round 1    qa1/ 12 key frames — found world-fade bug in scene 1 shot 2
  preview round 2    qa2/ full 66-frame map (45%/90% of every shot) — found checklist
                     world never faded in (scene 9 empty), closing-card children kept
                     opacity 0 (main recap line missing), quiz/kettle/CTF stamps
                     invisible (Stamp bakes opacity 0; wrapper fade multiplies to 0)
  preview round 3    qa3/ 9 verification frames — all fixes confirmed on frames
  encode QA          eqa/ 66 frames sampled from the H.264 master at the same per-shot
                     map — all 33 shots pass on the encode (incl. SSTI1 SOLVED and
                     FILTER BYPASSED stamps, checklist ticks, closing recap line)

fixes applied during QA (all verified on rendered frames):
  scene 1            shot 2 world never faded in (empty frames) — added w2 fade
  scene 9            w26 world never faded in — whole checklist scene was empty
  scene 10           closing children had opacity 0 (main recap line missing) —
                     children render via the parent fade now
  scene 4/6/8        Stamp-based verdicts invisible (Stamp component bakes opacity 0):
                     quiz-1 stamp, RCE stamp, SSTI1 SOLVED + FILTER BYPASSED stamps —
                     fade the Stamp node itself, not just the wrapper
  all scenes         replaced t-ledgers with clock()-derived T() (tween-duration
                     undercounts had caused 0.1-0.3 s shot overruns in the first probe)

ASR spot checks (faster-whisper on the delivered master):
  10-30 s    payload phrasing "{{7*7}}" spoken as designed (ASR renders "7 times 7")
  175-195 s  quiz options numbered "Option 1..." (contract intact)
  395-420 s  "picoCTF ... SSTI1 and SSTI2 ... Flask app" — HIT
  596-610 s  closing sentence verbatim — HIT
```

## Shots (33) vs script beats

All 10 script scenes implemented to the beat structure: 1A-1C title card + live
{{7*7}} demo + name-it, 2A-2C PHP-spaghetti before / app→template after /
engine timeline, 3A-3C five-stage pipeline + mini-language zoom + attacker
writes, 4 quiz 1 (question hold / options / 6 s countdown / answer), 5A-5C
'' → __class__ → __mro__ → object → __subclasses__() → RCE, 6A-6C Kettle
Detect / Identify / Exploit, 7 quiz 2 (5 s countdown), 8A-8E picoCTF SSTI1
confirm → config chain → flag → SSTI2 stripped → |attr() bypass, 9A-9B
four-item checklist ticking with the narration, 10 quiz 3 (T/F, 5 s countdown)
+ closing recap card cut to black.
