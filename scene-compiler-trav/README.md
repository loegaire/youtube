# Path-traversal scene compiler (v4 SCALE) — one scene file per beat

Stage plan + scene build for **Path Traversal Explained** (Citrix CVE-2019-19781,
Apache CVE-2021-41773 / CVE-2021-42013, the PortSwigger Web Security Academy
track). Built to `references/scene-compiler.md`: SCALE MANDATE and REAL-WORLD
MATERIAL MANDATE.

Nothing here renders. This tree produces the plan, the scene files and a
typechecked build; the render/QA fleet consumes it.

## Numbers

| metric | value |
|---|---|
| blocks | **15** (6 parts) |
| staged elements | **111** (6-10 per block) |
| beats == scene files | **261** (one per beat) |
| runtime covered | **572.958 s** (9:32.96, real TTS track) |
| beat density | 0.456/s (min/avg/max 1.14 / 2.20 / 3.19 s) |
| component types used | **51** of **69** implemented (15 added for this attack class) |
| material strings | **345**, all provenance-traced (0 invented) |
| worst narration echo | **0.125** (limit 0.60) |
| recorded sources | **16** |

## How it works

```
tools/author_plan_trav.py   plan data: per block 6-10 elements + ordered
                            reveal steps per element (VISUAL-mapped strings)
        │
        ▼  stage-plan-trav.json       (15 blocks, 111 elements, 261 beats)
tools/emit_scenes_v4.py     aligns blocks to captions.srt, splits each block
                            into exactly len(beats) word-boundary slices
        │
        ├─ src/stage/blocks/blockNN.ts          elements + timed beats
        ├─ src/scenes/NNN-bNN-el-reveal.tsx     261 one-beat scenes
        └─ src/project.ts                       261 scene imports
tools/plan_audit_v4.py      provenance / anti-echo / gates / density / identity
```

A beat scene restages its block's material with every earlier reveal already
applied, frames it with its own camera shot (`wide`, `push-l`, `push-r`,
`macro`, `top`, `bottom`, `drift`), and runs exactly one new reveal:
`reveal | wipe | stamp | peel | snap | sweep | slide | type | count`.

`pre` is applied **per element** (only the beats that named that element are
pre-applied), so gate names shared across panels (`row.N`, `line.N`) cannot leak
material onto a panel before its own beat.

## Component library

`src/components/` — 69 specialised classes, each exposing named reveal gates.

* **HTTP mechanics:** BrowserPage, BrowserExchange, RequestEditor, ResponsePanel,
  HttpHistory, ProxyTimeline, HeaderInspector, UrlInspector, StatusTable,
  ProbeTable, CookieJar.
* **Filesystem / traversal (`traversal.tsx`, 15 new):** PathWalk (the recurring
  four-stage band), DirTree, JoinBox, DecodeStack, Normalizer, PrefixCheck,
  UploadForm, SandboxMap, DepthProbe, MarkerCard, EncodeTable, AllowlistCard,
  JailCard, PasswdFile, FilterGate.
* **Disclosure facsimiles:** ArticleCard, LabCard, ResearchQuote, TimelineBand,
  SourceRail, VendorNotice.
* **Attack shapes:** AttackCard, KillChain, DiffPanel, PayloadEditor,
  EvidenceTable, ImpactMeter, AnnotationLayer, CounterBoard, StampCard,
  PeelCard, VerdictCard.
* **Editorial:** Checklist, QuizCard, RuleBanner, CodePanel, TerminalPanel,
  StepLadder.
* **Diagram:** FlowLanes, RouteScene, SignoffBoard, ActorGraph.

The 18 unused types are the OAuth/identity-specific ones (TokenCard,
JwtInspector, DanceBand, …). They stay in the shared library; nothing in this
plan stages them.

## Regenerate

```bash
python3 tools/make_captions_trav.py        # captions.srt (timing estimate)
python3 tools/author_plan_trav.py          # stage-plan-trav.json
python3 tools/emit_scenes_v4.py stage-plan-trav.json \
  --script ../portswigger-series/scripts/path-traversal/script.md \
  --captions captions.srt --manifest out/beat-manifest-trav.json
python3 tools/plan_audit_v4.py             # PASS/FAIL gate suite
npm run typecheck && npm run build
```

## Provenance rule

A stage string must be (1) a literal phrase of the block's VISUAL line, (2) a
phrase of a recorded `plan_sources` record, (3) a recombination of words from
the block's VISUAL line, or (4) a label of the recurring Path Walk defined in
another block's VISUAL line. Anything else — invented prose, invented payloads,
invented dates — fails the audit. `plan_audit_v4.py` prints the tier counts.

## Layout / audit guarantees

- element frames never overlap and never leave the stage/caption safe area;
- every staged element is revealed at least once;
- no reveal repeats inside a block;
- every reveal id is a gate the component actually implements, with enough data
  rows behind it (`row.3` needs four rows);
- no two blocks share an element-type signature.

## Timing / narration

`captions.srt` is now timed from the REAL narration. The TTS track is assembled
from the 34 KittenTTS segments in `path-traversal/kaggle-tts/batch-out/audio/`
(24 kHz mono, 0.3 s gaps) into `path-traversal/narration-real.wav`
(572.958 s, peak -3.9 dB). `tools/make_captions_trav.py` aligns every block's
script words to faster-whisper word timestamps of those segments (block →
segment map in `out/block-segments-trav.json`) and writes the 118 cues; the
emitter then splits each block into exactly `len(beats)` word-boundary slices.
Regenerate after a TTS re-run:

```bash
python3 ../path-traversal/scripts/assemble_narration.py
python3 tools/make_captions_trav.py
python3 tools/emit_scenes_v4.py stage-plan-trav.json \
  --script ../portswigger-series/scripts/path-traversal/script.md \
  --captions captions.srt --manifest out/beat-manifest-trav.json
python3 ../path-traversal/scripts/trim_to_plan.py
```

Without `narration-timing.json` / `transcript.json`, `make_captions_trav.py`
falls back to the script's block-header timecodes (the old 522 s estimate).

## Preview

```bash
npm run dev            # motion-canvas editor on src/project.ts (261 scenes)
```
