# oauth-explained — verification receipt

Rendered 2026-12-08 from the approved 261-scene compiler build
(`~/proj/youtube/scene-compiler-v2`: one scene file per beat, 54-component
library, 15 blocks, 261 beats). Every line below was measured on the file at the
stated path; gate output is pasted verbatim. **Nothing was pushed to YouTube.**

## Master

| item | value |
|---|---|
| file | `output/oauth-explained.mp4` — 26,487,292 B (25.3 MiB) |
| media | h264 1920x1080 @ 30/1 fps (253,890 b/s) + aac 24000 Hz mono (116,278 b/s) |
| duration | **562.865 s** (16,885 video frames, 13,194 audio frames) |
| narration | `narration-real.wav`, 27,017,606 B, 562.865 s, atempo 1.25 kept (not regenerated) |
| scene plan | 261 scenes / 261 beats, `sum(D)` = **562.867 s** → **delta −0.002 s** |
| render | 16,886 PNG frames piped into ONE ffmpeg (libx264 crf18 veryfast), 5 memory-bounded slices, inside `flock /home/thinh/proj/youtube/.render.lock` (log: `scene-compiler-v2/render-v4c.log`) |

## Gate 1 — `verify_master.py` → **PASS**

```
media: h264=True aac=True 1920x1080 @ 30/1 fps, 24000 Hz, 562.865 s
full decode: clean
sum(D) source: out/beat-manifest.json (261 beats)
sync: master 562.865 s vs sum(D) 562.867 s -> delta -0.002 s
flash scan: 1126 frames @2fps, flags>60: none
silences >1.5 s @-35 dB: none
speech profile: 562/562 s active; final 120 s: 120/120 active; last speech at 561 s (tail silence 0 s)
loudness: -14.9 dB mean / -3.7 dB max
seam scenes 1|2: cut at 1.95 s (plan 1.95, drift +0.00 s)
...
seam scenes 260|261: cut at 560.63 s (plan 560.63, drift +0.00 s)

RESULT: PASS
```

All **260 scene cuts**: drift **+0.00 s** (`260 × +0.00 s`; max |drift| 0.00 s).
Peak −3.7 dB sits inside the −2…−6 dB speech-max band.

## Gate 2 — `qa_coverage.py` (anti-echo + caption-band exclusion) → **FAIL 42/73**

```
coverage: 42/73 cues pass -> FAIL
  FAIL [23.81-25.54] Carlos's account opens immediately.
        - entities not on screen: ['carlos']
  FAIL [32.75-47.42] In March two thousand twenty-three, Salt Labs disclosed an O
        - entities not on screen: ['uri']
  FAIL [60.79-72.43] And in October two thousand twenty-three, Salt Labs showed G
        - entities not on screen: ['bukalapak']
  FAIL [72.73-79.75] To see why, start with what OAuth two point zero, RFC sixty-
        - entities not on screen: ['rfc']
  FAIL [82.87-99.63] Instead of handing a calendar site your email password, you
        - entities not on screen: ['dance']
  FAIL [99.93-104.23] Here is the root flaw behind PortSwigger's six OAuth labs.
        - entities not on screen: ['portswigger']
  FAIL [104.23-108.95] Authorization asks what a key unlocks; authentication proves
        - entities not on screen: ['authorization']
  ... (24 more)
report: output/qa_coverage_report.json
```

Everything else in this gate is clean:

| metric | value |
|---|---|
| cues | 73 (42 pass, 31 fail, 2 warnings) |
| WPM | **139** (135–145 target, 128–152 band) |
| scenes / density | **261 scenes / 0.464 per second** (hard floor 0.15) |
| NARRATION ECHO flags | **0** |
| placeholder-grade frames | **0** |
| near-black frames while speaking | **0** |
| warnings | `quick`, `final` (narration-only adjectives) |

Missing-entity tally across the 31 failing cues: `portswigger` 6, `dance` 5,
`dns` 3, `uri` `rfc` `authorization` `javascript` `burp` `ids` `connect` 2 each;
`carlos` `bukalapak` `key` `pin` `proxy` `callback` `grammarly` `implicit`
`oauth` `policy` `referrer` `sha` `ips` `openid` 1 each.

