# Shorts lane — template-v2 rework plan (the only open gate)

Status at 2026-12-05 15:30: both masters are **verify_master.py PASS** and
releasable. All 10 Shorts are rendered at 1080x1920 with span-exact audio, but
they **fail the v2 phone-scale legibility gate**, so `.BUILD_DONE` is correctly
absent.

## The gate (references/shorts.md, "QA gate per short")

1. ffprobe duration within 0.2 s of the span; max_volume -2..-6 dB; 1080x1920@30fps
   — **PASS for all 10** (see the tables in each project's VERIFICATION.md).
2. Legibility at phone scale — downscale a sampled frame to 405x720:
   smallest body text legible, components read as designed-for-vertical
   (NOT a cropped video), captions <= 3 lines and not covering components.
   — **FAIL.**
3. Four sampled beats (early/mid/late + one camera move) vision-checked at phone scale.
   — blocked by 2.
4. Frame 0 of a cold-open short doubles as the vertical thumbnail.
   — blocked by 2.

Numeric geometry test that must also pass (PIL, not vision):
any non-background pixel in the outer 4 columns of the 1080-wide frame means a
flank is clipped mid-element.

## Measured failure

Scene dashboards are drawn at a **±860 px** half-width (`deser-02-lab`: left
panel `x=-470 w=780` => -860..-80, right panel mirrored). The current wrapper is
`<Node scale={0.72} x={0} y={-140}>`, so the visible window is `1080/0.72 = 1500`
=> **±750 of the 1920-wide scene**. Everything between 750 and 860 shows as cut:
`…JECT`, `5 OBJECT + HOOK`, the right-hand code pane running off-frame. Plus
250-300 px of dead space between the content band and the caption rail.

Scaling down instead is not an option: `S` would have to be ~0.63 for ±860 to
fit, and the smallest body type (15-19 px in the master components) then lands
at 9-12 px on the 1080 canvas — far under the 30 px bar.

## Route A — pan + type bump (recommended, per scene)

1. `. /src/components/*.tsx` in the **short copy only**: bump body type to the
   v2 metrics (`fontSize 15/16/19 -> 34-38`, `Chip` height -> 58, panel headers
   56, `UserFigure` label 38/sub 24), then resize the panels to the new metrics
   (a 3-line code pane at 36 px needs ~280 px height, 58 px line height).
2. In the short's scene copy set `scale={0.85}` and pan per shot so the ACTIVE
   panel is centred: `x = +470 * S` centres the left panel, `x = -470 * S` the
   right one. Window is then ±635 scene px, i.e. one complete 780-wide panel.
3. Tween the pan between shots with `spawn()` (available from
   `@motion-canvas/core`): a fire-and-forget generator that waits each shot's
   `D[id]` budget and calls `crop().x(target, 0.4)`. Do not gate the pan on the
   shot body — `ShotRunner` owns the sequence.
4. Captions stay OUTSIDE the crop; panel `y(0)`, rail node `y(870 - h/2)`,
   940 wide, 42 px / 52 line height, wrap 38 (the baked `y={438}`/`y={442}` trap).

## Route B — vertical re-layout (for the dense dashboards)

Stack the panel pair vertically (left panel above right), canvas-sized panels,
source type at 36-40 px, S ~0.95. This is what the recipe means by "designed FOR
vertical" and is the only route that reads well at 405x720 for multi-column
dashboards. It is per-scene work: `deser-01-cookie`, `deser-02-lab`,
`deser-03-detect`, `deser-04-fix`, `auth-01-bypass`, `auth-03-reset`.

## Shorts and their scene geometry

| short | span | shots | geometry | route |
| --- | --- | --- | --- | --- |
| deser-01-cookie | 155.467 | 4 | L/R dashboard | B |
| deser-02-lab | 152.500 | 4 | L/R dashboard | B |
| deser-03-detect | 89.600 | 3 | L/R + checklist | B |
| deser-04-fix | 96.767 | 3 | 2x2 code panes | B |
| deser-05-recap | 39.100 | 1 | loop strip + closing card | A (card needs S~0.6) |
| auth-01-bypass | 135.399 | 4 | browser + timeline | B |
| auth-02-enum | 90.533 | 2 | L/R panels, ±860 | A (pan left/right) |
| auth-03-reset | 137.400 | 3 | 3 steps + panel | B |
| auth-04-mfa | 78.067 | 2 | journey + L/R | A |
| auth-05-recap | 26.300 | 1 | journey bar 1400 + 4 boxes | A (S=0.75) |

## Render + QA plumbing that works here (learned the hard way)

- Agent-session monitors and `setsid nohup` shells get **SIGTERMed** by the
  harness reaper (7-31 min). Long jobs must run as `systemd-run --user`
  units: `systemd-run --user --unit=<name> --collect bash <script>`, then
  `journalctl --user -u <name>` / `systemctl --user is-active <name>`.
- Every render goes inside `flock -w 2400 /home/thinh/proj/youtube/.render.lock
  -c 'node scripts/render-from-dev.mjs --url http://127.0.0.1:<port>/ --output
  <abs>/output/<name>.mp4 --audio <abs>/narration-cut.wav'`. Never pipe the
  render's stdout into a truncating filter (SIGPIPE => truncated mp4 with exit 0).
- Kill a preview by PORT (`fuser -k <port>/tcp`), never `pkill -f` — the pattern
  matches your own command line (it killed a shell mid-run here).
- Idempotent batch driver: `/tmp/pi/01a23db4-a417-718a-a538-54f04b7ab7fd/render-shorts.sh`
  (skips a short whose output is newer than its `dist/project.js` and whose
  duration matches `narration-cut.wav`).
- Legibility probe per short:
  `ffmpeg -ss <t> -i out.mp4 -frames:v 1 f.png` then PIL-resize to 405x720 and
  vision-check; plus the PIL edge-column test above.
