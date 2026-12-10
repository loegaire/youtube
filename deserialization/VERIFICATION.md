# Verification receipt — Insecure Deserialization Explained (deserialization/)

Built from `portswigger-series/scripts/insecure-deserialization/script.md` through the
house Motion Canvas pipeline (KittenTTS 2 voice clone of `voice.m4a` on Kaggle 2xT4,
frame-exact retime, synthesized interface SFX, burned house captions).

```text
master (burned captions, house default):   output/deserialization-explained.mp4
SRT (editable, source-correct):            captions.srt        (74 cues, ends 11:19.5)
thumbnail (1920x1080, caption-free):       output/thumbnail.png + thumbnail.png
duration:            679.767 s (11:19.8) — equals sum(D) and the narration track exactly
resolution:          1920x1080 square pixels
frame rate:          30 fps
video codec:         H.264 (libx264, yuv420p)
audio codec:         AAC 24 kHz mono
loudness:            -14.9 dB mean / -3.7 dB max
full decode:         clean (ffmpeg -f null, no decoder errors)
flash scan:          1360 frames @2 fps, none over threshold
silences >1.5 s:     none @-35 dB
speech profile:      679/679 s active; final 120 s: 120/120 active; last speech at 678 s
sync:                master 679.767 s vs sum(D) 679.767 s -> delta +0.000 s
seams (scene cuts):  155.57 / 308.17 / 454.60 / 544.20 / 641.07 s vs plan +0.10..+0.40 s
TTS batch:           hajjilla/deser-tts — 17/17 segments OK, failed=[], total audio 674.7 s
release checker:     python3 verify_master.py output/deserialization-explained.mp4
                     --scenes-dir src/scenes  ->  RESULT: PASS
render:              20 406 frames captured headless, libx264 crf18 + aac, -shortest
                     (run under flock ~/proj/youtube/.render.lock)
encode QA:           34 frames at 45%/90% through all 17 shots (eqa2/), tiled 3x3 into
                     eqa2-sheet1..6.png, every shot handoff reviewed
```

## Shots (17) vs script beats

```
01-part1  0 cold open: cookie O:4:"User" admin b:0 -> b:1, admin panel unlocks
          1 real-world impact: 2015 Marshalling Pickles -> 2023 GoAnywhere MFT (130+ orgs, ~1M records)
          2 The Serialization Loop: object -> serialize -> flat blob -> deserialize -> code hooks
          3 four native cookie formats (PHP / Java / Ruby / Python) + lower-third invariant
02-lab    4 PHP wire format anatomy + the Modifying serialized objects lab steps
          5 b:0 -> b:1 flip, re-encode, /admin -> LAB SOLVED
          6 type juggling: i:0 vs secret string, loose == vs strict ===
          7 avatar_link path tamper -> unlink() (application functionality abuse)
03-hooks  8 unserialize() instantiates attacker-chosen classes
          9 magic methods (__destruct/__wakeup) as the trigger surface
         10 gadget chain: POP chain from a normal class to command execution
04-detect 11 phar:// metadata deserialization without an explicit unserialize
         12 wire fingerprints: format prefixes under URL + Base64 layers
05-fix   13 four verification checks before reporting
         14 the real fix: no native deserializers on untrusted input, JSON + schema
         15 HMAC/signatures are mitigation, not a root fix
06-recap 16 The Serialization Loop recap card -> closing
```

## Render rounds (all under `flock .render.lock`)

1. 14:16 — first verified master, `verify_master.py` PASS.
2. 14:42 — re-render after the caption-rail cue splitter and the round-3 visual fixes.
3. 15:42 — re-render after my own encode review of round 2 found two real defects:
   - `cameraTravel` lateral poses (track ±115 px, tilt ±48) pushed the 700 px panels past
     the 1920 frame, cutting the "SIGNATURE & COOKIE FINGERPRINTS" title mid-word at
     t=500. Halved to ±52 / ±24 in `src/components/choreography.ts` (the 1.02 push and the
     rotation are unchanged, so the camera language survives).
   - `05-fix`: the "no class loading · no lifecycle hooks" line sat at y=-170 inside the
     `Win` header bar and collided with the title glyphs, and the store rows at x=-458 ran
     off the left edge under the lateral pose. Moved to y=-138 and x=-300.
   This shipped master is round 3; the receipt block above is its checker output.
4. 16:20 — round 4: clean re-render of the exact round-3 build (`dist/project.js` rebuilt
   at 15:35:26, two seconds after the last `05-fix` edit) after rounds that died mid-flight.
   `verify_master.py` on THIS file prints the receipt block above verbatim
   (679.767 s, delta +0.000 s, speech 679/679, RESULT: PASS).

## QA performed

