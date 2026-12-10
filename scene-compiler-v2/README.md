# Scene compiler v4 — SCALE: one scene file per beat

Rebuilt to the SCALE MANDATE in `references/scene-compiler.md`. The previous
build had 15 scene files (one per script block) and 35 staged elements; this one
emits **261 scene files — one per beat — over 107 staged elements drawn from a
54-component library**, and every beat reveals new material instead of moving a
highlight over what the last beat already showed.

## How it works

```
tools/author_plan_v4.py     plan data: per block 6-10 elements + an ordered
                           reveal sequence per element (VISUAL-mapped strings)
        │
        ▼  stage-plan-oauth.json        (15 blocks, 107 elements, 261 beats)
tools/emit_scenes_v4.py     aligns blocks to captions.srt, splits each block
                           into exactly len(beats) word-boundary slices, writes
        │
        ├─ src/stage/blocks/blockNN.ts   elements + timed beats (shared module)
        ├─ src/scenes/NNN-bNN-el-reveal.tsx   261 one-beat scenes
        └─ src/project.ts                261 scene imports
tools/plan_audit_v4.py      provenance / anti-echo / gates / density / identity
```

A beat scene restages its block's material with **every earlier reveal already
applied** (`pre`), frames it with its own camera shot (`wide`, `push-l`,
`push-r`, `macro`, `top`, `bottom`, `drift`), and runs exactly one new reveal:
`reveal | wipe | stamp | peel | snap | sweep | slide | type | count`.

Each component registers named **reveal gates** (`row.0`, `line.3`, `count.1`,
`stamp`, …). A gate's node is built at opacity 0 until its beat reveals it, so
the stage accumulates information across the shot chain. Scene duration equals
the beat span, so the 261 scenes tile the 562.6 s narration exactly once.

## Numbers (verified)

| metric | value |
|---|---|
| scene files | **261** (261 beats, 1:1) |
| staged elements | **107** (6-10 per block) |
| component library | **54 used / 54 implemented** |
| material strings on stage | 389, all traced to VISUAL or plan_sources |
| runtime / density | 562.6 s / 0.464 beats per second |
| beat length | 1.72 – 2.58 s (avg 2.16) |
| worst narration echo | 0.118 (limit 0.60) |
| reveal kinds in use | reveal, wipe, stamp, peel, snap, sweep, slide, type, count |

## Gates

```bash
python3 tools/author_plan_v4.py
python3 tools/emit_scenes_v4.py stage-plan-oauth.json \
  --script ../portswigger-series/scripts/oauth/script.md --captions captions.srt
python3 tools/plan_audit_v4.py     # PASS: provenance, echo, gates, density, identity, census
npm run typecheck                  # tsc --noEmit
npm run build                      # vite build
```

`node_modules`, `captions.srt` and `narration-real.wav` are symlinks to the
existing oauth build fixtures — no video artefacts are written here.

## Provenance rule

A stage string must be (1) a literal phrase of the block's VISUAL line, (2) a
phrase of a recorded `plan_sources` record, (3) a recombination of words from
the block's VISUAL line, or (4) a label of the recurring OAuth Dance defined in
another block's VISUAL line. Anything else — invented prose, invented payloads,
invented dates — fails the audit. `plan_audit_v4.py` prints the tier counts.

## Layout / audit guarantees

- element frames never overlap and never leave the stage/caption safe area;
- every staged element is revealed at least once;
- no reveal repeats inside a block;
- every reveal id is a gate the component actually implements, with enough data
  rows behind it (`row.3` needs four rows);
- no two blocks share an element-type signature.

## Preview

```bash
npm run dev            # motion-canvas editor on src/project.ts (261 scenes)
```
