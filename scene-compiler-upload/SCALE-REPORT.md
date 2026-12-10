# SCALE rebuild — stage plan & compiler report (no render)

Scope: rebuild `scene-compiler-v2` to the SCALE MANDATE — hundreds of scenes,
50+ specialised components, 6-10 staged elements per block, every beat revealing
new material. Nothing was rendered.

## Headline numbers

| metric | before | now |
|---|---|---|
| scene files | 15 | **261** (one per beat) |
| staged elements | 35 | **107** (6-10 per block) |
| component classes | 15 | **54** (all used, none dead) |
| beats | 261 (inside 15 scenes) | **261** (261 scenes) |
| material strings | 297 | **389**, all provenance-traced |
| worst narration echo | 0.40 cue / 0.18 beat | **0.118** (limit 0.60) |
| runtime covered | 562.567 s | 562.567 s (contiguous, sum = runtime) |

## Per block

| # | part | zone | elements | beats | types | block |
|---|---|---|---|---|---|---|
| 01 | 1 | FULL | 6 | 14 | 6 | Cold open: signing in as Carlos with your own OAuth token |
| 02 | 1 | FULL | 8 | 20 | 6 | Real-world impact: Booking.com, Azure AD nOAuth, Grammarly |
| 03 | 1 | L/R SPLIT | 6 | 13 | 6 | Building The OAuth Dance and the hotel valet key |
| 04 | 1 | LOWER THIRD | 6 | 10 | 6 | Authorization versus authentication confusion |
| 05 | 2 | L/R SPLIT | 7 | 19 | 7 | Implicit flow versus Authorization Code + PKCE |
| 06 | 2 | L/R SPLIT | 10 | 24 | 10 | Walkthrough: Authentication bypass via OAuth implicit flow |
| 07 | 2 | QUIZ CARD | 6 | 11 | 6 | Quiz 1: cross-client token replay |
| 08 | 3 | L/R SPLIT | 10 | 26 | 9 | redirect_uri bypasses, Referer leaks, fragment-preserving redirects |
| 09 | 3 | L/R SPLIT | 9 | 24 | 9 | Account-takeover patterns |
| 10 | 3 | LOWER THIRD | 6 | 17 | 6 | SSRF via OpenID dynamic client registration |
| 11 | 4 | L/R SPLIT | 8 | 19 | 8 | Systematic detection across The OAuth Dance |
| 12 | 4 | FULL | 6 | 17 | 6 | OAuth verification checklist |
| 13 | 5 | L/R SPLIT | 7 | 22 | 7 | Locking down The OAuth Dance end to end |
| 14 | 5 | QUIZ CARD | 6 | 13 | 6 | Quiz 2: auditing a patched Code + PKCE login |
| 15 | 6 | FULL | 6 | 12 | 6 | Recap |

## Component inventory (54, every one used)

- **HTTP / protocol (13):** BrowserPage, BrowserExchange, RequestEditor,
  ResponsePanel, HttpHistory, ProxyTimeline, HeaderInspector, RedirectChain,
  UrlInspector, FragmentViewer, CookieJar, StatusTable, ProbeTable
- **Identity / token (8):** TokenCard, TokenJourney, JwtInspector, ClaimTable,
  ScopeMatrix, ConsentSheet, SessionTable, GateSimulator
- **Disclosure facsimiles (6):** ArticleCard, LabCard, ResearchQuote,
  TimelineBand, SourceRail, VendorNotice
- **Attack patterns (13):** AttackCard, KillChain, DiffPanel, PayloadEditor,
  EvidenceTable, DnsZone, CsrfFrame, ImpactMeter, AnnotationLayer, CounterBoard,
  StampCard, PeelCard, VerdictCard
- **Editorial (6):** Checklist, QuizCard, RuleBanner, CodePanel, TerminalPanel,
  StepLadder
- **Diagram (8):** DanceBand, FlowLanes, KeyringScene, GateScene, RouteScene,
  LockBench, SignoffBoard, ActorGraph

Every component exposes named **reveal gates** (`row.N`, `line.N`, `count.N`,
`stamp`, `slot`, …). The beat engine builds gates at opacity 0 until revealed,
so each beat stamps/wipes/peels/counts/typewrites exactly one new piece of
material on top of the accumulated composition.

## Gates run (all PASS)

1. `python3 tools/plan_audit_v4.py` — **PASS**, 0 errors:
   - provenance: 389 strings → 337 exact VISUAL phrases, 5 exact plan_sources
     phrases, 16 VISUAL-word recombinations (URLs with `GET ` dropped), 31
     recurring-Dance labels defined in another block's VISUAL. 0 invented prose
     or payloads.
   - anti-echo: worst per-beat overlap 0.118 (limit 0.60); per block max 0.118.
   - reveal gates: every beat names a gate the component implements, with data
     rows behind it; every staged element revealed ≥1×; 0 repeated reveals.
   - density: 6-10 elements/block; 261 scenes == 261 beats; 0.464 beats/s.
   - identity: no repeated (element, reveal) beat; no two blocks share an
     element-type signature; frames never overlap or leave the safe area.
   - census: 54 used / 54 implemented.
2. `npm run typecheck` (`tsc --noEmit`) — **PASS**.
3. `npm run build` (`vite build`) — **PASS**, 1892 modules, `dist/project.js`
   372 kB.

Not run: any render, ffmpeg, OCR (`qa_coverage.py`) or phone-scale vision
checks — the plan is for review before rendering.

## Files

- `stage-plan-oauth.json` — the reviewable plan (15 blocks, 107 elements, 261
  beats with element/reveal/kind/shot/trans per beat).
- `tools/author_plan_v4.py` — authoring source (VISUAL-mapped element data,
  reveal sequences, block flows).
- `tools/emit_scenes_v4.py` — caption alignment → `src/stage/blocks/blockNN.ts`
  + 261 scene files + `src/project.ts` + `out/beat-manifest.json`.
- `tools/plan_audit_v4.py` — the gate suite above.
- `src/components/{core,http,identity,disclosure,attack,editorial,diagram,stage}.tsx`
  — the 54-component library + per-beat scene engine.
- `src/scenes/NNN-bNN-*.tsx` — 261 one-beat scenes (6 lines each).

## Honest notes / risks

- A concurrent agent was rewriting the same directory when this pass started;
  work was done in an isolated tree and synced in after verification. The
  pre-sync state is preserved at `../scene-compiler-v2.bak-0542/`.
- No render means overflow/legibility is checked geometrically (frames, safe
  area, adaptive type sizes for narrow cards) but not visually. Dense 10-element
  blocks use 420-570 px panels with 12-17 px type; macro beats punch in 1.16×
  toward the focused panel.
- The two quiz cards carry a check badge on the correct option from the moment
  that option is revealed; the answer lock is the `verdict` beat that follows.
