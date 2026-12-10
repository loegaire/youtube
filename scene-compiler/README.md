# Scene compiler

Script + captions → beat plan → generated Motion Canvas scenes.

```
script.md ──┐
            ├─► tools/beat_plan.py ─► beat-plan.json
captions.srt┘                              │
                                           ▼
             tools/emit_scenes.py ─► src/scenes/*.tsx + src/project.ts
```

## Usage

```bash
cd /home/thinh/proj/youtube/scene-compiler

# 1. beat plan (timing comes from captions; header timestamps in the script are stale)
python3 tools/beat_plan.py \
    /home/thinh/proj/youtube/portswigger-series/scripts/oauth/script.md \
    --captions /home/thinh/proj/youtube/oauth/captions.srt \
    --duration 704.8 \
    --out beat-plan.json

# 2. scene files + project wiring
python3 tools/emit_scenes.py beat-plan.json

# 3. build
npm run build
npx tsc --noEmit

# 4. preview + frame capture / visible-text coverage audit
npx vite --config vite.preview.config.ts --port 9031 --strictPort &
node tools/capture_frames.mjs 22.79=quote 33.9=timeline 71.2=graph 190.2=status
node tools/audit_coverage.mjs        # writes out/visible_coverage_report.json
```

`node_modules`, `narration-real.wav` and `captions.srt` are symlinks to the
existing OAuth project; no existing video directory is modified.

## Layout

| path | role |
|---|---|
| `tools/beat_plan.py` | script/caption parser, entity extraction (qa_coverage parity), 1.75–3.8 s beat segmentation, template choice, highlight carry |
| `tools/emit_scenes.py` | beat-plan → 27 scene files (one per ~26 s block), per-beat `shot()` call sites, D/CAPS records, `project.ts` |
| `src/components/templates.tsx` | the ten templates + `BeatStage` + `EntityRail` |
| `src/components/runner.tsx` | `BeatRunner` — crossfades, caption cues, exact `D[id]` pacing |
| `src/components/house.tsx`, `theme.ts` | house primitives / palette copied from the OAuth project (plus `C.highlight`) |
| `beat-plan.json` | full plan (300 beats) |
| `out/frames/` | spot-check frames |
| `REPORT.md` | validation numbers and known gaps |

## Beat shape

Each beat carries `t0, t1, text, entities, own_entities, strong_entities,
cue_text, template, highlight, transition, part/zone/block`. `entities` is the
union of every caption cue the beat overlaps, so every sampled frame of a cue
shows that cue's full entity set. Entities are extracted with exactly
`qa_coverage.py`'s regex/stoplist plus paths/URLs/IPs/code tokens.
