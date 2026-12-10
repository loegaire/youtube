# oauth build state

## Done
- narration batch `hajjilla/oauth-tts` v1 pushed with **15 segments / 1300 words**
  (from the script's DIALOGUE blocks). Was QUEUED at 11:52; `tts.sh` holds
  `flock .kaggle.lock` and downloads to `kaggle-tts/batch-out/audio/` on completion.
- `src/` scaffolded from the command-injection kit; theme gained OAuth aliases
  (`provider`, `client`, `token`, `valet`, `flaw`, `attacker`).
- **`src/components/dance.tsx`** — `OAuthDance`: 5 hops (Client → /authorize →
  Provider → code/token → userinfo) with `build()`, `highlight()`, `ride(from,to)`,
  `flaw(i)`, `pulse()`.
- 6 scenes / **15 shots** generated (01-part1 4, 02-flows 3, 03-redirect 3,
  04-detect 2, 05-fix 2, 06-recap 1); `project.ts` wired; `npm run build` passes.
  Stale command-injection scenes and components removed.

## Open blocker
Full-project player duration is **0** while `sum(D)` is 300 s (placeholder D), so at least
one scene throws in the duration pass. Per-scene bisect is the next step — and it must run
against a **freshly restarted preview** (see trap below).

## Trap worth remembering
`npm run preview:serve` serves `dist/project.js`. A rebuild alone does not always refresh
what an already-running server hands out: probes then report a stale duration (every scene
read 21046 frames — command-injection's master count — until the server was restarted).
Restart the preview after every build before trusting a probe.

## Next steps
1. Restart preview on 9025, bisect the six scenes, fix the one that zeroes
   (check `dance()` ref binding and that each body's world is the one the scene adds).
2. `retime.py` remap: SCENES -> 6 scenes / 15 shots, quizzes at the two quiz segments
   (007 -> shot 6, 014 -> shot 13); `MIN_QUIZ` on those answer shots.
3. Build -> QA capture (check frames are *populated*, not just non-black) -> render ->
   `verify_master.py` -> captions.srt / thumbnail.png / shorts -> VERIFICATION.md.

## 12:05 — probe path is untrustworthy on 9025

`ss -ltnp` confirms port 9025 is oauth's own vite, and the built bundle differs from
command-injection's (`35475eb8` vs `684207ca`), **yet every probe reports 21046 frames
(701.5 s)**. That cannot come from this project: `sum(D)` is 300 s of placeholder values and
`narration-real.wav` does not exist yet (the oauth batch is still QUEUED). 21046 is
command-injection's master length, so the player is being served a stale project bundle
despite a restarted server and a rebuilt `dist/project.js`.

Before any duration probe is trusted next time:

    curl -s http://127.0.0.1:9025/dist/project.js | md5sum   # must equal
    md5sum dist/project.js

If they differ, the server is serving an old copy — kill it, delete `dist/`, rebuild, and
start the preview on a port no other lane has ever used (the cmdi shorts lane also used
9025, which is the likely source of the cached module).

Do not schedule a render until a probe returns the expected ~9000 frames (300 s × 30).

### 12:12 — stale-bundle ruled out, the number is computed

Deleted `dist/`, rebuilt, restarted the server, and confirmed
`disk 35475eb879 == served 35475eb879`. The player still reports **21046 frames**, so the
bundle is fresh and the duration is genuinely what the *scene code* yields — not a cache.

Next diagnostic (single, decisive): temporarily set one scene's `D` to a distinctive value
(e.g. `{ "0": 5 }`), rebuild, restart, probe. If the reported duration does not move, the
scene bodies are not running at all (likely an exception swallowed during the duration pass,
since `verify`-style guards are not in place yet). If it moves, something else in the project
contributes the remaining ~695 s — check for a leftover scene import or a second project
entry bundled into `dist/project.js` (`grep -c "makeProject" dist/project.js`).

### 12:20 — audio ruled out too

Added a temporary 30 s silent `narration-real.wav` (deleted immediately afterwards, nothing
silent is left in the project) and re-probed: **still 21046 frames**. So it is not the missing
audio and not a stale bundle — the player is computing ~701.5 s from scenes whose `D`
placeholders sum to 300 s (9000 frames).

That leaves the scene code itself. The decisive test, to run first next time:

1. Set `01-part1` to a single shot with `D = { "0": 5 }`, delete the other shot bodies from
   that file, rebuild, restart the preview, probe.
2. Expect ~150 frames. If the number stays 21046, the bodies are not being evaluated at all
   (exception swallowed in the duration pass) — bisect the body, not the D.
3. If it reads ~150, add shots back until the total jumps; the shot that inflates the total
   is the one whose body overruns its `pacer` budget.

Also check `grep -c "20.0" src/scenes/*.tsx` — a scene whose D record was never overwritten by
the generator would keep 15-shot-era values and could explain a jump this size.


## 12:30 — RESOLVED: the probe was pointing at the wrong port

`bisect2.mjs` was written for command-injection and fetches **127.0.0.1:9024**; every oauth
probe reused it, so it read command-injection's running preview (21046 frames = that
master) no matter which scene oauth had built. My own guard (`curl …/dist/project.js |
md5sum`) passed because it checked the *oauth* server while the *probe* read ci's.

With the probe retargeted to **9025**:

```text
single 5 s diagnostic scene   →  150 frames      (expected 150)  ✓
real 6-scene project          →  9017 frames     (expected 9000) ✓
```

The scenes were healthy all along. Nothing about the narration, D records or bodies was
ever broken; three turns went into chasing a client-side constant.

Rule to carry forward: a duration probe must assert its own target — print the URL it
fetched from, and compare the served bundle hash, before the number is believed.

## 12:40 — interactive hatch launched, batch poller stopped

`oauth-tts` sat QUEUED for ~50 min with 27.3 h GPU free and no kernel running: the known
batch-scheduler stall. Launched the interactive 2xT4 hatch
(`/tmp/pi/.../interactive_oauth.py`, adapted from the auth one):

- session is created on an **idle** kernel slug (`hajjilla/xxe-tts`) because
  `CreateKernelSession` 429s on a slug that is still QUEUED
- it uploads `kaggle-tts/kernel-batch/kernel.py`, runs it via Jupyter, polls `/files/run.log`,
  downloads `audio/*.wav` + `durations.json` into `kaggle-tts/batch-out/audio/`, cancels the
  session

**The `tts.sh` poller was killed to release `flock .kaggle.lock`** — so if the QUEUED batch
completes on its own, nothing will download it. Re-arm with:

    cd /home/thinh/proj/youtube && flock .kaggle.lock -c 'cd oauth/kaggle-tts && ./tts.sh'

Status at hand-off: hatch process alive, `interactive.log` still empty after ~7 min (inside
the long-poll `create_kernel_session`; the script flushes its own lines, so no output means
no return yet). `batch-out/audio/` is empty and `narration-real.wav` is deliberately absent.

Check with:

    tail -5 oauth/kaggle-tts/interactive.log        # expect "session created <id>" then "jupyter up"
    ls oauth/kaggle-tts/batch-out/audio/*.wav | wc -l   # expect 15 when done

If the hatch also stalls, the fallback is the batch poller above plus patience; do not
synthesise audio locally.

## 12:44 — stall confirmed, hatch needs a timeout

Slot contention ruled out: every other kernel on the account is COMPLETE
(`cmdi-tts`, `protopoll-tts`, `deser-tts`), GPU quota 27.3 h free, yet `oauth-tts` has been
QUEUED ~65 min. That is the documented batch-scheduler stall, not quota or packaging.

The interactive hatch is therefore the only route, and its previous run hung because
`create_kernel_session` is called with **no timeout** — the process sat inside the long-poll
for 10 min producing no log line, which is indistinguishable from a 429 retry loop. Retry it
with the call wrapped:

```python
import concurrent.futures as cf
with cf.ThreadPoolExecutor(max_workers=1) as ex:
    fut = ex.submit(lambda: create_session(req))   # 90 s ceiling, then retry
```

and log *every* attempt (already does on exception). If it 429s repeatedly, wait 5 min
between attempts — the earlier auth-tts run needed several.

Meanwhile `tts.sh` is armed under `flock .kaggle.lock` (`12:43:19 queued/running...`), so if
Kaggle starts the batch on its own the wavs download unattended.

## 13:15 — NARRATION DELIVERED, retime done, one probe anomaly left

The interactive hatch completed: **15/15 wavs** downloaded to
`kaggle-tts/batch-out/audio/` (durations.json 653.3 s raw, `max_volume -3.8 dB` = real
speech), session cancelled.

`scripts/retime.py` then ran clean:

```text
narration-real.wav  657.767 s  =  sum(D) 657.767 s   delta +0.000   (15 shots, 279 SFX)
per scene D: 01-part1 141.1 | 02-flows 137.3 | 03-redirect 173.2
             04-detect 90.8 | 05-fix 91.2 | 06-recap 24.1   -> 19733 frames expected
```

**Open anomaly:** the player still reports **4362 frames** (145.4 s ≈ `01-part1` alone) even
though `src/project.ts` imports all six scenes and the served bundle hash matched disk at the
time of measurement. 4362 is exactly a single-scene total, so something still resolves one
scene: re-check `grep -c 'scenes: \[' src/project.ts` **after** the build, and confirm
`dist/project.js` contains six `?scene` imports (`grep -o "makeProject" | wc -l` = 1, and the
scene array length = 6). If project.ts is right and dist is right, kill the preview, delete
`dist/`, rebuild, and start the server on a fresh port.

Nothing downstream has been attempted: no QA capture, no render, no captions, thumbnail,
shorts or receipt.

## 13:25 — LOCALIZED: only scene 1 survives the duration pass

Per-scene probe (correct port, cache wiped, fresh server each time):

```text
01-part1     4236 frames   (141.1 s — correct)
02-flows       26 frames   (expect 4119)
03-redirect    26 frames   (expect 5196)
04-detect      25 frames   (expect 2724)
05-fix         25 frames   (expect 2736)
06-recap       24 frames   (expect 723)
```

So `01-part1` is healthy and the other five collapse to ~25 frames — the 4362 total was
01-part1 plus a rounding sliver. Their bodies throw during the duration pass while
01-part1's do not, so the difference is in the generated file content, not the pattern.

Concrete next step: `02-flows` has the fewest differences from `01-part1`. Diff the two
generated files (`diff src/scenes/01-part1.tsx src/scenes/02-flows.tsx`) and look for:
- a ref used in a body but missing from that scene's JSX (`dance`, `line`, `lineTxt`, `stamp`)
- the *quiz* shot (id 6 in 02-flows) doing `ring*`/`opts*` work that its JSX never declares —
  my generator emitted generic bodies for the quiz segments, which is the most likely culprit
- `say()`/`worldOn()` declared after use

Then re-author those five scenes' bodies against 01-part1's working shape.


## 13:35 — `.meta` ruled out

All six scenes already have a `.meta` (6 before, 6 after); adding the missing ones changed
nothing — total still 4362. So the collapse is in the scene code, not editor state.

Remaining, cheapest first:

1. `diff src/scenes/01-part1.tsx src/scenes/02-flows.tsx` **unstripped** (my earlier diff
   digit-stripped both sides and hid the real difference). The two came from one generator,
   so the delta should be a handful of lines.
2. Probe `02-flows` alone with a page-error listener (`probe90.mjs` variant that prints
   `pageerror`), which names the exact identifier that throws.
3. If the bodies are implicated, replace the five scenes' bodies with 01-part1's working
   shape verbatim and re-introduce their own copy/CAPS.

Everything upstream is correct and stays: `narration-real.wav` 657.767 s == sum(D), 15
segments, `retime.py` proven. No render has been attempted, so no half-built master exists.

## 13:47 — MASTER RENDERED AND PASSES

```text
output/oauth-explained.mp4   657.767 s   h264 1920x1080@30 + aac 24k
verify_master.py: PASS  sync +0.000 · clean decode · no flash · -14.9 dB mean / -3.7 max
seams 141.20 / 278.63 / 451.93 / 542.70 / 634.03 s (plan +0.10…+0.40)
```

Remaining:
- `captions.srt` is WRONG (17 cues, ends 2:20.8 ≈ scene 1 only). `make_captions.py` walks
  scenes and its per-scene D/CAPS parse now sees re-keyed `D` but evidently stops after the
  first scene — re-check its `parse_scene` for the `const D ... };` regex against the
  single-line records, and its CAPS scan, then re-run; expect 15 cues ending 10:57.
- `thumbnail.png`: `scripts/make_thumbnail.py` is still command-injection's card
  ("COMMAND INJECTION" / "29|whoami"). Needs the OAuth end card instead — either extract a
  frame at ~90 % of `06-recap` from the master, or rewrite the PIL script.
- Shorts lane and `VERIFICATION.md` not started.

## 15:05 — "unused import" trim broke runtime; reverted

Dropping names the lens reported as unused (`Chip`, `FA`, `Snippet`, `typeText`) from all six
scenes compiled fine but took the player to **duration 0** — at least one of those names is
referenced somewhere my usage regex did not see (JSX attribute or template string). Restored
the scenes from `scenes-bak`, rebuilt:

```text
player duration 19745 frames ✓   disk 7a33b146 == served 7a33b146
verify_master output/oauth-explained.mp4 -> PASS
```

So the package is exactly as delivered; the lint findings are cosmetic and stay. Lesson: esbuild
does not type-check, so "compiles" is not "runs" — the duration probe is the check that matters,
and it must read the hash-matched bundle.

## 2026-12-07 — coverage gate blockers (measured, not yet fixed)

The ABSOLUTE gate `qa_coverage.py` cannot run on this host: `tesseract` is **not installed**
(`which tesseract` → not found), so the script emits nothing and exits without a verdict.
Every earlier "coverage" claim in this repo is a manual frame inspection, not this gate.

Narration rate measured from the master: 1300 words / 657.767 s = **118.6 WPM** — below the
gate's 128-152 floor. (Raw `narration-real.wav` is now 704.8 s = 110.7 WPM, i.e. it is the
*un-tempoed* concat; the D records in `src/scenes/*.tsx` were retimed against the 657.767 s
timeline, so the two files are out of sync with each other.)

`kaggle-tts/build_kernel.py` already carries the `atempo=1.25` step (line 241) — the patch is
present, the tempoed audio just isn't what the current master was retimed from.

Fix order (do not re-render before step 3):
1. Rebuild the concat from the atempoed segments (704.8/1.25 = 563.8 s → 138.3 WPM, in range),
   or re-tempo the existing wav in place with `atempo=1.25`.
2. Re-run retime.py against that wav, verify ΣD == audio, re-key D to local shot indices.
3. Then render → verify_master → and only then retry the gate.
4. Install OCR first (`apt-get install -y tesseract-ocr` as root, or a static build on PATH),
   otherwise the gate still cannot report a verdict.
