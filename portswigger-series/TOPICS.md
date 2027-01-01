# PortSwigger series — production queue

## Covered (verified against the channel's uploads, Thjinh, 2026-12-05)
- IDOR/access control, XSS (long + shorts), HTTP request smuggling (long + shorts), SSTI (+shorts),
  XXE (+shorts), DOM-based (+shorts), JWT (2 longs + shorts), CORS (2 longs + shorts), SSRF (long + shorts),
  SQLi ("Why classic web login fails at scale" — uploaded 3x, duplicates to clean) — 10 topics live
- Older pwn lane (ROP, shellcode, UAF, ASLR/canary, integer, ret2libc, AES, SHA) — separate series

## Duplicate cleanup (pending user confirm — destructive)
- "Why classic web login fails at scale": XN-M61PFdpY, qe20vlrz1-I, 2Ua0UODgmss (same title, 2026-12-02) — verify identical, delete 2

## Queue (21 topics; scripts → gate → pi build w/ resource guards → push)
| # | Topic | Labs | Status |
|---|-------|------|--------|
| 1 | Authentication | 14 | COMPLETE (master rFC3YLAZqPU + 5 shorts live 2026-12-06) |
| 2 | Web cache poisoning | 13 | MASTER LIVE (20EhNOMjXL8, pushed 2026-12-05; pre-shorts-rule build, no shorts lane) |
| 3 | Insecure deserialization | 10 | COMPLETE (master 4Ruj1rQoGOg + 5 v2 shorts live 2026-12-06) |
| 4 | Business logic vulnerabilities | 11 | COMPLETE (master 6yE8hUb8GAA + 5 v2 shorts live 2026-12-06) |
| 5 | Prototype pollution | 10 | COMPLETE (master Fukxhk01m6A + 5 v2 shorts live 2026-12-06) |
| 6 | OAuth authentication | 6 | COMPLETE v3.1 (focus-synced: all 261 beats word-timestamp focused, camera-transform cue fix, 73/73 coverage, full-beat visual audit clean; bcggxOiZUxs live 2026-12-08; shorts lane pending) |
| 7 | OS command injection | 5 | COMPLETE (master JiHHHsZ3gIA + 5 v2 shorts live 2026-12-06) |
| 8 | Path traversal | 6 | COMPLETE v3.1 (focus-synced: 261/261 beats word-timestamp focused, 118/118 coverage, camera cue fix; Z-eExIcBBvc live 2026-12-09; shorts lane pending) |
| 9 | File upload vulnerabilities | 7 | COMPLETE v3.2 chunky-paced (159 beats @0.286/s, 16 documented silent holds, 555.201 s; focus-sync 109 MATCH/0 MISMATCH, coverage 90/90, verify_master PASS; master A0rBwjNzksA live 2026-12-09; shorts lane pending) |
| 10 | Race conditions | 6 | COMPLETE v3 (compiler race build: 264 beats/0.480 per s, 51 components, 74/74 coverage; master Rrk9UnmshL0 live 2026-12-08; shorts lane pending) |
| 11 | GraphQL API vulnerabilities | 5 | COMPLETE 2026-12-31: master LIVE youtu.be/EYnMC7kBbfw (v14; verify PASS, focus audit 190 MATCH/0 MISMATCH/84 NO-FOCUS PASS, qa_coverage 93/93 PASS, phone clean; audit tool fixed — ffmpeg select needed -fps_mode passthrough; focus re-point 87->0). SHORTS LIVE 2026-01-01: 5 verticals (cold/hidden-endpoint/private-fields/csrf/fix) via shorts/_v3 lane; ids in shorts/upload-results-v4.json |
| 12 | CSRF | 12 | COMPLETE v3.2 chunky-paced (151 beats/151 scenes, 17 blocks; player duration frame-exact 31682 fr after counter-budget fix in components/core.tsx; verify_master PASS — sync +0.000 s, 149/150 seams +0.00, one detector artifact at 92.72 s; qa_coverage 79/79; phone clean; focus audit 74 MATCH / 0 MISMATCH / 77 NO-FOCUS; Rjn4gbEsTHw live 2026-12-09; captions insert blocked by token scope; shorts lane pending) |
| 13 | HTTP Host header attacks | 7 | COMPLETE 2026-12-31: master LIVE youtu.be/uKd3R8wWzNI (verify PASS, focus pace audit 126 MATCH/0 MISMATCH/28 NO-FOCUS PASS, qa_coverage 90/90 PASS, phone clean; backdrop context line bumped to 40px, 5 blocks rewritten <=72 chars). SHORTS LIVE 2026-01-01: 5 verticals (cold/poisoning/bypass/ssrf/checklist) via shorts/_v3 lane; ids in shorts/upload-results-v4.json |
| 14 | Web LLM attacks | 8 | SCRIPT APPROVED 2026-12-28 (8 labs, not 7 — writer verified against all-labs + sitemap; est 8:31); TTS/build queued |
| 15 | NoSQL injection | 4 | SCRIPT APPROVED 2026-12-28 (est 8:56 after 5 dialogue trims for the 8:00-9:00 span gate); TTS/build queued |
| 16 | API testing | 5 | SCRIPT APPROVED 2026-12-28 (Hermes-trimmed to 8:59; agy quota dead, Hermes-authored gate loop); TTS/build queued |
| 17 | Clickjacking | 5 | queued |
| 18 | Web cache deception | 5 | queued |
| 19 | WebSockets / cross-site WS hijacking | 3 | queued |
| 20 | Information disclosure | 5 | queued |
| 21 | MCP server vulnerabilities | 6 | queued |

## Flow per topic
1. agy writes `scripts/<topic>/script.md` (WRITER-BRIEF.md + house scripts as references)
2. Hermes quality gate → approved / fix loop
3. pi agent builds full deck (scenes, Kaggle TTS, retime, QA, render, shorts lane)
   - RESOURCE GUARDS (box is tight): one render at a time via
     `flock /home/thinh/proj/youtube/.render.lock -c 'node scripts/render-from-dev.mjs ...'`;
     one Kaggle TTS batch at a time via `flock /home/thinh/proj/youtube/.kaggle.lock -c '...'`;
     per-agent preview port 9020+; multiple agents may author/QA concurrently, NEVER two renders or two TTS batches
4. Hermes verifies (verify_master.py + encode QA + shorts QA) → pushes master + shorts via gog token (tqt27)
