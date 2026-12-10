# Scene compiler v2 — build & validation report (oauth)

> **SUPERSEDED.** This report describes the v2 cut that was rejected (DanceBand
> re-hover + text-panel stages). The reviewed plan is now v3: see
> `DESIGN-RATIONALE.md` and `stage-plan-oauth.json` (kinetic metaphor scenes;
> Dance only in blocks 3 and 15; narration ban enforced at the plan level).
> The numbers below are kept only as the rejection record.

Rebuilt per `references/scene-compiler.md` (v2). v1's failure — spoken words
stamped on the stage as text cards — is gone: this compiler stages the script's
**VISUAL** material once per block and drives 2.15 s highlight moves across it.
Narration lives only in the caption rail.

Everything under `/home/thinh/proj/youtube/scene-compiler-v2/` (+ `/tmp` scratch).
`node_modules`, `captions.srt`, `narration-real.wav` are symlinks to the existing
oauth build fixtures; no video project was written.

## Artifacts

| path | what |
|---|---|
| `stage-plan-oauth.json` | hand-authored stage plan, 15 blocks / 37 elements |
| `tools/stage_plan.py` | draft (VISUAL → candidate strings) + strict validator |
| `tools/emit_scenes_v2.py` | plan + captions + audio duration → `src/scenes/*.tsx`, `src/project.ts`, `out/beat-manifest.json` |
| `src/components/{elements,stage,runner}.tsx` | 14 element classes, persistent Stage + focus cue, beat runner |
| `tools/qa_frames.mjs` | seeks 480 sample points in the live preview player, dumps stage text + 73 PNGs |
| `tools/frame_check.py` | material / anti-echo / entity / placeholder / luma / density checks |
| `out/frame-check.json`, `out/stage-audit.jsonl`, `out/frames/*.png` | evidence |

## Headline numbers (final build, 562.865 s = the shipped narration)

| check | result |
|---|---|
| script blocks mapped | **15 / 15** |
| stage elements | **37** (3 BrowserScreen, 9 CodePanel, 9 DanceBand, 4 StatusTable, 2 TerminalPanel, 2 RuleBanner, 2 QuizCard, 4 Checklist, 1 TimelineBand, 1 GraphPanel) |
| beats | **261** (10–26 per scene, median 2.15 s, range 1.72–2.58 s) |
| density | **0.464 beats/s** (gate floor 0.15, guide 0.3–0.5) |
| element-to-element highlight moves | **161 / 261** beats; transitions glide 79, sweep 59, push 112, pulse 11 |
| sum(D) | **562.865 s** = narration duration exactly (scene count 15) |
| player duration | 33 764 frames @ 60 fps = 562.73 s (−0.135 s vs sum(D); per-scene frame rounding) |
| VISUAL material on stage | **282 / 282 plan strings (100 %)** across all 15 blocks |
| narration echo | **0 cues over 60 %**; worst cue 0.32 (gate fails at >0.60) |
| cue entity coverage | **56 / 73 cues fully covered**; 17 cues miss only sentence-initial narration words (see gaps) |
| placeholder frames | 0 (min 1 968 real stage chars per cue sample) |
| near-black frames | 0 (min mean luminance 0.124 on 0–1, max 0.145) |
| `npm run build` / `tsc --noEmit` | PASS |

## Stage plan per block

| # | part | zone | elements (type @ slot) | beats |
|---|---|---|---|---|
| 1 | 1 | FULL | BrowserScreen@lefttop, TerminalPanel@leftbottom, CodePanel@righttop, StatusTable@rightbottom | 14 |
| 2 | 1 | FULL | TimelineBand@left, GraphPanel@right | 20 |
| 3 | 1 | L/R | DanceBand@rail, StatusTable@leftbottom, CodePanel@rightbottom | 13 |
| 4 | 1 | LOWER THIRD | DanceBand@topband, CodePanel@bottomrow, RuleBanner@banner | 10 |
| 5 | 2 | L/R | DanceBand@rail, BrowserScreen@leftbottom, CodePanel@rightbottom | 19 |
| 6 | 2 | L/R | DanceBand@rail, StatusTable@leftbottom, CodePanel@rightbottom | 24 |
| 7 | 2 | QUIZ | QuizCard@full | 11 |
| 8 | 3 | L/R | DanceBand@rail, CodePanel@leftbottom, BrowserScreen@rightbottom | 26 |
| 9 | 3 | L/R | DanceBand@rail, StatusTable@leftbottom, CodePanel@rightbottom | 24 |
| 10 | 3 | LOWER THIRD | CodePanel@leftbottom, TerminalPanel@rightbottom, RuleBanner@topline | 17 |
| 11 | 4 | L/R | Checklist@left, DanceBand@right | 19 |
| 12 | 4 | FULL | Checklist@full | 17 |
| 13 | 5 | L/R | DanceBand@rail, CodePanel@leftbottom, Checklist@rightbottom | 22 |
| 14 | 5 | QUIZ | QuizCard@full | 13 |
| 15 | 6 | FULL | DanceBand@topband, Checklist@bottomrow | 12 |

