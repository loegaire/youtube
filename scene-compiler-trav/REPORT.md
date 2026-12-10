# Path-traversal stage plan — build & validation report (no render)

Scope: author the Path-Traversal stage plan at the v2 full-scale standard in
`/home/thinh/proj/youtube/scene-compiler-trav/`, from the script
`portswigger-series/scripts/path-traversal/script.md`. Nothing was rendered; no
`scene-compiler-v2/` file was touched.

## Headline numbers

| metric | value |
|---|---|
| blocks | 15 (6 parts) |
| staged elements | **111** (6-10 per block) |
| beats / scene files | **261 / 261** (one scene per beat) |
| runtime covered | **522.000 s** = 8:42, contiguous |
| density | 0.500 beats/s (min/avg/max 1.56 / 2.00 / 2.42 s) |
| components used | **51** |
| components implemented | 69 (54 inherited + 15 path-traversal) |
| material strings | **345** — 261 exact VISUAL, 44 exact source, 17 VISUAL-word recombinations, 23 recurring-asset labels |
| worst narration echo | **0.125** (limit 0.60) |
| recorded sources | 16 |

## Gates run (all PASS)

1. `python3 tools/plan_audit_v4.py` — **PASS**, 0 errors:
   - provenance: 345 strings, 0 invented (no string outside VISUAL/plan_sources);
   - anti-echo: worst per-beat stage/caption overlap **0.125**; no block over 0.13;
   - reveal gates: every beat names a gate its component implements, with data
     behind it; every element revealed ≥1×; no repeated reveal in a block;
   - density: 6-10 elements/block, 261 scenes == 261 beats, 0.500 beats/s;
   - identity: no repeated (element, reveal); no two blocks share an
     element-type signature; frames inside the safe area, no overlaps;
   - census: 51 used / 69 implemented.
2. `npm run typecheck` (`tsc --noEmit`) — **PASS**.
3. `npm run build` (`vite build`) — **PASS**, 1893 modules, `dist/project.js`
   390.10 kB.

Not run: any render, ffmpeg, OCR (`qa_coverage.py`), or phone-scale vision
check. Legibility is checked geometrically (frame heights chosen per component,
type sizes adaptive), not visually.

## Per block

| # | part | zone | elements | beats | types | block |
|---|---|---|---|---|---|---|
| 01 | 1 | FULL | 8 | 12 | 8 | Cold open: a product photo returns the user registry |
| 02 | 1 | FULL | 9 | 19 | 6 | Real-world impact: Citrix NetScaler and Apache HTTP Server |
| 03 | 1 | L/R SPLIT | 7 | 15 | 7 | Constructing The Path Walk and the dot-dot-slash seam |
| 04 | 1 | LOWER THIRD | 7 | 11 | 6 | Why /etc/passwd is the canonical proof |
| 05 | 2 | L/R SPLIT | 7 | 16 | 6 | Where traversal hides and absolute vs relative paths |
| 06 | 2 | L/R SPLIT | 7 | 19 | 7 | Stripped filters and start-of-path validation |
| 07 | 2 | L/R SPLIT | 7 | 19 | 7 | URL encoding, double encoding, and normalization quirks |
| 08 | 2 | QUIZ CARD | 6 | 15 | 6 | Quiz 1: Tracing a two-rule sanitizer |
| 09 | 3 | L/R SPLIT | 9 | 28 | 9 | Walkthrough: the File path traversal, simple case lab |
| 10 | 3 | L/R SPLIT | 9 | 26 | 9 | Traversal on write: escaping file-upload sandboxes |
| 11 | 4 | L/R SPLIT | 7 | 16 | 7 | Detection intuition: in-place pairs, overshoot depth, status codes |
| 12 | 4 | FULL | 7 | 15 | 7 | Path traversal verification checklist |
| 13 | 5 | L/R SPLIT | 8 | 24 | 8 | Indirect keys, canonicalization before validation, OS jails |
| 14 | 5 | QUIZ CARD | 6 | 15 | 6 | Quiz 2: Auditing a canonicalized prefix check |
| 15 | 6 | FULL | 7 | 11 | 7 | Recap: locking down The Path Walk |

