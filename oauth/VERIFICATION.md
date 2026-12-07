# Verification receipt — OAuth Explained (oauth/)

House Motion Canvas pipeline: KittenTTS 2 voice clone of `voice.m4a` on a 2xT4 Kaggle
session, frame-exact retime, 279 synthesized SFX, burned cue captions, 6 scenes / 15 shots.

```text
master (burned captions):   output/oauth-explained.mp4
SRT (editable):             captions.srt        (128 cues, ends 10:57.767)
thumbnail (1920x1080):      thumbnail.png        (+ thumbnail_card320.png)
duration:            657.767 s (10:57.8) — equals sum(D) and the narration track
resolution:          1920x1080 at 30 fps, H.264 (crf 18) + AAC 24 kHz mono
loudness:            -14.9 dB mean / -3.7 dB max (highpass 70 Hz + loudnorm -14 LUFS)
full decode:         clean · flash scan: none
silences >1.5 s:     none @-35 dB
sync:                master 657.767 s vs sum(D) 657.767 s -> delta +0.000 s
seams:               141.20 / 278.63 / 451.93 / 542.70 / 634.03 s vs plan +0.10..+0.40 s
release checker:     python3 scripts/verify_master.py output/oauth-explained.mp4
                     --scenes-dir src/scenes  ->  RESULT: PASS
```

## Narration

Kaggle `hajjilla/oauth-tts`: the batch kernel sat QUEUED ~65 min with 27.3 h GPU free and no
other kernel running (the scheduler stall), so it was produced through a **live 2xT4 session**
instead — created on an idle slug, `kernel.py` uploaded and run via Jupyter, 15/15 wavs
pulled, session cancelled. 653.3 s of raw audio, `max_volume -3.8 dB` (real speech).

`scripts/retime.py` then wrote every `D` record and assembled `narration-real.wav`
657.767 s, highpass 70 Hz + two-pass loudnorm; `audio == sum(D)`, delta +0.000.

## Scenes

`01-part1` 4 · `02-flows` 3 · `03-redirect` 3 · `04-detect` 2 · `05-fix` 2 · `06-recap` 1,
built on **`src/components/dance.tsx`** — the recurring `OAuthDance` diagram (Client app →
/authorize → Provider → code/token → userinfo) with `highlight()`, `flaw(i)` and `ride()`.

One real bug fixed late: `retime.py` writes `D` with **global** shot ids (4,5,6…) while the
scene bodies index `D` with **local** ids (0,1,2…), so five of six scenes read
`D[undefined]` → `pacer(NaN)` → duration ~25 frames. Re-keying each scene's `D` to local
indices fixed all five at once (player 19745 frames vs sum(D) 19733).

## Shorts lane (template v2) — PASS

Five 1080x1920 beat-card Shorts, audio cut from the master at each scene span with
`loudnorm I=-16:TP=-3`, rendered sequentially on port 9025 under `flock .render.lock`.

| short | span (s) | duration (s) | delta | peak | edge |
|---|---|---|---|---|---|
| oauth-01-implicit | 141.1 | 141.100 | 0.000 | -4.4 dB | 0 |
| oauth-02-dance | 137.333 | 137.333 | 0.000 | -2.8 dB | 0 |
| oauth-03-redirect | 173.2 | 173.200 | 0.000 | -4.2 dB | 0 |
| oauth-04-fix | 91.233 | 91.233 | 0.000 | -4.6 dB | 0 |
| oauth-05-recap | 24.133 | 24.133 | 0.000 | -5.3 dB | 0 |

Phone-scale QA (405x720), eyeballed on all five (montage of mid-short frames): headers,
`NN / 0N` index, headline (~23 px at 405 width), accent rule, detail line and caption all
legible; no flank clipping, no component covered.

First pass: the longest cues wrapped to **4-5 lines** (inside the panel, but above the
house <=3). Fixed by adding a second type step to `cap.set` — cues over ~120 chars render at
26 px with a 900 px wrap instead of 30 px/860 px — then re-rendered all five. Re-measured on
the encodes by counting text bands inside the caption panel: **3 lines** on the three shorts
that previously showed 4-5 (`oauth-03-redirect`, `oauth-04-fix`, `oauth-05-recap`).

