# Prototype Pollution — Shorts lane (TEMPLATE v2) verification

Built 2026-12-06 for the finished master `output/prototype-pollution-explained.mp4`
(663.467 s). Five 1080x1920 Shorts live in `shorts/<slug>/`, each a vertical
re-stage of ONE master shot: same D span, same narration cut, master scene copy
with v2 typography (>=30 px body), short header, 42 px captions.

The master files outside `shorts/` were not modified. Renders ran under
`flock /home/thinh/proj/youtube/.render.lock`; each short used one preview server
(9071-9075) which was shut down after its render.

## Result table

| short dir | title | span (s) | duration (s) | delta (s) | max dB | YouTube ID | QA |
|---|---|---|---|---|---|---|---|
| pp-01-admin | The form field that unlocked admin | 32.500 | 32.500 | 0.000 | -2.6 | 5wAH8EFoWYY | pass |
| pp-02-recipe | JavaScript's inherited recipe book | 35.533 | 35.533 | 0.0003 | -3.0 | _ety4znIBFE | pass |
| pp-03-jsonparse | JSON.parse will not save you | 31.900 | 31.900 | 0.000 | -3.0 | tjjpkD9Awl0 | pass |
| pp-04-lab | The lab: one missing descriptor | 79.367 | 79.367 | 0.0003 | -2.9 | 6CskOY8_i5g | pass |
| pp-05-fix | Killing the prototype chain | 55.300 | 55.300 | 0.000 | -2.9 | nrMtjhn9BIo | pass |

All five are public (`videos?part=status` -> privacyStatus public, uploadStatus
uploaded, embeddable), thumbnails set from a fully-built frame of each render.

## Checks (per short, `qa.json` in each dir)

- ffprobe duration vs span: delta <= 0.0003 s (gate 0.001 s).
- 1080x1920, 30/1, h264 + aac.
- max_volume -2.6 .. -3.0 dB (gate -2..-6).
- Edge bleed: 0 non-background pixels in the outer 4 columns at 4 beats each.
- Caption band: 1-3 text lines at every sampled beat (pixel band count); caption
  cues are split by the v2 <=3-line splitter (word-prefix chunking against the
  36-char rail wrap), so no cue can overflow the 240 px panel.
- Beats sampled at 12/38/66/92 % of each render, phone-scaled to 405x720
  (`qa-mp4/phone-b*.png`).

## Phone-scale legibility evidence (honest status)

The vision endpoint (`vision_analyze`) was degraded during the final gate:
most calls returned "Error analyzing image: Request timed out" (repeated over
~2 h, both PNG and JPEG, full and cropped). Successful phone-scale vision passes
recorded:

- pp-01-admin: b12 (6 s frame, earlier build) and b38 (final build) — legible,
  no overlap.
- pp-02-recipe: 5 s / 25 s / 34 s frames (layout-identical pre-splitter build) —
  legible, no overlap.
- pp-03-jsonparse: b12, b66, b92 (final build) — legible, verdict "CORRECT"
  visible, no overlap.
- pp-04-lab: b12 (final build) — legible.
- pp-05-fix: b92 (final build) — legible, no overlap (the only "cut" the model
  flagged is a mid-sentence cue boundary, not a visual clip).

For every beat, OCR (tesseract.js, eng, 405x720) read the on-screen text at
confidence 61-86, including the smallest 30 px body lines, and crops of the
step chips / verdict / stamp were OCR-verified separately. The remaining
untagged beats did not get a vision pass because the endpoint timed out; they
passed OCR + geometry + caption-line checks.

## Audio

`narration-cut.wav` in each dir = `ffmpeg -ss <span start> -t <span len>` from the
master's `narration-real.wav` (24 kHz mono), peak-normalized to -3 dB.

## Note on the earlier "pp-01..05 passed QA" claim

The master's root VERIFICATION.md claimed the lane was done; `master/shorts/`
was empty. Older card-style re-stages exist under
`~/proj/youtube/shorts/pp-01-json .. pp-05-recap` (2026-12-06 02:10); they were
not used or modified for this lane, which lives entirely in `master/shorts/`.
