# CORS & SSRF Explained — Visual Direction

"The Bouncer & The Inside Job" is an eight-minute security explainer built as a
diegetic mini-world in two halves: the browser as a velvet-rope club with a
paranoid bouncer (CORS / SOP), then the server side as a vault with no bouncer
at all (SSRF). The camera physically leaves the browser mid-video — flies
across the public internet, through a firewall ring, into a private VPC — and
that flight is the pivot of the whole piece. Every frame uses the shared house
system (near-black `#0A0D0B` canvas, flat panels, mint structure, amber for the
acted-upon token, coral for danger) so it sits beside bof1 / ret2libc / sqli /
sha / idor as one series.

## Surface

**Decide/Learn** explainer rendered as simulated product UI: browser chrome
with tabs and devtools-style header overlays, request packets, a code editor,
a profile-settings importer form, AWS-style metadata JSON. One causal action
dominates at a time; ambient motion (packet pulses, caret blinks, timer rings)
keeps frames alive between beats. No hero, no feature grid, no glassmorphism,
no transparency, no rounded corners.

## Tokens

- Canvas `#0A0D0B`; panel `#111713`; raised `#17201A`; rule/grid `#26332B`
- Mint `#8CCB9A` — structure, arrows, allowed flow, the bouncer's verdicts
- Soft mint `#B3D8C2` — data objects (packets, JSON bodies, files)
- Amber `#D8BE73` — the token under action: origin tuples, ports, cookies,
  the `OPTIONS` preflight scout, blocked URLs
- Coral `#F0786E` — danger: evil tabs, blocked responses, exploits, breaches
- Muted `#9EA8A0` — annotations, header names, cobwebs; ink `#F1F3EE` — text
- Font: JetBrainsMono Nerd Font everywhere (Font Awesome glyphs via PUA)
- Panels: flat fills, 2px rule strokes, square corners, opaque

## Motion discipline

- House rhythm: a visible motion beat every 2–4 s; ambient pulse on idle nodes
- Camera: stage-level moves via `cameraTravel`; zooms land on the exact token
  being discussed (origin tuple, header line, metadata IP)
- Packets glow soft mint; exploit packets flip coral; the SOP shield slams
  down as one hard beat
- One transition language: hard cuts with a 6px "snap" flash line for scene
  turns; quiz shots open with a screen dim + radial countdown
- Captions ride a fixed bottom rail (ink text on panel, mint tick) — burned-in VO

## Do / Don't

- Do simulate real GUIs: browser tabs, HTTP request/response overlays with
  real header names, a profile-settings "Import Avatar from URL" form, JSON
  responses — drawn as flat UI, never abstract boxes and arrows
- Don't invent data: origins, ports, IPs and header values are exactly the
  script's values (`mybank.com`, `free-prizes.evil`, `:8443`,
  `169.254.169.254`, `2130706433`, `file:///etc/passwd`)
- Don't decorate: every glyph/icon earns its place (Font Awesome, no emoji)
