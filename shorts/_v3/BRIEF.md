# Vertical Shorts authoring brief (scene-compiler masters, v3)

You author ONE file per short: `shorts/<name>/src/scenes/<name>.tsx` (currently a
placeholder). Everything else in the short dir is already scaffolded and is
READ-ONLY for you (project.ts, span.json, narration-cut.wav, materials.json,
components/, scripts/). Do NOT run renders, Do NOT start dev/preview servers.

## What you are making

A 1080x1920 (9:16) YouTube Short cut from a block of a scene-compiler master
(already-published long-form explainer). The audio is the master narration cut
at the block span; the burned captions come from the master captions; the
visual is DESIGNED FOR VERTICAL — big cards, big type, 2-5 elements per shot,
no pillarbox, no cropped landscape frames.

## Read these first

1. `shorts/<name>/materials.json` — the truth for this short:
   - `dur`, `start`, `block_title`, `block_context`
   - `captions`: [{t0,t1,text}] in seconds RELATIVE to the short start (verbatim
     narration captions; the audio cut matches them)
   - `beats`: [{id,t0,t1,cap,el,reveal,focusEl,focus,kind,shot}] relative times
     (the master's beat rhythm, one reveal per beat)
   - `elements`: the master's staged data for this block (JSON: titles, rows,
     lines, labels, cta, blurb...) — mine it for accurate facts and wording.
2. `shorts/gql-01-cold/src/scenes/gql-01-cold.tsx` — the REFERENCE short.
   Copy its architecture exactly: `clock` signal, `CaptionRail`, one `world`
   Node ref per shot (JSX `opacity={0}`), `ShotRunner(cap, clock, D, CAPS)`,
   one `yield* shots.run(id, body, world(), )` per shot with `pacer(clock, D[id])`.
3. Kit API (`src/components/`, import everything from `"../components"`):
   - `VCard({x,y,w,h,title,tone,lines:[{t,c}],fs,titleFs, opacity})` — card with
     a title strip and mono body lines. Put `opacity={0}` on every VCard you
     reveal later.
   - `Stamp({y,text,color,size,rotate})` — rotated outlined verdict stamp; it
     starts at opacity 0 (fade it in with `.opacity(1, d)` + optional scale).
   - `ShortHeader({text})` — the topic tag at the top (y=-838).
   - `FlowArrow({y,color})` — down arrow between stacked cards.
   - `CheckItem`, `QuizPanelV`, `QuizOptV`, `RingV`, `VerdictBadge`, `Chip`
     (pass `size`: >= 30), `Callout` (pass `size`: >= 30), `Banner` (HARDCODES
     fontSize 24 -> DO NOT USE), `ChecklistRow`, `CodeEditor`, `TerminalWindow`,
     `Browser`, `ServerChassis` (kit.tsx; check their font sizes before use —
     anything < 30 px is forbidden in your scene).
   - Colours: `C.canvas, C.panel, C.raised, C.rule, C.mint, C.mintSoft, C.amber,
     C.coral, C.ink, C.muted, C.dim, C.data, C.safe, C.flaw`; font `MONO`.
   - Motion helpers: `all, createRef, createSignal, easeOutCubic, easeOutBack,
     waitFor` from `@motion-canvas/core`; `Node, Rect, Txt, Line, makeScene2D`
     from `@motion-canvas/2d`.

## Hard rules (the QA gate fails you if broken)

1. Root: `<Rect width={1080} height={1920} fill={C.canvas} />`,
   `<ShortHeader text="TOPIC · TAG" />`, `<Node ref={stage} />`, `{cap}`.
2. Canvas is centre-origin: x in ±540, y in ±960.
   - Header zone: y ≈ -838 (content must start below -780).
   - Caption rail occupies y 630..870 — NO content may have its centre above
     y = +520, and no element's bottom edge may pass y = +560.
   - Focal content band: y in [-760, +520].
3. Every visible body text must be >= 30 px at 1080 wide (QA OCRs the 405x720
   downscale and fails any token < 11 px there): VCard `fs >= 32`,
   `titleFs >= 30`, Stamp `size >= 36`. Never use a kit default that is < 30
   (Chip default 20, Callout default 18, Banner 24).
4. Text must fit: mono char width ≈ 0.604 * fs. Card inner width = w - 80.
   Max chars per line for w=1020: fs 33 -> 47, fs 36 -> 43, fs 40 -> 38.
   VCard height: `h >= (title ? 54 : 0) + lines.length * (fs + 14) + 36`.
   Keep VCard w <= 1020 and all x = 0 (cards stacked vertically).
5. Timing contract: `D: Record<string, number>` has 3-5 shots; `sum(D)` MUST
   equal `span.json`'s `dur` (to the millisecond). Build shot boundaries on
   caption-cue boundaries: a shot's D = (end of its last cue) - (start of its
   first cue); the LAST shot absorbs the remaining tail so the total is exact
   (e.g. cue ends at 30.735 but dur 30.917 -> last D += 0.182).
   `CAPS[id]` = that shot's caption text, verbatim from materials.captions
   (join the cues inside the shot with a space). The rail chunks long text
   itself (96 chars/cue, <= 3 lines of 35). Never paraphrase away a fact;
   you MAY drop filler words only if a single cue would exceed ~180 chars.
6. Reveal contract: JSX worlds start `opacity={0}`; inside the body:
   ```ts
   const p = pacer(clock, D["1"]);
   yield* w1().opacity(1, 0.3, easeOutCubic);
   const k = w1().children() as Node[];
   yield* p.at(0.04);
   yield* k[0].opacity(1, 0.3, easeOutCubic);
   yield* p.at(0.3);
   yield* k[1].opacity(1, 0.3, easeOutCubic);
   ...
   yield* p.end();
   ```
   `p.at(f)` waits until fraction f of the shot's budget (D - 1.0 s) has
   elapsed; `p.end()` fills the rest. Children must be in reveal order, each
   starting at opacity 0 (`opacity={0}` prop on VCard; Stamp is 0 by
   construction; plain Node/Txt need `opacity={0}`).
7. Style: flat dark house palette, square corners, mono type, no images, no
   emoji. Use `·` for separators. One idea per shot; the stamp states the
   punchline/verdict of the shot. Cards that show code/JSON use `c: C.data`
   (soft mint), attacker input `C.flaw`/`C.coral`, positive result `C.safe`.
8. Content: every claim/number/name/slug must come from materials.json (beats,
   elements, captions). Do not invent CVEs, versions or numbers.

## Checking your work

Run `cd shorts/<name> && npx tsc --noEmit` — it MUST pass (strict TS). You may
also run `npm run build` (takes ~2 s) to catch runtime-ish import errors. Do not
start any server or render.

Report back: for each short you authored — the shot list (id, D, what is shown),
and the tsc/build status. Keep the report short.
