# IDOR Explained — Visual Direction

IDOR Explained is a three-minute security explainer built as a diegetic mini-world:
a hotel coat check that morphs into a bank web app, then into a request-flow
diagram, then back to the coat check for the verdict. Every frame uses the shared
house system (near-black `#0A0D0B` canvas, flat panels, mint structure, amber for
the acted-upon ID, coral for danger) so it sits beside bof1 / ret2libc / sqli /
sha as one series.

## Surface

This is a **Decide/Learn** explainer rendered as simulated product UI. The
composition is a stage, not a dashboard: one causal action dominates at a time,
with ambient motion (pulses, blinks, sweeps) keeping every frame alive between
causal beats. No hero, no feature grid, no glassmorphism, no transparency, no
rounded corners.

## Tokens

- Canvas `#0A0D0B`; panel `#111713`; raised `#17201A`; rule/grid `#26332B`
- Mint `#8CCB9A` — structure, arrows, valid flow, "you are logged in"
- Soft mint `#B3D8C2` — data objects (invoices, files), neutral glyphs
- Amber `#D8BE73` — the ID under action (`1042` → `1043`), vulnerable params
- Coral `#F0786E` — danger: broken padlock, 403, DENIED stamp, exfiltration
- Muted `#9EA8A0` — annotations, labels, cobwebs; ink `#F1F3EE` — primary text
- Font: JetBrainsMono Nerd Font everywhere (Font Awesome glyphs via PUA codepoints)
- Panels: flat fills, 2px rule strokes, square corners, opaque

## Motion discipline

- House rhythm: a visible motion beat every 2–4 s; ambient pulse on idle elements
- Camera: stage-level moves (push/track/drop) via `cameraTravel`; zoom-ins land on
  the exact token being discussed (ticket number, URL id, UUID)
- Packets glow soft mint; when an ID is tampered with, the packet label flips amber
- One transition language: hard cuts with a 6px "snap" flash line for scene turns
- Captions ride a fixed bottom rail (ink text on panel, mint tick) — burned-in VO

## Do / Don't

- Do simulate real GUIs: browser chrome, JSON bodies, code editors with syntax
  tint, database rows, a bouncer's clipboard — drawn as flat UI, never abstract boxes
- Don't invent data: URLs, UUIDs and payloads are exactly the script's values
- Don't decorate: every glyph/icon earns its place (Font Awesome, no emoji)