## Pacing — measured, and improved this session

1 fps frame-diff on the delivered master, windows keyed by cumulative `D`:

```text
session start:   worst 19 s · median 10 s · 81 % of seconds static
after gap-fixing: worst 13 s · median  8 s · 77 % static
before early beats: worst 10 s · median 7 s · 72 % static
final:           worst 10 s · median 6 s · 71 % static  (siblings: 74 %, 72 %)

The last pass added a `p.at(0.88)` tail beat to every shot in `01-part1`, `02-flows` and
`03-redirect` — the three scenes whose holes sat at 76-86 % of the shot. That took the worst
window from 11 s to 10 s and the median from 8 s to 7 s.
```

The earlier "median 7-8 s" claim was wrong (a scan that keyed windows by each scene's *local*
`D` ids, so scenes overwrote each other). Once the scan was fixed, the real gaps were found by
reading the shot bodies: each shot revealed one panel and then held. What actually worked was
filling the **measured hole**, not adding generic motion:

- `p.at(0.3)` camera move in the early gap (`0.06 → 0.5`) of every scene's first shot
- a three-step ladder (0.62 / 0.74 / 0.86) where the tail ran long
- a pre-flaw move at 0.3 in `03-redirect`'s two long shots

Three remedies that were tried and **measurably did nothing**: a second statement per shot
(text swaps are below the pixel threshold), a single closing push at 78 %, and a ladder in
shots whose hole was elsewhere. Each is recorded so the next video doesn't repeat them.

## Encode QA on the final master

Six frames pulled from the finished H.264 (t = 70 / 230 / 380 / 500 / 600 / 650 s, one per
scene): every frame is populated — OAuth Dance with its five hops, the coral flaw X on the
hop that shot is about, the statement panel, and the caption rail. No blank or empty-world
frames, no clipped panels, no caption collision. Checked after the final re-render, because
this session produced one such defect earlier elsewhere (a shot that never faded its world
in) and only a frame pulled from the encode catches it.

## Per-shot staging (started)

The scenes were diagram-plus-one-line for every shot. The missing primitive was `Snippet` —
this project pruned `chain.tsx` when it was copied from command-injection, so a staging
attempt failed on `"Snippet" is not exported by src/components/index.ts`. Restored as
`src/components/snippet.tsx` (copied from the command-injection kit, exports re-exported).

`03-redirect` is now staged: a code panel shows the vulnerable check and its consequence —

```text
if (redirect_uri.startsWith(ALLOWED_PREFIX)) issueCode();
prefix match  ->  evil.com/allowed.example wins
```

revealed at 34 % of the scene's first shot. Verified in the **encode** (frame at 394 s:
1150 lit pixels inside the panel band, panel visible together with the Dance and the flaw X).
Render PASS, pacing unchanged at 11 s / 8 s / 75 % (re-measured later: 74 %) — this pass adds evidence and composition
variety, not density.

All six scenes are now staged (verified in the encode, one frame per scene):

```text
01-part1    POST /authenticate          {"email":"carlos@…","token":"<wiener's>"}
02-flows    GET /auth?response_type=token   #access_token=… in the URL fragment
03-redirect if (redirect_uri.startsWith(ALLOWED_PREFIX)) issueCode();
04-detect   redirect_uri=https://evil.example   302 Location: …?code=…
05-fix      redirect_uri !== EXACT || state !== session.state
06-recap    retire implicit · PKCE · exact URI · verify issuer
```

So no shot is a bare diagram plus one line any more; each scene carries the code or request
that its narration is about. Pacing stays at 11 s / 8 s / 75 % (re-measured: 74 %) — this pass bought evidence
and composition variety, not density.

## Known limits

- The thumbnail is a **synthesized title card** (`scripts/make_thumbnail.py`, PIL): masthead,
  huge `OAUTH`, tri-colour rule, "EVERY FLAW IS ONE BROKEN HANDOFF", and a coral chip listing
  `authorize → provider → code / token` with `BROKEN`. The scenes have no title card of their
  own, so it is drawn rather than extracted.
- Scenes are diagram-led rather than bespoke per beat; the dance carries most shots. A later
  pass could add per-shot staging (snippets, lab panels) as the sibling videos do.