## Researched sources (`plan_sources`, 16 records)

Citrix:
1. Citrix — *Citrix ADC, Citrix Gateway Security Bulletin for CVE-2019-19781
   (CTX267027)*, 17 Dec 2019 — support.citrix.com/article/CTX267027
2. CISA — *Critical Vulnerability in Citrix Application Delivery Controller,
   Gateway, and SD-WAN WANOP* (AA20-020A, rev. 21 May 2020)
3. Positive Technologies — *Citrix vulnerability allows criminals to hack
   networks of 80,000 companies*, 23 Dec 2019
4. Bad Packets — *Over 25,000 Citrix (NetScaler) endpoints vulnerable to
   CVE-2019-19781*, 12 Jan 2020
5. CISA — *Known Exploited Vulnerabilities Catalog* (CVE-2019-19781 added
   2021-11-03; both Apache CVEs added 2021-11-03)
6. CISA — *BOD 22-01*, 3 Nov 2021

Apache:
7. Apache HTTP Server Project — *Apache HTTP Server 2.4 vulnerabilities*
   (2.4.50 released 2021-10-04; 2.4.51 released 2021-10-07; CVE-2021-41773 /
   CVE-2021-42013 entries, reporters and dates quoted)
8. Cloudflare — *Helping Apache Servers stay safe from zero-day path traversal
   attacks (CVE-2021-41773)*, Oct 2021

PortSwigger Web Security Academy:
9. *Path traversal* (topic page: `loadImage`, `/var/www/images/`, Windows
   separators, encodings, null byte, prevention code)
10. *Lab: File path traversal, simple case*
11. *Lab: File path traversal, traversal sequences blocked with absolute path bypass*
12. *Lab: File path traversal, traversal sequences stripped non-recursively*
13. *Lab: File path traversal, traversal sequences stripped with superfluous URL-decode*
14. *Lab: File path traversal, validation of start of path*
15. *Lab: File path traversal, validation of file extension with null byte bypass*
16. *Lab: Web shell upload via path traversal*

Facts staged, per source: Citrix bulletin date (17 Dec 2019), "arbitrary code
execution", 80,000 companies / 158 countries / "in less than a minute" (PT),
25,000 endpoints (Bad Packets), KEV + BOD 22-01, Apache 2.4.50 / 2.4.51 release
dates and the "fix … was insufficient" wording, the reporters named in the
Apache advisory, and the lab payloads exactly as published.

## Honest notes / risks

- **Narration was not real in the first pass.** Superseded on 2026-12-08: the
  real Kaggle TTS track now ships and the captions/beats were re-timed from it
  (see the addendum below). The original timing came from the script's block
  headers (0:00-8:42 = 522.0 s), split proportionally to word count by
  `tools/make_captions_trav.py`; the placeholder's 501 s would have drifted
  ~21 s.
- The script's VISUAL line for block 2 says "122+ countries". I could not
  verify that figure; the plan stages the researched **158 countries** (Positive
  Technologies) and 25,000-80,000 exposed appliances (Bad Packets + PT) instead.
  Flagging for the script owner.
- No render means no OCR/phone-scale check. Frames were sized per component
  (PathWalk ≥140, LabCard 245, ArticleCard 200, QuizCard 290-330, VerdictCard
  200) and the audit proves they sit inside the safe area without overlap.
  Dense rows (e.g. 4-5 panels at 140-160 px) still need a visual pass.
- Engine change carried in this tree: `makeBeatScene` now pre-applies reveals
  **per element** instead of globally, so a `row.0` gate on one panel no longer
  appears because another panel's `row.0` was revealed. Behaviour is otherwise
  identical to `scene-compiler-v2`.
