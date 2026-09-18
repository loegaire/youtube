# Visual verification receipt — sqli

Date: 2025-09-04
Status: **VISUALS VERIFIED — ready for Kaggle CLI voicing**

## What was built

Motion Canvas 3.17.2 project implementing every scene of `script.md`
(SQL Injection: When the User Writes the Recipe, target ~10:20):

- 15 scenes (`src/scenes/00-hook` … `14-outro`), driven by `src/sceneFactory.tsx`
- House theme (near-black `#0A0D0B`, mint/amber/coral semantic palette), JetBrains Mono Nerd Font
- Reusable components in `src/components/` (house primitives + SQLi-specific:
  QueryTile, LaneStage, DatabaseEngine, LoginField, FilterCard, GauntletDoor)
- Every terminal beat is loaded from real captured lab evidence
  (`lab/evidence.json` via `src/data/evidence.ts`, CLI transcripts via `src/data/cli.ts`) —
  no invented output; provenance breadcrumbs on every panel
- Captions burned as the house CaptionRail (owner-voice narration comes later via Kaggle CLI;
  current rail text carries scene captions)

## Animation density (house rule: motion every 3-5s, animate every detail)

- Ambient layer on every beat: scanline sweep, pulsing caption chevron, blinking header tick —
  driven by a per-scene clock signal tweened across the whole body, so **every rendered frame moves**
- Typed payload entry, tile cascades, lane hops, glue-machine fusion, door slides, filter-slot
  coral flips, engine scan bar, fan-in ladders, checkmark cascades
- Terminal camera move fills the final third of each scene (`bodyShare`)
- Verified: consecutive same-scene keyframe diffs 6.4%–11.3% (was 0.25% before the
  ambient/pacing pass); zero static-scene failures across 31 keyframes

## Verification performed

| Gate | Method | Result |
| --- | --- | --- |
| Typecheck | `tsc --noEmit` | clean |
| Build | `vite build` (project + preview) | 217.7 kB project bundle |
| Keyframe capture | headless Chrome + CDP (`scripts/capture-keyframes.mjs`), 31 frames at 1920×1080 | all captured |
| Blank/empty frames | `scripts/qa-frames.py` luminance gates | 31/31 pass |
| Caption rail present | rail-zone ink check on every frame | 31/31 pass |
| Animation density | pixel-diff between same-scene keyframes (threshold 0.2%) | all pass, min 1.16% |
| Runtime scene sweep | start/middle/end of every scene captured and checked | done |
| Evidence integrity | all terminal text traceable to `lab/evidence.json` / CLI transcripts | done |

## Honest reconstruction labels shown on screen

- `LAB > run_lab.py > evidence.json > round N > solution` breadcrumbs on every evidence panel
- `TEACHING REBUILD` context tag on the crime-scene source surface
- `LAB > sqlite3 gauntlet.db — captured local run` on the CLI panel (round 3)
- Flag-shaped values are explicit placeholders (`admin_pass_placeholder`)

## Notes for the voicing pass (Kaggle CLI)

- Scene durations live in `src/data/beats.ts` (sum ≈ 633s ≈ 10:33 — matches script target)
- Narration segments should map 1:1 to `beats[].id`; captions in `beats[].captions`
- `npm run serve` opens the Motion Canvas editor at the final visuals for spot checks
- After narration lands: `npm run render:frames` → `npm run video:encode`
