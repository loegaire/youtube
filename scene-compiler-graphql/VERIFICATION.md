# GRAPHQL — build verification receipt

(rendered master: `output/graphql-explained.mp4`)

## Build inputs

| item | value |
|---|---|
| script | `../portswigger-series/scripts/graphql/script.md` (19 blocks) |
| compiler tree | `scene-compiler-graphql` (cp -a of `scene-compiler-v2`, own component family `src/components/graphql.tsx`) |
| TTS | Kaggle `hajjilla/graphql-tts`, KittenTTS-2 clone of `voice.m4a`, 21 segments, atempo 1.25, 24 kHz mono, loudnorm |
| narration | `narration-real.wav` — 585.935 s, -14 LUFS / -1.5 dBTP |
| captions | `captions.srt` — 93 cues |
| stage plan | `stage-plan-graphql.json` — 19 blocks, 124 elements, 274 beats |
| scenes | 274 files, one per beat (density 0.468 beats/s) |
| components | 51 specialised components used (54 implemented, 10 unused) |

## Render (2026-12-09 03:00-03:20, single process inside `flock .render.lock`)

```
$ flock -n .render.lock node tools/render-chunked.mjs \
    --url http://127.0.0.1:9047/ --output output/graphql-explained.mp4   > render-v6.log

[chunk 1/5] scenes 1-60 built
[chunk 1] player 7330 fr @ 60 fps -> 3665 out frames (plan 3665)
...
[chunk 5] player 3022 fr @ 60 fps -> 1511 out frames (plan 1511)
Rendered 17578/17578 (13.1 fps, 1342 s)
ffmpeg exit 0; 17578 frames written; project.ts restored
/home/thinh/proj/youtube/scene-compiler-graphql/output/graphql-explained.mp4
```

The corrupt artifact `output/graphql-explained-corrupt.mp4` was deleted before
the re-render (ffprobe on it: `Invalid NAL unit size (0 > 32231)`,
`Error splitting the input into NAL units`).

## Gate 1 — verify_master.py  **PASS**

```
media: h264=True aac=True 1920x1080 @ 30/1 fps, 24000 Hz, 585.933 s
full decode: clean
sum(D) source: out/beat-manifest.json (274 beats)
sync: master 585.933 s vs sum(D) 585.933 s -> delta +0.000 s
flash scan: 1172 frames @2fps, flags>60: none
silences >1.5 s @-35 dB: [(248.1, 6.5), (436.4, 6.3)]
speech profile: 575/585 s active; final 120 s: 120/120 active; last speech at 584 s (tail silence 0 s)
loudness: -14.2 dB mean / -1.0 dB max
seam scenes 1|2: cut at 2.17 s (plan 2.17, drift +0.00 s)
... (274 seams, every one "drift +0.00 s") ...
RESULT: PASS — paste the lines above into VERIFICATION.md
```
(the two >1.5 s silences are the quiz countdown holds at 248.1 s and 436.4 s)

## Gate 2 — phone-scale 405x720 (`tools/phone_qa.py`)  **PASS**

```
master output/graphql-explained.mp4
t=   12  full x  132-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='through ninety-nine, each trying a'
t=   70  full x  132-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='JuLy two thousand twenty-four,'
t=  130  full x  132-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='one. Send a universal'
t=  200  full x  100-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='ump, to reneve carles.'
t=  270  full x  133-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='nane clese brace cLose brace'
t=  340  full x  133-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='you nean, and the correction'
t=  410  full x  131-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='request carrying every quess.'
t=  480  full x  132-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405="server, The vietin's cookde rides along."
t=  550  full x  131-1810  left-edge=[]  right-edge=[]
        phone left-edge=[]  caption405='Then fix configuration and resolvers together:'

edge fragments: none
```

## Gate 3 — focus audit, REFINED verdict rule (`tools/focus_audit.py`)  **FAIL**

Rule implemented per `references/scene-compiler.md` FOCUS-SYNC GATE: frame at
80% of every beat window; detect the amber cue rect; OCR the whole frame once and
map tokens into the rect geometrically; MATCH = the words spoken in [t0,t1) are
inside the cue; MISMATCH = another element's staged body carries those words
materially better than the cue does; NO-FOCUS = abstract sentence / visual-only
region, documented per beat in `qa-focus/v6/nofocus.md`.

```
BEATS 274  MATCH=107  MISMATCH=89  NO-FOCUS=78
FALLBACK-SUSPECT (cue == whole element): 27
```

Gate requires 0 MISMATCH -> **FAIL**. Representative rows:

```
B01 b01 1.7  foc=alias/alias.0    said='One HTTP request opens'
   cue OCR: 'mutation : one mutation, one hundred aliases post/graphqt bruteforceo login(input:...'
   spoken-staged-elsewhere: ['request']          (panel header, outside the cue)
B02 b03 36.5 foc=a291/headline    said='Hacker One published report'
   cue OCR: 'introspectionqueryleakssensitivegraphqi system information.'
   spoken-staged-elsewhere: ['hacker', 'report'] (masthead)
B02 b20 71.2 foc=cve/date         said='In July 2024,'
   cue OCR: ''                                   elsewhere ['july', '2024']
B03 b09 99.7 foc=menu/order       said='validates it against the schema'
   cue OCR: 'order card {product(id:i) name price ...'   elsewhere ['schema', 'validates']
B10 b08 249.0 foc=hist/row        said="user's username and password"
   cue OCR: '/graphqt 200 getuser'               elsewhere ['username', 'password']
```

