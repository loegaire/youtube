# STATE — PortSwigger series render+upload (2026-12-31 evening)

## Done
- HOST (#13) HTTP Host header: master PUBLISHED 2026-12-31 22:43Z
  youtu.be/uKd3R8wWzNI  (title "HTTP Host Header Explained: One Header Picks the
  Door (PortSwigger Labs)", thumbnail set, 529.47 s / PT8M50S, public processed).
  Gates on the pushed master: verify_master PASS, phone QA clean (no edge
  fragments), focus pace audit PASS (126 MATCH / 0 MISMATCH / 28 NO-FOCUS),
  qa_coverage 90/90 PASS.
  Fixes made to get there: tools/focus_audit_pace_host.py is the lane's
  authoritative focus audit (the generic tools/focus_audit.py crop-OCR version
  gives ~93 false MISMATCH); backdrop context line font 34->40px at y=-452
  (OCR could not read the 34px amber line on some blocks), context strings
  shortened to <=72 chars with the entity front-loaded (blk 1,4,12,13,16) and
  the '§' placeholders removed from block 9 — every changed context line was
  verified by probe_stills OCR before the final render. probe_stills.py
  now takes PREVIEW_URL env and uses the lane's scripts/capture-frames.mjs.

- GRAPHQL (#11) GraphQL API vulnerabilities: master v14 rendered, ALL gates
  pass: verify_master PASS, phone QA clean, qa_coverage 93/93 PASS,
  focus audit PASS (190 MATCH / 0 MISMATCH / 84 NO-FOCUS documented in
  qa-focus/v14/nofocus.md). PUBLISHED 2026-12-31 ~00:48Z youtu.be/EYnMC7kBbfw
  (public, processed, PT9M46S, thumbnail set; push.log has VIDEO_ID).

## What the graphql focus pass had to fix
- tools/focus_audit.py frame extraction was broken: ffmpeg `select=eq(n,..)`
  without `-fps_mode passthrough` duplicated frames across the VFR gap, so all
  274 beats were audited on ~7 distinct frames. With the fix the real v9 audit
  was 108 MATCH / 87 MISMATCH (the earlier "34 audit-derived re-points" had
  been computed from the broken frames).
- Re-point pipeline built this session (all in scene-compiler-graphql/tools):
  - focus-probe.mjs: 1-scene-per-block probe that dumps every element's named
    regions to out/focus-elems.json (+ out/focus-rects.json); run_vite_9047.py
    launches the lane's preview vite.
  - refocus_v9.py: maps each MISMATCH beat's spoken words onto the region whose
    screen rect carries them (screen = stage*scale + cam + (960,540); the
    graphql cue rect is exactly reg.w x reg.h). Gate-backed regions are
    opaque until revealed; reg()-only regions are always visible.
  - fix_focus_verdict.py: re-simulates the audit's own verdict for every
    visible candidate (el, gate|element) and picks a MATCH-producing one with a
    >=0.75 geometric containment margin (tokens straddling the cue border flip
    in_box(pad=8)); excludes rects shorter than 9px (sign:row.0..3 register
    h=0 -> the cue renders as a 1px line and cue_box() returns None).
- Loop results: v9 87 -> v10 25 -> v12 4 -> v13 3 -> v14 0 MISMATCH.
- out/focus-map.json now has 145 entries (v9/v10 snapshots kept as
  out/focus-map-v9.json / out/focus-map-v10.json).

## Notes / gotchas
- gog token: `gog youtube channels list --mine -a tqt27072006@gmail.com --client
  tqt27` to force refresh, `rm -f token.json`, then `gog auth tokens export
  tqt27072006@gmail.com --client tqt27 --out .../token.json` (export refuses to
  overwrite; without --client it returned an expired token). Tokens live 1h.
- phone_qa.py default --times includes 550 s — pass --times explicitly for
  masters shorter than 550 s (host 529 s).
- Host thumbnail: scripts/make_thumbnail_host.py; graphql: scripts/make_thumbnail.py.

## Shorts — DONE (2026-01-01)
- Vertical shorts lane v3 built in shorts/_v3: kit restored from the oauth2
  shortkit (shorts/_v3/kit_src), scaffold.py (block-span scaffold per short:
  vertical preview page, project.meta 1080x1920, narration cut -3 dB,
  materials.json with the master block's beats/captions/elements),
  run_short.py (tsc -> build -> preview -> probe-dur -> render-from-dev ->
  frame-0 thumb -> qa), qa_short.py (spec + duration==span + peak -3 dB +
  405x720 OCR legibility (every body token >= 11 px at 405w) + edge bleed),
  push_short.py, BRIEF.md (authoring brief for subagents).
- 10 shorts live (5 per video), ids in shorts/upload-results-v4.json:
  gql-01-cold 5UNtFHv4m8A, gql-02-hidden H1bgZTFHhts, gql-03-private -nd8cR_S18M,
  gql-04-csrf mbEb88f7VqA, gql-05-fix NThY1IxPpoY;
  host-01-cold kS0DhBgSqWg, host-02-poison TriO5xZ6h94, host-03-bypass YoAK2b-HCao,
  host-04-ssrf 3XQ23oH_HIs, host-05-check i2lld1iNzK0. All public + processed.
- Scenes authored by 3 subagents from the BRIEF + reference scene
  (shorts/gql-01-cold/src/scenes/gql-01-cold.tsx); shot D ledgers sum exactly
  to the master block span; captions verbatim from the master cues.
- Gotchas: YouTube rejects descriptions containing '<'/'>' (host-04 first push
  400 invalidDescription); export the gog token fresh before each push batch.

## Next
- webllm build (TTS audio ready in scene-compiler-webllm/kaggle-tts/batch-out;
  stage plan not yet authored), then the 6 remaining scripts (clickjacking next).