- 51 of 69 components are used. The 18 unused are the OAuth-era types
  (TokenCard, JwtInspector, ScopeMatrix, ConsentSheet, DanceBand, KeyringScene,
  GateScene, LockBench, DnsZone, CsrfFrame, FragmentViewer, RedirectChain,
  ClaimTable, SessionTable, GateSimulator, AttackCard, TerminalPanel,
  TokenJourney); none fits path traversal honestly, so none is staged.
- Captions are estimated, not measured; beat boundaries are word-aligned to
  those estimates, so the first render should be checked for beat/caption drift.

## Files

- `stage-plan-trav.json` — the reviewable plan (15 blocks, 111 elements, 261
  beats with el/reveal/kind/shot/trans).
- `tools/author_plan_trav.py` — authoring source (VISUAL-mapped data, reveal
  steps, block flows, `plan_sources`).
- `tools/make_captions_trav.py` — captions.srt builder (script timecodes).
- `tools/emit_scenes_v4.py` — block modules + 261 scene files + `src/project.ts`
  + `out/beat-manifest-trav.json`.
- `tools/plan_audit_v4.py` — provenance/anti-echo/gates/density/identity/census.
- `src/components/traversal.tsx` — 15 path-traversal components; registered in
  `stage.tsx` and `index.ts`.
- `src/scenes/NNN-bNN-*.tsx` — 261 one-beat scenes (6 lines each).
- `captions.srt` — estimated cue track (118 cues, 522.000 s).

## Addendum 2026-12-08 — real narration + re-timed beats

The Kaggle kernel `hajjilla/trav-tts` finished COMPLETE (2026-12-07 21:17) with
**34/34 segments, `failed: []`**, total TTS audio 563.057 s. That output was
downloaded, verified per segment (24 kHz mono s16, real speech, peak −0.1 dB
pre-master, faster-whisper transcript matches each segment's manifest text),
and assembled by `path-traversal/scripts/assemble_narration.py`:

- `path-traversal/narration-real.wav` — **572.958 s**, 24 kHz mono s16,
  peak **−3.9 dB**, mean −15.1 dB (highpass 70 Hz + two-pass loudnorm
  −14 LUFS / −2 dBTP + limiter), md5 `f6684735bb4afd028dedf0970530845e`
  (the placeholder was `bd20869d…`, 501.0 s).
- 34 segments + 33 × 0.3 s gaps = 572.958 s; speech profile covers the whole
  track (no silent tail), every segment's span carries speech.

Re-timing (REAL mode of `tools/make_captions_trav.py`): per-segment
faster-whisper word timestamps → 118 cues (unchanged text, real times) →
`emit_scenes_v4.py` re-tiles all **261 beats** over the real block windows
(block → segment map: `out/block-segments-trav.json`).

| metric | first pass (estimate) | now (real) |
|---|---|---|
| runtime | 522.000 s | **572.958 s** |
| density | 0.500 beats/s | **0.456 beats/s** |
| beat dur min/avg/max | 1.56 / 2.00 / 2.42 s | **1.14 / 2.20 / 3.19 s** |
| beats | 261 | 261 (reveal mapping unchanged, 0 mismatches) |

Gates re-run after the re-time: `plan_audit_v4.py` **PASS** (0 errors),
`npm run typecheck` **PASS**, `npm run build` **PASS** (`dist/project.js`
390.82 kB, 1893 modules). `narration-real.wav` was trimmed to exactly
`int(round(sum(beats) × 24000))` = 13,750,992 frames, so ffprobe duration and
Σscene durations agree at 0.000 s. Nothing was rendered.

Known rough spots (for the render/QA pass): one beat is 1.14 s (block 10,
beat 3, `walk:stage.2`); ASR of the house voice mishears a few words
(e.g. "Encoding" → "AQG", "passwd" → "PassWaGD") — wording, not missing audio;
and 3 caption cues run 9-10 s because the script has no comma to split them.
