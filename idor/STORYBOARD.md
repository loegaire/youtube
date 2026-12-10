# STORYBOARD — IDOR Explained (script.md, ~3:00)

Scene map (script scene → shots). Durations are audio-driven: retime.py rewrites
`D` in each scene from kaggle-tts durations.json (speech + 0.3 gap, min 1.5s).

| # | scene | shot | visual | VO text (manifest text is TTS-normalized) |
|---|-------|------|--------|--------------------------------------------|
| 0 | 01-hook | title | End-card-style title: IDOR / The Simplest Bug That Breaks the Web; series tag | — |
| 1 | 01-hook | coat-check | Hotel coat check: booth, hook rail #1042 red jacket (Alice), #1043 briefcase. Bob crosses 2→3 on ticket, attendant hands briefcase | Imagine walking up to a coat check… |
| 2 | 01-hook | browser | Ticket snaps into browser URL bar; 1042→1043 typed; green flash; private invoice loads; IDOR title reveal | In the real world, that's absurd… |
| 3 | 02-ingredients | owasp | OWASP Top 10 stack, A01 Broken Access Control highlighted, IDOR badge inside | IDOR sits right inside the number-one category… |
| 4 | 02-ingredients | object | Ingredient 1: OBJECT block (invoice/profile/db-row icons) | Every IDOR vulnerability is built from just three ingredients… |
| 5 | 02-ingredients | reference | Ingredient 2: REFERENCE block (glowing id=1042 tag) | Second, a direct reference to that object… |
| 6 | 02-ingredients | vault | Ingredient 3: MISSING AUTHORIZATION (broken padlock, red). Blocks snap → shockwave → DATABASE vault unlocks | And third, a missing authorization check… |
| 7 | 03-authz | diagram | User(Alice,101) → Web Server → Database diagram builds in | Here is where developers get tripped up… |
| 8 | 03-authz | happy | GET /api/invoices/1042 + cookie packet; AUTHENTICATION bouncer ✓; invoice returns | When Alice logs in and requests her invoice… |
| 9 | 03-authz | attack | Packet retargets 1043; bouncer ✓ again; empty cobwebbed AUTHORIZATION podium bypassed; Bob's invoice delivered | When Alice changes 1042 to 1043… |
| 10 | 03-authz | scrape | Second-question card; then scripted scan 1→100000 packets; DB rows exfiltrate to attacker | Because the server never asks the second question… |
| 11 | 04-hiding | surfaces | URL splits to 3 panels: JSON body, file path, UUID URL; vulnerable params pulse amber | IDOR doesn't just live in URLs… |
| 12 | 04-hiding | shield | UUID panel zoom; "HARD TO GUESS" shield deflects random guesses | A common misconception… |
| 13 | 04-hiding | leak | Leak pipe (shared link/referrer/log) drips glowing UUID; server hands object over anyway | UUIDs are great defense-in-depth… |
| 14 | 05-fix | code | Split code: vulnerable (coral tint) vs secure (mint tint) Python | The real fix is simple… |
| 15 | 05-fix | verify | Scene-3 diagram returns; cobwebs vanish; firewall gate builds above podium | Never trust an ID coming from the client… |
| 16 | 05-fix | gate | #1043 packet hits gate → 403 FORBIDDEN stamp bounce-back; scoped query highlight | Even better, scope your database queries… |
| 17 | 06-outro | denied | Coat check callback: attendant checks badge vs name tag, shakes head, DENIED stamp | Use random IDs to make guessing harder… |
| 18 | 06-outro | end | End card: Authenticate the User. Authorize the Object. | — |