```text
preview rounds     per-shot frames at 45%/90% through all 17 shots, tiled and reviewed;
                   layout/overlap fixes applied in the build session (rows, ring position,
                   stamp visibility) and re-checked on rebuilt frames
encode QA          34 frames extracted from the FINISHED H.264 master at the same per-shot
                   map (scripts/extract-qa.py -> eqa/), tiled 3x3 -> eqa-sheet1..4.png,
                   every shot handoff reviewed (4 sheets): all stages populated, no empty
                   worlds, no clipped set pieces, captions inside the rail
captions            generated from the CAPS records + cumulative D
thumbnail          cold-open title card region, 1920x1080, no caption rail
```

## Beat-density experiment (2026-12-05 19:01 render) — partial, not the fix

The one remaining quality gap is pacing: measured on the delivered master at 1 fps, the
**longest window with no visible change per shot is 4-26 s (median 12 s)**, and 75 % of all
seconds are visually static. Cause: 17 narration segments average ~38 s while the shot
bodies were authored for 20-28 s beats, so each body front-loads its choreography and then
holds.

Attempt this pass: shots 1 (breach timeline) and 4 (lab intro) were re-paced with
mark-gated phases — `at(f, generator)` waits for `budget * f` before each reveal, so motion
lands at 4/12/24/40/48/62/76 % instead of 0-10 %. Frame sampling confirms the re-ordering
(frames at 39 s differ; the cards now appear at 15/26/48 % rather than all inside the first
5 s), and the new master passes `verify_master.py` unchanged (679.767 s, +0.000 sync).

It is **not** the fix: the longest-static-window metric is unchanged (worst 26 s, median
12 s) because re-ordering cannot add beats — it only moves existing ones. The real fix is
more beats per shot, which needs the narration re-segmented (~26 shorter segments) so each
shot has 2-3 ideas instead of 1. The pre-experiment verified master is kept at
`~/proj/youtube/.deser-master.verified.mp4` (md5 5ceed477…) for instant revert.

## Shorts lane (template v2) — PASS

Five 1080x1920 vertical Shorts, authored FOR vertical rather than cropped from the
1920-wide master scenes. Each is a purpose-built scene (`restage_shorts.py` emits one
beat-card scene per short): 62 px headlines, 34 px detail line, mint/coral/amber accent
rule, `NN / 0N` index, and the master's own narration cut to the scene span with cue
captions. Audio cut from `narration-real.wav` at the scene spans, peak-normalised to
-3 dB, rendered under `flock ~/proj/youtube/.render.lock`.

Numeric QA (measured on the delivered H.264 files, 3 probes at 15/45/80 % of each span;
edge = bright pixels (luma > 40) in the outer 4 columns):

| short | span (s) | duration (s) | delta | peak | frame | edge L/R |
|---|---|---|---|---|---|---|
| deser-01-cookie | 155.47 | 155.467 | 0.003 | -2.9 dB | 1080,1920 | 0 (0/0, 0/0, 0/0) |
| deser-02-lab | 152.5 | 152.500 | 0.000 | -2.9 dB | 1080,1920 | 0 (0/0, 0/0, 0/0) |
| deser-03-detect | 89.6 | 89.600 | 0.000 | -3.1 dB | 1080,1920 | 0 (0/0, 0/0, 0/0) |
| deser-04-fix | 96.77 | 96.767 | 0.003 | -3.0 dB | 1080,1920 | 0 (0/0, 0/0, 0/0) |
| deser-05-recap | 39.1 | 39.100 | 0.000 | -3.0 dB | 1080,1920 | 0 (0/0, 0/0, 0/0) |

Phone-scale QA (405x720 downsample of frames taken from the finished encodes): every
headline renders at ~23 px, every detail line at ~12 px, every caption in <=3 lines inside
its rail, no flank clipping, no component covered by the caption band. All five pass.

How the lane got here (kept for the next video):

1. **Dashboard crops cannot pass.** At any scale that fits a 1920-wide scene into a
   1080-wide frame, master body copy (18-19 px, 1.7 % of frame height) lands at 3-4 px on
   a phone. Shrinking to clear the edges made the text smaller, not bigger: the two goals
   are in direct conflict at scene level.
2. **Author the beat card instead.** One idea per beat, phone-first type, absolute beat
   marks (`marks[i] = cumulative_share * budget`) so a slow fade cannot push a later beat
   ahead of its narration cue (the first recap build drifted ~5 s by beat 4).
3. **`preview/project-entry.ts` imports `../dist/project.js`.** A preview probe shows
   nothing until `npm run build` runs; three probe rounds silently re-tested a stale bundle.
4. **The shared `CaptionRail.set()` hard-wraps by column count**, turning a long sentence
   into 5 lines. Each short scene overrides it with width-based wrapping
   (`railTxt.textWrap(true)` + plain text) and sizes type by cue length (30 px >84 chars,
   else 34 px), which holds every cue inside 3 lines.

`.BUILD_DONE` is present: master `verify_master.py` PASS and all five Shorts pass the
phone-scale gate.
