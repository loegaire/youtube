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

## Pacing — aggregate only, per-shot numbers withdrawn

Measured on the delivered master at 1 fps (frame-diff < 0.15 = a static second):

```text
whole video:  81 % of seconds static   (siblings: command-injection 74 %, prototype-pollution 72 %)
```

The aggregate is trustworthy — it is a single series over the whole file and needs no shot
boundaries. **Per-shot figures are withdrawn.** They were produced by keying window
boundaries off cumulative `D`, and three remedies failed identically in them: a second
statement per shot, a closing camera push at 78 %, and a three-step camera ladder at
0.6/0.72/0.84 on the two longest shots. Shots whose bodies demonstrably gained three large
camera moves reported the same 17 s and 19 s windows before and after, so the boundaries do
not line up with the edited shots and every per-shot number quoted earlier in this session
was affected — including the ones I used to revert, and then restore, the staging edits.

Conclusion: this video is more static than its siblings because the scenes are diagram-led
(one OAuth Dance highlight plus one text line per shot). Fixing that is scene authoring —
several reveals per shot — and it needs a measurement that keys off the player's real shot
timeline or per-object state changes, not a cumulative-`D` scan.

## Known limits

- The thumbnail is a **synthesized title card** (`scripts/make_thumbnail.py`, PIL): masthead,
  huge `OAUTH`, tri-colour rule, "EVERY FLAW IS ONE BROKEN HANDOFF", and a coral chip listing
  `authorize → provider → code / token` with `BROKEN`. The scenes have no title card of their
  own, so it is drawn rather than extracted.
- Scenes are diagram-led rather than bespoke per beat; the dance carries most shots. A later
  pass could add per-shot staging (snippets, lab panels) as the sibling videos do.
