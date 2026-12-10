# Re-segmentation rebuild — input check DONE, scenes NOT split

Status: **rolled back to the verified v1 package.** The master, scenes, narration,
captions and thumbnail in the project are v1 (673.767 s, verify_master PASS).
`.BUILD_DONE` is back in place.

## Preconditions verified (re-runnable)

```text
batch-out/audio            34 wavs, durations.json 34 entries, 690.5 s total
manifest/segments.split-proposal.json   34 segments
.v1/                       7 items (master, captions, thumbnail, receipt, narration, scenes, segments)
scenes now                 01-part1 4 | 02-labs 3 | 03-oob 3 | 04-detect 2 | 05-fix 2 | 06-recap 1  (v1)
master                     verify_master PASS, 673.767 s
```

Nothing is half-applied: all six scenes are v1 and consistent with the v1 manifest/narration.

## What was tried

Goal: 15 -> 34 shorter narration segments so shots stop holding (v1 median static
window 8 s, worst 10 s; house rule 3-5 s).

1. Snapshot v1 to `.v1/` (master, captions, thumbnail, VERIFICATION, narration, scenes,
   `segments.v1.json`).
2. Split the manifest at sentence/clause boundaries -> `segments.split-proposal.json`
   (34 segments, max 58 words ≈ 24 s). Kept as a proposal, not applied.
3. Pushed `hajjilla/cmdi-tts` **v2 with 34 segments** -> COMPLETE, 34 wavs, 690.5 s,
   `failed: []`. Those wavs are still in `kaggle-tts/batch-out/audio/`.
4. Split the scenes: `01-part1` 4->7, `02-labs` 3->8, `03-oob` 3->8, `04-detect` 2->4
   all built and probed healthy (durations 4591 / 4657 / 5310 / 2526 frames).
   `05-fix` 2->5 and `06-recap` 1->2 were the last two.

## Blocker SOLVED (this turn)

`05-fix` duration-0 root cause found: the quiz-answer shot body (id 31) contained
`yield* waitFor(Math.max(0, budget * 0.62 - T()))` followed by `yield* why13().opacity(...)`.
Removing that pair makes the scene build at **2539 frames** (84.6 s) with all five shots.
With the fix applied, per-scene probes: `05-fix` 2539, `06-recap` 857 (it also needed a
`resetCamera()` helper — a single-shot scene in v1 never had one), `04-detect` 2373.
So the split mechanism itself is sound; only that one gate was fatal.

## Why it was rolled back (first attempt)

- `06-recap`: new shot bodies called `resetCamera()` but the scene never defined it
  (it had a single shot in v1). Fixed by adding the helper — that one was trivial.
- `05-fix`: the scene's duration collapsed to 0. Bisected to the new **shot 28** body
  (`sever()`/`bridgeIn()` replaced with direct node tweens, still 0; a `try/catch` around
  the first tween logged nothing). Not resolved inside the session, and a project with a
  0-duration scene cannot render or be QA'd.

Leaving the project mid-rebuild with a broken scene is worse than shipping the verified
package, so the v1 snapshot was restored and re-verified (15 shots, sum(D) 673.767 ==
narration 673.767, delta 0.000, `verify_master` PASS).

## To resume next time

1. `cp kaggle-tts/manifest/segments.split-proposal.json kaggle-tts/manifest/segments.json`
   — the 34 wavs are already downloaded, so no new Kaggle run is needed.
2. Split the scenes. `05-fix` works once the `why13` gate is dropped from the answer shot
   (see "Blocker SOLVED"); `06-recap` needs a `resetCamera()` helper. Bisect each scene
   after splitting (`build` + probe) before moving on — that is what caught this in the end.
3. `01-part1`/`02-labs`/`03-oob`/`04-detect` splits were healthy but were **rolled back with
   the rest of the scenes** — the project is untracked in git (`git status` shows
   `?? command-injection/`), so they must be re-authored, not recovered. Targets:
   `01-part1` 7 shots (001-007), `02-labs` 8 (008-015), `03-oob` 8 (016-023),
   `04-detect` 4 (024-027), `05-fix` 5 (028-032), `06-recap` 2 (033-034).
4. Then retime (SCENES map -> 34 shots, `MIN_QUIZ = {"14": 10.4, "31": 10.4}`), QA on
   9024, render, verify, re-cut shorts.

Note: `batch-out/audio/` currently holds the 34-segment takes, not the v1 15 takes.
The correct v1 audio is `.v1/narration-real.wav`; do not re-run v1 `retime.py` against
the current manifest/audio pair (it rewrites D from mismatched segment ids).
