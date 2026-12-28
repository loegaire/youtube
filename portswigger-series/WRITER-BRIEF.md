# Writer brief — PortSwigger explainer series (read this + the reference scripts before writing)

You write ONE explainer script per invocation. Output: `scripts/<topic-slug>/script.md`.

## Reference scripts (house style — read at least two before writing)
- portswigger-series/scripts/host-header/script.md (newest, gate-run 2026-12-08 — match its SOURCES block + gate-notes discipline exactly)
- portswigger-series/scripts/csrf/script.md and portswigger-series/scripts/file-upload/script.md (both passed every 2026-12 gate incl. qa_coverage + focus sync)
- Older published siblings (ssti, dom, jwt, idor, xxe) were archived in git commit 4aaa3f0 of the youtube repo — `git show 4aaa3f0:<path>` if needed.

## Format (non-negotiable — the build agents parse this)
- `## Production notes` header: runtime target 8:00–9:00, visual style, layout zones (FULL, L/R SPLIT, LOWER THIRD, QUIZ CARD), one recurring diagram asset that is built once and re-highlighted across parts.
- One `## Part N — title (start–end)` section per part, each containing scene blocks:
  `**[m:ss–m:ss] ZONE — name**` followed by VISUAL, DIRECTION, DIALOGUE lines.
- DIALOGUE is spoken narration — plain sentences, no stage directions inside.
- 2–3 QUIZ CARD scenes with a question, 3 numbered options, a 5–7 s hold, and the reveal.
- End with a recap part. Include one real CTF/lab walkthrough segment where PortSwigger has a fitting lab.

## Quality gates (your script is rejected without these)
1. **Accuracy** — mechanisms, payload syntax, and mitigations must match PortSwigger Web Security Academy's own material for that topic. No invented CVE numbers, no wrong defaults.
2. **Real-life impact** — at least one named real-world incident or breach class per video (verifiable, mainstream), stated concretely (what was lost, how much, how the flaw enabled it).
3. **Intuitive explanations** — every mechanism gets a plain-language analogy a non-expert follows; jargon is defined the first time it appears.
4. **Storytelling** — cold-open hook (a concrete consequence, not a definition), rising mechanism story, payoff exploitation, verification checklist the viewer can apply, fix, recap. No listicle voice.
5. **Buildability** — visual directions must be implementable in Motion Canvas: flat vector diagrams, code/terminal windows, split-screens, progress bars, quiz cards. No live-action, no camera moves a canvas can't do.
6. **TTS-friendly dialogue** — expand contractions sparingly (house reads contracted text fine) but NEVER use em-dashes in DIALOGUE (use commas), spell out numbers where ambiguity hurts ("two thousand two", "port eight zero"), avoid tongue-twisters.

## House constants
- Dark theme; palette owned by the video (visual designer owns styling — do NOT put color codes in the script).
- Series voice: direct, technical, zero hype. The viewer is a developer or junior pentester.
- Do not copy PortSwigger text verbatim; explain in your own words. Reference labs by name ("the SQL injection UNION attack lab") not by URL.

## Beat-density requirement (2026-12 standard, hard)
Videos are rendered with MANY visual beats (the 4-5 per 10s figure is a rough
guide - agent judgment by content; never overwhelming). The scene compiler
splits your DIALOGUE into ~2-2.5s beats and renders each with real on-screen
material. Every sentence should carry at least one concrete renderable entity
(a year, a product name, a CVE id, a number, a file path, a command, a
person/company). Abstract narration with nothing to show ("this is dangerous",
"attackers use various techniques") gets flagged - prefer named specifics.
