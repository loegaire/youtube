# Verification receipt — Web Cache Poisoning Explainer (web-cache/)

Video built from `Web Cache Poisoning - Explainer Video Script.md` via the house
Motion Canvas pipeline: KittenTTS 2 voice clone of `voice.m4a` on Kaggle 2×T4,
burned mono-font captions, flat house palette, synthesized interface SFX,
JWT-style cold-open title card whose built frame is the thumbnail.

```text
master (captions burned, house default):   output/web-cache-poisoning-explained.mp4
SRT (editable, source-correct):            captions.srt
thumbnail (built title card, 2.2 s):       output/thumbnail.png (+ thumbnail-320.png)
duration:            455.833 s (7:35.8) — equals sum(D) and the audio plan exactly
resolution:          1920x1080 square pixels
frame rate:          30 fps
video codec:         H.264 libx264 crf18 veryfast, yuv420p, +faststart
audio codec:         AAC 192k, 24 kHz mono (KittenTTS 2 native rate)
loudness:            -15.5 dB mean, -3.5 dB max (highpass 70 Hz + loudnorm -14 LUFS / -2.0 dBTP)
full decode:         clean (ffmpeg -f null, no errors; 912-frame flash scan clean)
tail:                closing VO present to the end; speech profile 455/455 s active,
                     final 120 s 120/120 active, last speech at 454 s (tail silence 0 s)
TTS batch:           38/38 segments OK, failed: [] (web-cache-tts, interactive 2×T4
                     session; the CLI batch version sat QUEUED for >2 h on Kaggle's
                     known batch-scheduler bug while quota showed 27.9 h free)
sync:                narration-real.wav == sum(D) == 455.833 s (0.000 s delta)
seam drift:          +0.10..+0.50 s across the 12 scene cuts (house-accepted 0.5 s ceiling)
interface SFX:       331 events mapped (fraction-of-D SFX_EVENTS + keys under typing;
                     clicks on tabs/stamps, whooshes on slides/camera moves, sweeps on
                     zooms, pops on light-ups, thunks on stamps, dings on checks,
                     buzz on errors), 13 countdown ticks + 3 chimes + closing chord
visual QA:           preview rounds at 45%/90% through every shot (78 frames) +
                     encode rounds on the H.264 master (78 frames; 6-up contact sheets)
thumbnail:           frame at 2.2 s of the built cold-open card — WEB CACHE / POISONING /
                     "How one request poisons the copy everyone trusts" / topic line,
                     no captions; verified at 1920x1080 and 320x180 ("POISONING" legible)
ASR (faster-whisper small on the master):
  5-14 s               "Imagine you open a website you use every day. The address is
                      correct, the padlock is there, and you did not click anything strange." ✓
  60-72 s              "Now User B asks for the same page. The cache already has it, so
                      it answers directly. This is a hit. The server never sees User B's request." ✓
  225-238 s            "The server trusts the header and writes the attacker's domain into
                      the script tag ... The cache saves it under the key for the ordinary..." ✓
  440-455 s            "Option 2. The attacker's value never reaches your app. To recap,
                      poisoning needs an input that changes the response, a cache key that
                      ignores it and a response that gets saved. Break any one ... the attack fails." ✓
release checker:     PASS (verify_master.py: decode, sync -0.000 s, no flash frames,
                     speech profile, loudness, seam drift +0.10..+0.50 s)
```

## Shots (39) vs script beats

All 12 script scenes implemented to the beat structure: hook (silent JWT-style
title card → one attacker request → poisoned copies for every visitor → title),
cache MISS/HIT/max-age, key extraction (method/path/Host) and unkeyed headers,
quiz 1 (cookies unkeyed → server once), harmful copy + two conditions + overlap,
X-Forwarded-Host attack (template → MISS → response → stored under the normal
key → victim HIT), safe testing (reflection → X-Cache/Age → cache buster),
quiz 2 (three sites, only site 2), DoS + CVE-2025-49005 (HTML/RSC, Vary),
impact vs deception, four-item defense checklist with Nginx/Vary/error code,
final quiz (option 2) and three-condition recap + end card.

Quiz rings run AFTER the question speech and are aligned from D, not a fixed
offset: shot 12 (D 16.67, 5 s ring), shot 25 (D 15.47, 5 s), shot 36 (D 11.17,
3 s). Ticks land at speech end + 0.3 s in both the mix and the scene.

## Defects found and fixed during QA

- class refs bound to wrapper `<Node>`s (CacheBox/KeyBox/QuizCard/TimerRing/
  CodeEditor) aborted the duration pass at 0; refs moved onto the components
  (this was the root cause of early "duration 0" probes)
- scene 3 key chips stayed over the key rows after landing → chips fade as rows land
- scene 2 hand-off card overlapped User A's figure → moved clear of the circle
- scene 5 POISONABLE box collided with the two condition labels → moved down
- scene 6 response card overlapped the origin header → moved above the server;
  stored-key card narrowed to fit the cache↔origin gap; unkeyed header shortened
- scene 9 DoS error/cache stack overlapped and was clipped by the column →
  re-stacked inside the clip; RSC cache slot raised inside the column
- scene 12 answer options touched the quiz card → spacing opened

## Shorts (4, vertical 1080x1920)

All cut from the master's narration at the retimed scene spans, scaled with the
house 0.5625 wrapper, large translucent captions (48 px, 30-char wrap, 560 px
panel), peak-normalized to -3 dB:

```text
shorts/webcache-01/webcache-01.mp4   34.900 s  "One request poisons everyone"      (scene 1)
shorts/webcache-02/webcache-02.mp4   37.067 s  "The two conditions behind it"       (scene 5)
shorts/webcache-03/webcache-03.mp4   30.533 s  "Can this site be poisoned?"         (quiz 2)
shorts/webcache-04/webcache-04.mp4   28.000 s  "Break any one condition"            (recap)
```

Each: duration == span (delta 0.000 s), H.264 1080x1920@30 + AAC, max -2.9..-3.0 dB,
mean -14.4..-14.8 dB, 3 frames per short OCR-checked (25/55/85%) — captions complete
inside the panel, upper content band non-blank, nothing clipped.