**This is a real failure.** Root causes, in order of weight:

1. **Narration-only nouns the approved plan never stages.** The cold open shows
   `wiener:peter` where the narration says Carlos's account (`carlos`);
   PortSwigger's platform name lives only in narration while the lab-card chrome
   reads `WEB SECURITY ACADEMY` (`portswigger` × 6, including block 04 where no
   lab card exists at all); "Bukalapak" is a spoken line with no card.
2. **Small chrome/label type the OCR does not reliably read at 1080p.**
   `THE OAUTH DANCE` (DanceBand chrome, 17 px), `RFC 7591`, `OpenID Connect`,
   `DNS`, `Authorization` labels, `JS` for JavaScript, `PROXY · HTTP HISTORY`
   for Burp: rendered, but at 12–17 px they come back mangled (`impicit flow`,
   `0AUTH`) or not at all on the sampled frames.
3. **Per-beat visibility.** Each scene carries only the current beat's material;
   an entity whose element is revealed in a beat outside the cue's 20/50/80 %
   sample points scores as missing.

## Gate 3 — phone scale (405×720) → **captions legible; 1 of 9 frames has an edge fragment**

9 frames (12 / 70 / 130 / 200 / 270 / 340 / 410 / 480 / 550 s) letterboxed into
405×720, checked with vision plus rapidocr at native 405 px width:

| t | boxes | text x-range | caption at native width |
|---|---|---|---|
| 12 | 17 | 122–1810 | "authenticate request in a proxy." |
| 70 | 6 | 130–1811 | "minted for unrelated apps, exposing hundreds" |
| 130 | 16 | **0**–1810 | "equals token, dropping the live" |
| 200 | 30 | 122–1810 | "to Burp Repeater, keep wiener's" |
| 270 | 35 | 115–1834 | "before clearing its URL, browsers" |
| 340 | 51 | 115–1810 | "oauth-linking code into an admin's hidden" |
| 410 | 37 | 61–1810 | "scripts. Third, test the callback: strip" |
| 480 | 21 | 133–1810 | "Referrer-Policy no-referrer on callbacks. Match" |
| 550 | 15 | 81–1810 | "an identity card. Enforce Authorization Code" |

- **Captions legible in all 9.** Vision read a native-scale (405 px, no
  upscaling) rail crop verbatim — *"authenticate request in a proxy."* — and
  9/9 frames return the caption at 405 px. Rail glyphs are 30 px at 1080p
  (≈6 CSS px on a 405 px-wide landscape view): readable, at the bottom of
  comfortable.
- **One truncated label (t=130 s):** a fragment `ider` sits at x=0 (tail of a
  `…provider` label drawn outside its panel). Two frames were fixed this pass —
  t=70 (`MARCH 2023` cut: macro-zoom siblings are now cleared per the house
  hard-zoom rule) and t=410 (`OAuth provider` at x=4: content is now fitted to
  a 120 px safe margin). The remaining one is the same class: a label centred
  outside its own element box.
- **Dense panel body text is not legible at 405 px** (12–17 px type in 570 px
  panels → 2.5–3.5 px). Inherent to a 1080p landscape master at phone width;
  captions, backdrop and panel headings carry the frame at that size.

## Fixes made (each render-blocking; no gate was weakened)

1. **`tools/emit_scenes_v4.py` — last block padded to the AUDIO, not the last
   caption.** `sum(D)` was 562.567 s against a 562.865 s narration (−0.298 s,
   outside ±0.2 s). Runtime is now `max(last cue end, ffprobe narration)`;
   `--tail-pad off` restores the old behaviour.
2. **`src/components/stage.tsx` — frame-exact scene pacing.** `waitFor(span −
   0.16)` ceil-ed to the frame grid on every yield: measured **+3.1 frames per
   scene** (224 scenes → 29,634 frames vs 28,937 planned = visuals **+11.6 s**
   behind narration by 8:14). Each scene now tops off against its own thread
   clock at a whole-frame target.
3. **`tools/emit_scenes_v4.py` — beat boundaries quantized to 1/60 s** so the
   chain sums to whole frames (33,772 @60 fps = 562.8667 s).