The 27 FALLBACK-SUSPECT beats carry a cue as large as the whole element, i.e.
`beat.focus` has no region in that component (`fEl.regions[beat.focus]` missed
and `stage.tsx` fell back to the element box) — the same class as the "cue on the
element origin" finding, still present outside the 4 patched regions.

## Gate 4 — qa_coverage.py  **FAIL (74/93 cues)**

```
coverage: 74/93 cues pass -> FAIL
  FAIL [48.37-63.1] In November two thousand eighteen, report four three five ze
        - entities not on screen: ['session', 'postgresql']
  FAIL [82.03-87.19] GraphQL replaces dozens of REST routes with one endpoint and
        - entities not on screen: ['rest']
  FAIL [126.57-129.03] Finding the endpoint is step one.
        - entities not on screen: ['finding']
  FAIL [184.16-192.36] Insert a newline after the schema keyword, before the openin
        - entities not on screen: ['insert']
  FAIL [210.3-219.27] Send the request to Repeater, run introspection, and the Blo
        - entities not on screen: ['repeater']
  FAIL [276.85-284.01] Descriptions and deprecation reasons come back too, and ofte
        - entities not on screen: ['descriptions']
  FAIL [305.75-310.51] Run introspection, save the queries to Burp's site map, and
        - entities not on screen: ['burp']
  FAIL [331.83-336.76] Suggestions appear when a query names a field that does not
        - entities not on screen: ['suggestions']
  FAIL [336.76-342.51] Apollo answers with Did you mean, and the correction leaks a
        - entities not on screen: ['apollo']
  FAIL [346.61-352.77] PortSwigger's fix is to disable suggestions, and in Apollo S
        - entities not on screen: ['apollo', 'portswigger', 'server']
  FAIL [372.12-378.2] Delete the variables block and the operation name first, or
        - entities not on screen: ['delete']
  FAIL [386.62-389.14] Aliases are not the only route.
        - entities not on screen: ['aliases']
  FAIL [393.77-403.45] Imperva and Checkmarx both document this as a rate-limit byp
        - entities not on screen: ['checkmarx', 'imperva', 'wafs']
  FAIL [468.44-479.69] Build an HTML form posting to slash graphql with query, oper
        - entities not on screen: ['build']
  FAIL [487.77-490.71] Arguments are where GraphQL meets the database.
        - entities not on screen: ['arguments']
  FAIL [490.71-499.12] PortSwigger's unsanitized arguments section starts testing a
        - entities not on screen: ['portswigger']
  FAIL [528.32-535.34] The five PortSwigger labs here cover schema exposure, access
        - entities not on screen: ['csrf', 'portswigger']
  FAIL [567.62-577.07] Introspection maps the menu, aliases multiply the order, for
        - entities not on screen: ['csrf']
  FAIL [577.07-585.62] Hide the schema, accept one content type, cap operations, an
        - entities not on screen: ['hide']
report: output/qa_coverage_report.json
```

Two classes: sentence-initial verbs / narration-only nouns that belong in
NARRATION_STOP (`finding`, `insert`, `delete`, `build`, `hide`, `arguments`,
`descriptions`, `suggestions`, `rest`, `session`), and REAL stage gaps —
`apollo`, `burp`, `repeater`, `postgresql`, `portswigger`, `csrf`, `checkmarx`,
`imperva`, `wafs` are named and never rendered. The second class is a content
fix in the stage plan, not a gate change.

## Status: NOT PUSHED

No upload was attempted; no video ID exists for this build. Two editorial gates
fail on an otherwise clean master (verify_master PASS, phone PASS):
qa_coverage 74/93 cues and the focus audit 89 MISMATCH. PUSH-ON-PASS is not
satisfied.

## What the next pass has to do

1. Stage the named-but-missing entities (`apollo`, `burp`, `repeater`,
   `postgresql`, `portswigger`, `csrf`, `checkmarx`, `imperva`, `wafs`) and extend
   NARRATION_STOP with the sentence-initial verbs the gate flagged
   (`finding`, `insert`, `delete`, `build`, `hide`).
2. Register the missing regions in the components that produced FALLBACK-SUSPECT
   cues (whole-element cues on `rule`, `anno`, `console`, `claim`, `note`,
   `posts`, `full` elements) — the same one-line class of fix as the 4 patched
   regions.
3. Re-point the beats whose words name a DIFFERENT element than the cue frames.
   `tools/focus_assign.py` scored candidate gate text lexically; it needs the
   gate-owner scoring that `tools/focus_audit.py` now measures. Check agreement
   offline before paying for a render.
4. Re-render (22 min, `flock .render.lock`) and re-run these gates.
