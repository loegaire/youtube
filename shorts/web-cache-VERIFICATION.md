# Web Cache Poisoning — Shorts lane (template v2) verification

Source master: `/home/thinh/proj/youtube/web-cache` (read-only; only its
`node_modules/.vite` cache was touched by serving through the symlink).

Build: 5 vertical shorts, 1080x1920 @30 fps, template v2 (focal-crop wrapper
S=0.85, per-shot pans, short header at y=-820/34px, captions 42px/52 line-height,
36-char wrap, max 3 lines, panel bottom edge +870 = 1830 in top-left coords).
Audio cut from the master's `narration-real.wav` at the D-ledger spans and
peak-normalised to -3 dB.

| short dir | scene | title | span (s) | rendered | max dB | YouTube | phone QA |
|---|---|---|---|---|---|---|---|
| shorts/web-cache-01 | 01-hook | Cache poisoning in one request | 34.900 | 34.900000 | -2.9 | DCwh8ifOs0M | pass |
| shorts/web-cache-02 | 03-keys | The cache key is smaller than you think | 46.567 | 46.567000 | -3.0 | FmfRevYTqAk | pass |
| shorts/web-cache-03 | 06-attack | One header poisons every visitor | 53.433 | 53.433000 | -2.9 | tbU5OQkZLIo | pass |
| shorts/web-cache-04 | 04-quiz1 | Two users, one cached response — what is wrong? | 31.900 | 31.900000 | -3.0 | DDDjDfDuPdE | pass |
| shorts/web-cache-05 | 11-defense | How the fix actually works | 52.567 | 52.567000 | -2.9 | IEWK-grzU64 | pass |

All five verified `videos.list -> status.privacyStatus == public`,
`uploadStatus == processed`; thumbnails set and served (HTTP 200).

## QA performed per short
- ffprobe: duration == span to the millisecond; 1080x1920; 30 fps.
- volumedetect: max_volume -2.9 / -3.0 dB (gate -2..-6 dB).
- Phone-scale: 4 sampled frames per short (early / mid / late / camera move),
  downscaled to 405x720 and vision-checked; captions never exceed 3 lines
  (computed wrap per caption: max 3, 36 chars/line).
- Encoded-mp4 frames also extracted at 4 beats per short and checked for
  edge bleed (no non-background pixel in the outer 4 columns of any frame).
- Vision checks were run from the preview player and from the encoded mp4;
  the vision API timed out intermittently on the densest attack/defense frames,
  so those frames were additionally verified with the objective edge test.

## Known deviations / notes
- Caption bottom edge: the brief's "y~1830" is a top-left-canvas number; in
  Motion Canvas centre-origin coordinates that is +870 (90 px above the bottom).
- Thumbnails use a fully-built frame per short (2.6 s / 13 s / 7 s / 8 s / 7 s)
  instead of frame 1, because frame 1 is the empty fade-in canvas (mean
  luminance 10/255) and would ship a black thumbnail.
- web-cache-01 was first uploaded at 04:2x and then deleted and re-uploaded
  after a camera-zoom crop fix (old id th9MmGk-U4I -> DCwh8ifOs0M).
- Renders ran serially inside `flock /home/thinh/proj/youtube/.render.lock`;
  one preview server per short on ports 9040-9044, all shut down after use.