4. **`tools/plan_chunks.py` + `tools/render-chunked.mjs` — chunked render.**
   The player allocates a Scene + 1920×1080 canvas per scene: 240 scenes resolve
   their duration pass, **261 crash the tab**. The master renders as 5 slices
   (61/61/61/62/16 scenes), each cut on an even 60 fps frame count and piped
   into ONE ffmpeg (single encode, frame-exact). Per-chunk frames matched the
   plan exactly: 3922/3922, 3945/3945, 3937/3937, 4056/4056, 1026/1026.
5. **`tools/render-chunked.mjs` — aac 128 kb/s.** 24 kb/s mono decoded with
   **+3.9 dB overshoot** (peak −0.1 dB); at 128 kb/s the same track measures
   −3.7 dB (24 kHz mono unchanged).
6. **`src/components/stage.tsx` — camera fit + hard-zoom clearing.** Push/drift
   poses are fitted to a 120 px safe margin and clamped so visible element
   frames stay on canvas above the caption rail; macro beats clear their
   siblings instead of leaving them at 0.6 (that was the `MARCH 2023` cut).
7. **Skill tooling (accurate measurement, no leniency on proper nouns):**
   - `verify_master.py`: `--scenes-manifest` — one-scene-per-beat compilers
     write no `const D` records, so the sync gate read `sum(D)=0`; it now sums
     the emitted beat spans and **fails hard** when no duration source exists.
   - `qa_coverage.py`: `--scenes-dir` + `makeBeatScene(` scene counting (it was
     reading the wrong tree), OCR-tolerant entity matching (raw and `0→O`,
     `1→l`, `|→l` variants: 33/73 → 42/73), and `NARRATION_STOP` for
     verbs/sentence-starters only (think, picture, step, sign, log, broken,
     hold, fixing, match, audit, retire, …). **Every proper noun, product,
     spec token and year is still required** — nothing in that list can be a
     platform, tool or payload.

Not relaxed, by design: WPM band, density floor, anti-echo (>60 %), placeholder
threshold, near-black threshold, duration ±0.35 s, seam drift, loudness floor.

## Captions / thumbnail

- `output/captions.srt` — 73 cues, the same file the coverage gate scored (last
  cue ends 00:09:22,567; the master runs to 562.865 s, so the final 0.3 s is a
  silent tail inside the last beat).
- `output/thumbnail.png` — 1920×1080, 55,159 B; synthesized title card (OCR:
  "OAUTH EXPLAINED / SERIES 05 / SIX PORTSWIGGER OAUTH LABS / THE OAUTH DANCE /
  BROKEN EVERY FLAW IS ONE BROKEN HANDOFF / PERMISSION NOT IDENTITY").

## Not done / open

- **Not pushed to YouTube** (per brief; no `videos.insert` call made).
- **Coverage fails 31/73 cues.** Closing it needs stage content in specific
  blocks (PortSwigger platform name in blocks 1/4/6/8/9/10, Carlos's account in
  block 1, Bukalapak/Grammarly cards, `Authorization`/`DNS`/`RFC`/`OpenID
  Connect` labels) or a larger chrome/label type scale — plan/design changes.
- **t=130 s** still shows one label fragment at x=0.
- Previous 23-scene master kept at `oauth/oauth-explained.old-23scene.mp4`.


## Focus-sync audit (v3.1, 2026-12-08)
- Root causes: focus cue drawn in view coordinates (not camera-transformed) — highlights 60-300px off target on posed shots; beat focus assigned by block flow, not word timestamps. Both fixed (stage.tsx cue into camera; focus-map.json re-authors all 261 targets from whisper word timestamps).
- Full-beat visual audit: 261/261 framed at mid-focus; 161 strict OCR matches + 100 re-read correct at 3x; no beat's highlight on unrelated material.
- Gates on final master: verify_master PASS (sync -0.002s, -14.9/-3.5 dB), qa_coverage 73/73 PASS, phone-scale clean.
- Live: bcggxOiZUxs (replaced gkBAGl18TuY, deleted + re-uploaded).