## Frame validation (how it was done)

`tools/qa_frames.mjs` drives the real preview player (127.0.0.1:9032) and, for
every sample, reads `window.__stageDump()` — the live Stage subtree's text. The
caption rail is a sibling node of the Stage, so this is exactly the stage area
`qa_coverage.py` OCRs (its bottom-30 % crop). 480 samples: 3 per caption cue
(20/50/80 %) + 1 per beat midpoint; 73 cue frames saved as PNG.

(a) **VISUAL material present**: every one of the 282 distinct strings in the
stage plan was found in the stage text of its block (100 %). Spot-checked on the
rendered frames with tesseract.js: `POST /authenticate`, `wiener@normal-user.net`,
`carlos@carlos-montoya.net`, `4f9c8a...`, `March 2023`, `June 2023`,
`Descope "nOAuth" | Microsoft Azure AD`, `Grammarly, Vidio & Bukalapak`,
`client.app.attacker.test`, `exploit-server.net`, `#access_token=ey...`,
`redirect_uri`, `code_challenge = SHA256(code_verifier)`,
`169.254.169.254`, `(iss, sub)`, `Authorization Code + PKCE`, `Referer`.

(b) **No stage echoes the cue**: using the gate's own formula (share of stage
content words that are cue content words, stoplist included), the worst cue is
**0.32** (quiz 2) and the mean is well under it; **0 flags** over 0.60. Stage
text is request/response code, paths, years, company names and provenance
lines, so it overlaps the narration only where the narration names the same
material.

(c) **Density**: 261 `(ctx) => {` shot sites / 562.865 s = **0.464 /s**.

Additional checks: no placeholder-grade sample (min 1 968 real characters per
cue sample), no near-black frame (min mean luminance 0.124, max 0.145 across 73
PNGs), and `__stageMissing` reported **no unresolved focus regions** (all 261 beats
target a region the element actually renders).

## Honest gaps

1. **Entity coverage vs anti-echo conflict.** The gate's extractor treats
   sentence-initial capitalised words as entities. 14 such words in this script
   are pure narration ("Watch", "Leave", "Broken", "Think", "Log", "Modern",
   "Picture", "Let", "Quick", "Remember", "Fourth", "Three", "Four", "Fixing");
   three more ("leave", "log", "four") are counted against the stage because
   they also occur as substrings in the VISUAL text. Staging them would mean
   putting spoken words on the stage — the exact v1 failure. v2 therefore leaves
   them out: **17 of 73 cues would be flagged by `qa_coverage.py` on that class
   of word** (56 pass with zero missing entities; every real entity — years,
   companies, payload keys, paths, code tokens — is covered). This is a
   gate-definition issue to settle before the video can ship, not a staging miss.
2. **OCR fidelity, not layout.** `rapidocr_onnxruntime` is not installed here,
   so frame text was read with tesseract.js. At 1920×1080 it reads 20–26 px
   strings cleanly and mangles 13–17 px table cells (`PKCE code_challenge`
   → "cose chattenge", status chips). The DOM stage dump proves the strings are
   present; whether the real gate's rapidocr reads 14–17 px cells is unverified.
   Larger type would be the fix if it does not.
3. **No master render.** This build produces the project + validated frames, not
   an mp4. `qa_coverage.py` runs on a master; the frame-level checks above are
   its stage/echo/density components measured on the same pixels the master
   would encode (30 fps vs the player's 60 fps aside).
4. **Library types not exercised on this script**: ArticleCard, ChatCard,
   MailCard and QuoteBanner are implemented in `elements.tsx` but the oauth
   VISUAL lines never call for them (the material is requests, code, the OAuth
   Dance and checklists). They are available for other scripts.
5. **StatusTable truncation**: long paths/notes in 4-row compact tables are cut
   with `…` (e.g. `old-promo.company.com CNAME → unclaimed cloud app`). The full
   string stays in the plan; the visible cell keeps the first ~43 chars.
6. Beat boundaries land on word starts at ~2.15 s, so a beat caption can begin
   mid-sentence. Audio is unaffected; the rail reads like continuous subtitles.
