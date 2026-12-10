# STORYBOARD — CORS & SSRF Explained (script.md, ~8:00)

Scene map (script section → shots). Durations are audio-driven: retime.py
rewrites `D` in each scene from kaggle-tts durations.json (speech + 0.3 gap,
min 1.5s). Segment ids = kaggle-tts/manifest/segments.json.

| # | scene | shot | visual | VO seg |
|---|-------|------|--------|--------|
| 0 | 01-hook | title | End-card-style title: CORS & SSRF / The Bouncer & The Inside Job; series tag | — |
| 1 | 01-hook | split | Split screen: browser bouncer checking IDs (left) vs cloud vault handing keys through a mail slot (right); CORS / SSRF labels stamp in | 001 |
| 2 | 01-hook | origin | Browser loads mybank.com; packets index.html + app.js + golden Set-Cookie key drop into cookie jar; URL explodes into scheme/host/port blocks, path fades gray | 002 |
| 3 | 02-cors | trap | Two tabs: mybank.com (padlock) vs free-prizes.evil (skull); fetch() code types itself; red packet → 200 OK balance; SOP shield slams down and vaporizes data | 003 |
| 4 | 02-cors | slip | SOP wall slides open a glass window; app.company.com → api.company.com; green Access-Control-Allow-Origin stamp; bouncer nods, JSON passes | 004 |
| 5 | 02-cors | quiz1 | Screen dims; radial 5s timer; question card shop.com/cart → :8443; options A/B/C; answer C snaps highlighted with verdict | 005 |
| 6 | 03-lanes | lanes | Three-lane highway in browser engine: img/script (execute-only padlock), modules/fonts/canvas (CORS gate), fetch (full inspection booth) | 006 |
| 7 | 03-lanes | preflight | Flowchart fork: simple GET/POST direct arrow vs DELETE preflight — amber OPTIONS scout with request headers, 204 reply with allow-methods, then real DELETE launches | 007 |
| 8 | 04-quiz2 | configs | Two server configs side by side (wildcard* vs reflected origin, both credentials:true); 5s countdown; Config B lights up as the hole | 008 |
| 9 | 05-ssrf | leave | Camera pulls out of browser, crosses public internet, through orange firewall ring, into VPC 10.0.0.0/16 with three locked boxes (web app, 127.0.0.1:8080 admin, 169.254.169.254 metadata) | 009 |
| 10 | 05-ssrf | heist | Profile UI "Import Avatar from URL"; normal cdn.photos.com/cat.png flow; then proxy intercept swaps JSON url to metadata IP; server fetches keys, pipes them back to attacker; Capital One 2019 stamp | 010 |
| 11 | 05-ssrf | blind | Rapid cards: blind SSRF 200-OK stopwatch port scan; file:///etc/passwd; bypass morphs 127.0.0.1 → 2130706433 → evil.com 302 redirect | 011 |
| 12 | 06-endgame | quiz3 | Blocklist code panel + 5s countdown; two answers animate: 302 redirect arrow bending past the check; decimal IP morph | 012 |
| 13 | 06-endgame | table | Cheat-sheet comparison table CORS vs SSRF (who is tricked / enforced by / primary risk / core defense) builds row by row | 013 |
| 14 | 06-endgame | outro | Return of opening split: bouncer now holds a laminated allowlist, mail slot has a steel iris valve; end card | 014 |
