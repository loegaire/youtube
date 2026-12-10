# Scene compiler — validation report (oauth)

Input: `/home/thinh/proj/youtube/portswigger-series/scripts/oauth/script.md`
+ `/home/thinh/proj/youtube/oauth/captions.srt` (audio 704.8 s = 11:44.8).
The script header still says 8:48; timing is anchored to the captions/audio.

## Headline numbers

| check | result |
|---|---|
| runtime covered | 704.8 s, contiguous (`sum(D) = 704.80`) |
| beats | **300** |
| scene density (gate regex `ctx) => {`) | **300 / 704.8 = 0.426 scenes/s** |
| hard floor / guide | 0.15 fail, 0.3 warn, 0.3–0.5 guide → **pass, inside guide** |
| scene files | **27** (~26 s each; 7–14 beats, avg 11.1) |
| beat length | 1.753–3.802 s (median ≈2.2 s) |
| WPM (captions, gate formula) | **139** (135–145 target) |
| visible entity coverage | **183/183 sampled cue-entity frames pass** (73 cues × 3 samples) |
| placeholder-grade frames | **0** |
| `npm run build` | **pass** (`dist/project.js`, 470 KB) |
| `npx tsc --noEmit` | **pass** |
| project duration in player | 42 302 frames @ 60 fps = 705.0 s |

## Template distribution (300 beats)

| template | beats |
|---|---|
| ArticleCard | 139 |
| QuoteBanner | 39 |
| BrowserScreen | 32 |
| CodePanel | 23 |
| ChatCard | 20 |
| MailCard | 19 |
| TimelineBand | 13 |
| GraphPanel | 8 |
| StatusTable | 4 |
| TerminalPanel | 3 |

All ten templates are exercised. Transitions: slide 171, swap 56, zoom 47,
emphasize 23, typewriter 3. 273/300 beats carry a `highlight` element from the
previous beat.

## Coverage method

`tools/audit_coverage.mjs` seeks to the exact three sample points per caption
cue that `qa_coverage.py` uses (20/50/80 %), walks the live Motion Canvas node
tree (opacity > 0) and checks each cue entity appears as on-screen text.
Result: `out/visible_coverage_report.json` — 183/183 entity samples, 0
placeholder frames. This validates text presence/visibility, not glyph OCR;
the real gate still needs the rendered mp4 + rapidocr, which this compiler does
not produce.

## Frame spot check

Frames in `out/frames/` (1920×1080 PNG, captured from the built project):

| frame | content confirmed |
|---|---|
| `final-graph.png` | "EXPOSED ACCOUNTS" graph: axes, grid, two labeled series, legend, Mar/Jun/Oct/2024–2027 labels |
| `final-timeline.png` | timeline band with March 2023 / June / October event cards, pin lines, axis |
| `final-quote.png` | pull-quote layout: quote mark, "OAUTH 2.0 — TRANSCRIPT", 3-line quote, attribution, entity tags |
| `final-status.png` | HTTP table: METHOD/PATH/STATUS/NOTE, POST `/auth` `/me` `/authenticate`, 200 chips |
| `final-article.png` | article card: "BOOKING.COM / SALT LABS" masthead, "MARCH 2023", kicker, headline, body prose, tags |
| `final-terminal.png` | terminal window: `analyst@lab:~$ curl -s https://oauth-server/reg`, output lines, cursor |

Vision model checks succeeded for graph, timeline, quote and status (all
described as real UI, not empty boxes). The article/terminal images repeatedly
hit vision-service timeouts; their on-screen text was instead verified by
dumping the live node tree (masthead/date/headline listed above), and the pixel
audit below applies to every frame.

Pixel audit (all six frames): 1 999–3 783 bright text pixels; 803–1 466 unique
colours; largest single-colour area 41–69 % of the frame (a letter box is
>90 % one colour). ASCII luminance maps show panel borders, text rows, axes and
caption rails rather than a solid box.

## Known gaps / notes

- **ArticleCard dominance**: 46 % of beats. The script is continuous narration;
  most 2–3 s beats have no URL/terminal/timeline cue, so the card is the honest
  default. It can be diversified by weighting content buckets, not by fiat.
- **Beat boundaries**: cuts prefer `.,;:?!` when one lands within ~0.6 s of the
  target, otherwise fall on the nearest word gap. Some beats therefore end
  mid-sentence ("...change only email to") to keep the 2–2.5 s rhythm.
- **Short templates**: StatusTable (4) and TerminalPanel (3) are rare because
  the narration rarely names HTTP paths / shell commands inside a single beat.
- **MailCard sender heuristic** sometimes picks a month entity ("June") as the
  sender when no company name is in the beat; cosmetic only.
- **Quiz options** are parsed from the script's VISUAL block (not the dialogue),
  so they appear in ChatCard but are not part of the spoken-word coverage set.
- **Player timing**: Motion Canvas needs ~12 s to resolve all 27 scenes on load;
  callers must wait for `player.duration > 0` and must not call
  `playback.recalculate()` a second time (it double-counts frames).
- **Vision service** was intermittent in this environment; 4/6 frames were
  visually confirmed, the rest by node-text + pixel/ASCII audit.
