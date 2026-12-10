# XXE Explained — verification receipt

Master: `output/xxe-explained.mp4` — 362.867 s (6:03), 1920×1080 @30 fps, H.264 + AAC, 17.0 MB.

Release checker (`verify_master.py`): **PASS**
- full decode: clean
- sync: master 362.867 s vs sum(D) 362.867 s → delta +0.000 s (21 shots, 8 scenes)
- flash scan: 726 frames @2 fps, flags>60: none
- silences >1.5 s @−35 dB: none
- speech profile: 362/362 s active; final 120 s: 120/120 active; last speech at 361 s (tail silence 0 s)
- loudness: −15.2 dB mean / −3.7 dB max (KittenTTS + loudnorm −14 LUFS mix)
- seam drift: +0.10…+0.40 s (uniform per-scene frame-ceil, within tolerance)

TTS: Kaggle batch kernel `hajjilla/xxe-tts`, `failed: []`, per-shot segments retime (speech + 0.3 s gap, min 1.5 s); narration-real.wav = sum(D) exactly.

Encode QA: frames sampled at t=12/100/200/300/350 — request-pipeline diagram, timeline (1998/2002/today), classic in-band payload + echoed /etc/passwd, verification checklist, picoCTF SOAP walkthrough, recap all render correctly.

Fix round: one defect found and re-rendered — timeline zoom-in kept the 1998 annotation visible at frame edge next to the 2002 advisory text (read as overlap); m98 now fades out during the zoom and back on pull-out (commit in src/scenes/02-origin.tsx). Re-rendered 10,898/10,898 frames; t=100 re-checked clean.
