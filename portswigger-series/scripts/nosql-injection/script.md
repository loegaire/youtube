<!--
SOURCES (all fetched 2026-12-28; every CVE, date, version, lab name and mechanic below traces to one of these)
1. https://portswigger.net/web-security/nosql-injection
   - Two classes: syntax injection and operator injection; MongoDB operators ($where, $ne, $in, $regex);
     syntax fuzz string ('"`{\r;$Foo}\n$Foo \xYZ\u0000), quote break/repair (' vs \'+'), boolean tests
     (' && 0 && 'x vs ' && 1 && 'x), override ('||'1'=='1 or '%00), accidental data-loss warning on
     update/delete; operator injection in JSON bodies and URL bracket params (username[$ne]=invalid) plus
     GET/POST-to-JSON conversion; $where JS exfil (this.password[0], match(), length, Object.keys(this)[i]);
     $regex blind exfil (^a.*); timing-based $where sleep(5000); defenses (input validation with allowlist
     of accepted characters, parameterized queries, allowlist of accepted keys).
2. https://portswigger.net/web-security/nosql-injection/nosql-databases
   - NoSQL stores data outside relational tables; diverse query languages (JSON, BSON, XML, custom APIs)
     instead of universal SQL; document stores vs wide-column vs graph databases.
3. https://portswigger.net/web-security/all-topics ("nosql-injection" card) and
   https://portswigger.net/web-security/all-labs (#nosql-injection lists 4 widget-lab-id entries) and
   https://portswigger.net/sitemap.xml (4 lab URLs under /web-security/nosql-injection/, matching TOPICS.md "4 Labs").
4. Lab pages (PortSwigger Web Security Academy), fetched individually for exact titles and solution steps:
   - /web-security/nosql-injection/lab-nosql-injection-detection ("Lab: Detecting NoSQL injection")
   - /web-security/nosql-injection/lab-nosql-injection-bypass-authentication ("Lab: Exploiting NoSQL operator injection to bypass authentication")
   - /web-security/nosql-injection/lab-nosql-injection-extract-data ("Lab: Exploiting NoSQL injection to extract data")
   - /web-security/nosql-injection/lab-nosql-injection-extract-unknown-fields ("Lab: Exploiting NoSQL operator injection to extract unknown fields")
5. NVD API v2, CVE-2021-22911 (published 27 May 2021): Rocket.Chat server 3.11, 3.12, and 3.13
   unauthenticated NoSQL injection leading to RCE; fixed in 3.13.2, 3.12.4, 3.11.4; CVSS 3.1 base 9.8.
   https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2021-22911
6. SonarSource Research, Paul Gerste, "NoSQL Injections in Rocket.Chat 3.12.1: How A Small Leak Grounds A Rocket",
   published 18 May 2021: >12 million users, >800,000 server instances; Flaw 1 getPasswordPolicy
   Users.findOne({'services.password.reset.token': params.token}) exploited with {$regex: '^A'} oracle;
   Flaw 2 users.list blocklist bypassed with $where throwing this.secret to leak admin hash + 2FA secret,
   chained to Integrations webhook Node vm escape via child_process exec().
   https://www.sonarsource.com/blog/nosql-injections-in-rocket-chat/
7. NVD API v2, CVE-2024-53900 (published 2 December 2024) and CVE-2025-23061 (published 15 January 2025, CVSS 3.1 base 9.8):
   Mongoose before 8.8.3 improperly used $where in match (CVE-2024-53900); incomplete fix bypassed via
   nested $where inside populate() match (CVE-2025-23061), fixed in 8.9.5, 7.8.4, 6.13.6.
   https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2024-53900
   https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2025-23061
8. Mongoose API Docs: Mongoose.prototype.sanitizeFilter() and sanitizeFilter option (false by default;
   wraps nested objects containing $-prefixed keys inside $eq).
   https://mongoosejs.com/docs/api/mongoose.html
9. MongoDB Manual: $where operator, Security Checklist, and Built-In Roles — disable server-side JS with
   security.javascriptEnabled: false or --noscripting; enforce least-privilege RBAC roles; never assign __system.
   https://www.mongodb.com/docs/manual/reference/operator/query/where/
   https://www.mongodb.com/docs/manual/administration/security-checklist.md
   https://www.mongodb.com/docs/manual/reference/built-in-roles/

GATE NOTES / CAVEATS
- PortSwigger's all-topics and all-labs HTML render lab counts and difficulty badges via a client-side widget;
  the 4-lab count is confirmed by matching the 4 widget-lab-id entries under #nosql-injection in all-labs against
  the 4 lab URLs in PortSwigger's sitemap.xml and the 4 fetched lab pages. Lab difficulty labels are not printed
  on the static lab cards to avoid unverified metadata.
- Exact lab reset-token field names in "Exploiting NoSQL operator injection to extract unknown fields" are
  per-instance; stage visuals use a placeholder field name like resetToken.
- Rocket.Chat user/instance counts (>12M users, >800,000 instances) come directly from the SonarSource May 2021
  research post; the NVD CVSS 9.8 score for CVE-2021-22911 and CVE-2025-23061 is used in visual cards only.
-->

# NoSQL Injection — Explainer Video Script

## Production notes

- **Runtime target:** 8:45 (within 8:00–9:00 target; ~1,260 spoken words at ~144 wpm overall including two 6-second quiz holds).
- **Visual style:** Dark theme (palette and styling owned by the visual designer — no color codes in the script); 2D flat vector diagrams, raw JSON and URL-encoded HTTP request/response inspectors, Burp Repeater and Intruder tables, MongoDB collection document cards, timing bars, and full-frame quiz cards. All directions are structural and motion-based.
- **Layout zones:**
  - `FULL`: full-frame vector diagram, real-world disclosure columns, verification checklist, or recap.
  - `L/R SPLIT`: left panel holds the browser UI, raw HTTP request, or probe list; right panel holds the parsed query object, MongoDB collection view, Intruder results, or server response.
  - `LOWER THIRD`: concise invariant, boundary rule, or warning pinned along the bottom strip over the main canvas.
  - `QUIZ CARD`: full-frame multiple-choice card with a question, 3 numbered options, a 6-second hold, and the reveal.
- **Recurring diagram asset:** **The Document Filter** (`[Client Input] -> [Request Parser] -> [Query Object / $where] -> [MongoDB Engine] -> [Response]`), constructed once in Part 1 and re-highlighted across Parts 2, 3, 4, 5, and 6 to pinpoint where syntax breaks, operators inject, `$where` executes JavaScript, and type validation locks the boundary.
- **PortSwigger lab walkthrough:** *Exploiting NoSQL operator injection to bypass authentication* (with concrete Repeater and Intruder steps across all four labs in the PortSwigger Web Security Academy NoSQL injection track).

## Part 1 — Cold open, real-world impact, and JSON queries vs SQL (0:00–1:58)

**[0:00–0:26] FULL — Cold open: logging in as administrator without a password**
VISUAL: A centered `POST /login` JSON request card reads `Content-Type: application/json` and `{"username":{"$regex":"admin.*"},"password":{"$ne":""}}`. An arrow feeds the JSON straight into a MongoDB `users` collection document `{ _id: 1, username: "administrator", password: "..." }`. The response pane flashes `HTTP/1.1 302 Found`, `Location: /my-account?id=administrator`, then cuts to `Signed in as: administrator`.
DIRECTION: Hold 1.5 seconds on the JSON body, pulse `$regex` and `$ne` as the arrow highlights the `administrator` document, then snap to the redirect and account banner.
DIALOGUE: "Here is a login endpoint backed by MongoDB. Instead of typing a password, an attacker sends JSON with dollar regex set to admin dot star and dollar n e set to an empty string. No single quotes, no SQL keywords, and no hash cracked, yet the server signs right into administrator. That bug is NoSQL injection, and it exploits how document databases read objects instead of flat text."

**[0:26–1:10] FULL — Real-world impact: Rocket.Chat and Mongoose**
VISUAL: Two side-by-side timeline columns. Left column (`May 2021`): `SonarSource` `CVE-2021-22911` `Rocket.Chat 3.12.1`, stats `12M+ users | 800,000+ instances`, two stacked cards: `1. getPasswordPolicy -> {$regex: "^A"} token leak` and `2. users.list -> $where throw this.secret -> admin 2FA + hash -> webhook vm escape RCE`, badge `Fixed in 3.13.2, 3.12.4, 3.11.4`. Right column (`Dec 2024 – Jan 2025`): `Mongoose ODM`, `CVE-2024-53900` (`$where` in `match`), arrow to `CVE-2025-23061` (`nested $where in populate().match`), badge `Fixed in 8.9.5, 7.8.4, 6.13.6`.
DIRECTION: Reveal the Rocket.Chat column top to bottom as the narration traces the two-step chain to RCE, then slide in the Mongoose column showing the incomplete 2024 patch bypassed in January 2025.
DIALOGUE: "In May two thousand twenty-one, SonarSource published CVE two thousand twenty-one, twenty-two nine eleven in Rocket.Chat three point twelve point one, deployed across eight hundred thousand instances. First, getPasswordPolicy accepted a dollar regex object to leak a user's reset token one character at a time. Second, a blocklist on users dot list missed dollar where, letting an attacker throw admin secrets inside an error and escape Node's vm module for remote code execution. And in late two thousand twenty-four, the Mongoose O D M library shipped the same dollar where flaw, its first patch bypassed within weeks and fully fixed in January two thousand twenty-five."

**[1:10–1:42] L/R SPLIT — Building The Document Filter vs the SQL Query Pipeline**
VISUAL: Across the top rail, five connected nodes assemble `The Document Filter`: `[Client Input] -> [Request Parser] -> [Query Object / $where] -> [MongoDB Engine] -> [Response]`. Left panel displays a miniature ghost card labeled `SQLi Video: "Why classic web login fails at scale"` showing `[SQL Table Rows]` and a flat concatenated string. Right panel shows a MongoDB `users` collection holding semi-structured JSON documents (`_id`, `username`, `role`, optional `resetToken`) queried by `{ username: "wiener", password: "peter" }`.
DIRECTION: Draw the five nodes left to right across the top rail; compare the flat SQL table on the left against the nested JSON document card on the right, then pulse `[Request Parser]` and `[Query Object / $where]`.
DIALOGUE: "In our SQL injection video, Why classic web login fails at scale, we saw flat SQL strings gluing text straight into table queries. NoSQL databases drop fixed tables for collections of flexible JSON documents, and each engine speaks its own query API instead of SQL. Picture a structured checklist instead of a handwritten order slip: MongoDB expects a JSON object pairing each field name with a literal string. When the parser accepts an object inside a value slot, that checklist rewrites its own rules."

**[1:42–1:58] LOWER THIRD — Types, not quotes, turn data into operators**
VISUAL: Zoom into `[Request Parser] -> [Query Object / $where]` on `The Document Filter`. Two boxes sit side by side: `"password": "peter"` labeled `type: string (literal check)` and `"password": {"$ne": ""}` labeled `type: object (query operator)`. Lower-third banner reads: `In SQL, quotes break syntax; in NoSQL, JSON objects turn data into operators`.
DIRECTION: Highlight `"peter"` as a single green-checked box, then expand `{"$ne": ""}` into a nested tree with `$ne` stamped `OPERATOR`, and slide in the lower-third banner.
DIALOGUE: "Notice the difference. In SQL, a single quote breaks out of a string literal. In MongoDB, passing an object instead of a string turns a value into a query operator, with zero string concatenation anywhere."

## Part 2 — Operator injection and the authentication bypass lab (1:58–3:46)

**[1:58–2:30] L/R SPLIT — Injecting operators via JSON bodies and URL brackets**
VISUAL: Left panel stacks two raw HTTP requests. Top: `POST /login` with `Content-Type: application/json` and `{"username":{"$ne":"invalid"},"password":"peter"}`. Bottom: `GET /login?username[$ne]=invalid&password=peter`, annotated `Express / qs parses brackets into { "$ne": "invalid" }`, plus a `Content Type Converter` arrow switching `GET` to `POST application/json`. Right panel lists four core MongoDB operators: `$ne` (`not equal`), `$in` (`matches array`), `$regex` (`pattern match`), and `$where` (`evaluates JavaScript`).
DIRECTION: Highlight the JSON object first, then illuminate `[$ne]` in the URL query string and trace its arrow into an object structure while the four operator cards slide into the right column.
DIALOGUE: "Operator injection enters through two doors. In a JSON API, you replace a string value with a nested object like dollar n e set to invalid, or dollar in with an array of admin usernames. In URL parameters, frameworks often parse bracket notation like username bracket dollar n e bracket equals invalid into the exact same object. If URL brackets fail, convert a GET or form POST into a JSON POST using Burp's Content Type Converter and test whether the server parses objects."

**[2:30–3:14] L/R SPLIT — Walkthrough: Exploiting NoSQL operator injection to bypass authentication**
VISUAL: Top strip shows `The Document Filter` with `[Query Object / $where]` lit. Left panel shows the `PortSwigger` `WEB SECURITY ACADEMY` card: `Lab: Exploiting NoSQL operator injection to bypass authentication`, credentials `wiener:peter`, above `Burp Repeater` tabs for `POST /login`. Right panel steps through four JSON payloads and server responses: 1) `{"username":{"$ne":""},"password":"peter"}` -> `302 /my-account?id=wiener`; 2) `{"username":{"$regex":"wien.*"},"password":"peter"}` -> `302`; 3) `{"username":{"$ne":""},"password":{"$ne":""}}` -> `error: unexpected number of records`; 4) `{"username":{"$regex":"admin.*"},"password":{"$ne":""}}` -> `302 /my-account?id=administrator`, ending with `LAB SOLVED`.
DIRECTION: Reveal the lab card first, then step sequentially through payloads one through four, flashing each HTTP status and message before locking onto `administrator` and stamping `LAB SOLVED`.
DIALOGUE: "Walk through PortSwigger's Exploiting NoSQL operator injection to bypass authentication lab. Sign in as wiener with password peter and send POST slash login to Repeater. First, replace wiener with dollar n e empty string: you still log in, confirming dollar n e works. Next, test dollar regex wien dot star: it logs in too. Set both username and password to dollar n e empty string, and the app complains that multiple records matched. Target the admin account directly with username dollar regex admin dot star and password dollar n e empty string, open the response in Burp's browser, and you are administrator."

**[3:14–3:46] QUIZ CARD — Quiz 1: Why SQL payloads miss a JSON MongoDB query**
VISUAL: Full-frame quiz card. Question: `A Node login route runs users.findOne({ username: req.body.username, password: req.body.password }) and accepts application/json. Which payload bypasses login as administrator?` Options: `1) {"username": "admin' OR 1=1--", "password": "x"}`, `2) {"username": {"$regex": "admin.*"}, "password": {"$ne": ""}}`, `3) {"username": "admin' UNION SELECT 1,2--", "password": "x"}`.
DIRECTION: Hold 2 seconds on the code and question, slide in options 1, 2, and 3 together, run a 6-second radial countdown timer, then dim options 1 and 3 and lock a checkmark onto option 2.
DIALOGUE: "Quick check. A Node login route passes req dot body fields straight into MongoDB findOne and accepts JSON. Which payload logs in as administrator? Take six seconds. Option two is right. Unlike the SQL payloads in our earlier video, single quotes and UNION stay harmless literal strings inside a JSON string field, while dollar regex and dollar n e execute as query operators."

## Part 3 — Syntax injection, $where JavaScript execution, and blind extraction (3:46–5:40)

**[3:46–4:24] L/R SPLIT — Syntax injection: Lab Detecting NoSQL injection**
VISUAL: Left panel shows `Lab: Detecting NoSQL injection` and `GET /filter?category=Gifts` stepping through four URL-encoded payloads: 1) `'` (`JavaScript syntax error`); 2) `Gifts'+'` (`200 OK`); 3) `Gifts' && 0 && 'x` (`0 products`) vs `Gifts' && 1 && 'x` (`Gifts returned`); 4) `Gifts'||1||'` (`unreleased products shown`, `LAB SOLVED`), plus note `Gifts'%00 -> truncates at null byte`. Right panel shows the server query rewriting from `this.category == 'Gifts' && this.released == 1` to `this.category == 'Gifts'||1||'' && this.released == 1`.
DIRECTION: Highlight each payload on the left while its exact character rewrite animates inside the `this.category` expression on the right, finishing with unreleased products appearing and `LAB SOLVED`.
DIALOGUE: "The second class is syntax injection, where user text is concatenated into a query string and evaluated as JavaScript. In PortSwigger's Detecting NoSQL injection lab, the category filter evaluates this dot category equals Gifts. Sending a single quote triggers a JavaScript syntax error, while Gifts quote plus quote clears the error. Next, test boolean control: Gifts quote and zero and quote x returns nothing, while and one returns Gifts. Finally, send Gifts quote or one or quote, or a percent zero zero null byte, to override the released check and reveal hidden products."

**[4:24–5:04] L/R SPLIT — Extracting passwords with JS: Lab Exploiting NoSQL injection to extract data**
VISUAL: Top strip shows `The Document Filter` with `[Query Object / $where]` pulsing. Left panel shows `Lab: Exploiting NoSQL injection to extract data` and `GET /user/lookup?user=wiener`. Right panel steps through three probes against `this.username == '...'`: 1) `wiener' && '1'=='2` (`Could not find user`) vs `wiener' && '1'=='1` (`wiener details`); 2) `administrator' && this.password.length < 30 || 'a'=='b` narrowing to `< 9` (`true`) vs `< 8` (`error -> length 8`); 3) Burp Intruder `Cluster bomb` payload `administrator' && this.password[§0§]=='§a§` with position 1 `0..7` and position 2 `a..z`, sorting by `Payload 1` and `Length` to spell an 8-letter password.
DIRECTION: Contrast a crossed-out `UNION SELECT` badge against the single-document `this.password` probe, animate the length narrowing from 30 down to 8, then fill the Intruder table rows to reveal the 8 characters.
DIALOGUE: "Because MongoDB has no UNION keyword to staple another collection onto the page, PortSwigger's Exploiting NoSQL injection to extract data lab pulls secrets from the current document. On slash user slash lookup, test wiener quote and one equals two against one equals one to confirm a boolean toggle. Switch to administrator and test this dot password dot length less than thirty down to nine and eight, pinning the length at eight characters. Then run Intruder Cluster Bomb with this dot password index zero through seven against letters a through z, sort by length, and read the administrator password."

**[5:04–5:40] L/R SPLIT — Blind extraction with $regex and $where timing delays**
VISUAL: Split right panel into two tracks. Top track (`Blind $regex Oracle`): `POST /login` `{"username":"admin","password":{"$regex":"^a.*"}}` next to Rocket.Chat's `Users.findOne({'services.password.reset.token':{'$regex':'^A'}})`, stepping `^a`, `^ab`, `^abc` against a boolean match indicator. Bottom track (`Timing Delay`): `{"$where": "sleep(5000)"}` and `admin'+function(x){if(x.password[0]==="a"){sleep(5000)};}(this)+'`, driving a 0.05s baseline vs 5.00s delay bar.
DIRECTION: Step the `$regex` prefix caret character by character across the top track, then reveal the bottom track and stretch the stopwatch bar cleanly to five seconds when the guess matches `a`.
DIALOGUE: "When syntax injection is blocked, dollar regex still leaks secrets character by character in JSON bodies. Send dollar regex caret a dot star, watch whether the response differs from a wrong password, and extend the prefix one letter at a time, the exact trick used on Rocket.Chat reset tokens. And if responses never differ at all, inject dollar where with sleep five thousand, or a JavaScript conditional calling sleep five thousand on a matching character, to turn response time into your oracle."

## Part 4 — Extracting unknown fields and the fourth lab (5:40–6:52)

**[5:40–6:22] L/R SPLIT — Walkthrough: Exploiting NoSQL operator injection to extract unknown fields**
VISUAL: Left panel shows `Lab: Exploiting NoSQL operator injection to extract unknown fields`, starting with `POST /login` `{"username":"carlos","password":{"$ne":"invalid"}}` -> `Account locked`. Right panel walks four stages: 1) `"$where": "0"` (`Invalid username or password`) vs `"$where": "1"` (`Account locked`); 2) Intruder Cluster Bomb `"$where":"Object.keys(this)[§1§].match('^.{§0§}§a§.*')"` cycling indices `[1]`, `[2]`, `[3]` to discover `username` and a reset token field; 3) `GET /forgot-password?foo=invalid` vs `GET /forgot-password?TOKENFIELD=invalid` (`Invalid token`); 4) `"$where":"this.TOKENFIELD.match('^.{§0§}§a§.*')"` extracting Carlos's token, then `GET /forgot-password?TOKENFIELD=VALUE` -> password changed -> `LAB SOLVED`.
DIRECTION: Flash `Account locked` as the boolean signal, increment `Object.keys(this)` across indices to spell out the hidden field name, confirm it on `/forgot-password`, extract the token value, and stamp `LAB SOLVED`.
DIALOGUE: "Because MongoDB documents need no fixed schema, you may not know what fields a user record stores. In PortSwigger's fourth lab, Exploiting NoSQL operator injection to extract unknown fields, testing dollar n e on Carlos returns Account locked instead of invalid password. Adding dollar where zero clears that message while dollar where one restores it, proving JavaScript runs inside login. Run Intruder with Object dot keys this bracket index dot match to spell each field name until you uncover a reset token field. Confirm that parameter on slash forgot password, extract Carlos's token with the same loop, reset his password, and sign in."

**[6:22–6:52] QUIZ CARD — Quiz 2: Probing $where without knowing field names**
VISUAL: Full-frame quiz card. Question: `An API endpoint strips sensitive fields from its JSON response using a projection filter, but forgets to block top-level operators in the incoming query object. How do you confirm JavaScript execution inside $where first?` Options: `1) Send {"$where": "0"} and compare the response against {"$where": "1"}`, `2) Submit {"username": "' UNION SELECT null--"}`, `3) Send {"username": {"$ne": ""}} once and guess field names blindly`.
DIRECTION: Hold 2 seconds on the prompt, slide options 1, 2, and 3 in together, run a 6-second radial countdown, then dim options 2 and 3 and lock a checkmark onto option 1.
DIALOGUE: "Second check. An endpoint strips sensitive fields from its JSON response, but forgets to block top level operators in the query filter. How do you confirm JavaScript execution inside dollar where first? Six seconds. Option one: send dollar where zero and compare the response against dollar where one, establishing a clean boolean delta before enumerating Object dot keys."

## Part 5 — Verification checklist and fixing NoSQL injection (6:52–8:20)

**[6:52–7:30] FULL — NoSQL injection verification checklist**
VISUAL: Full-screen card titled `NoSQL Injection Verification Checklist` with five unticked rows: `1. Test JSON objects ({"$ne":""}) and URL brackets (param[$ne]=)`, `2. Convert form POSTs to application/json and retry operators`, `3. Probe syntax with ' vs \'+', then toggle ' && 0 && 'x vs ' && 1 && 'x`, `4. Compare "$where": "0" vs "$where": "1" and sleep(5000)`, `5. Prove read-only boolean deltas; never send "always true" payloads to writes`.
DIRECTION: Fade in all five rows unticked, then lock a checkmark into each box top to bottom in sync with narration, highlighting row 5 with a caution icon.
DIALOGUE: "Before reporting NoSQL injection, verify five checks. One, test dollar n e and dollar regex in both JSON bodies and bracketed URL parameters. Two, convert form requests to application slash json to see if the parser accepts objects. Three, probe syntax injection with a single quote against an escaped quote, then verify boolean toggles. Four, compare dollar where zero against dollar where one, or sleep five thousand when output looks flat. Five, confirm impact with read-only deltas, and never fire an always true payload at an update or delete query, or you can wipe data."

**[7:30–8:20] L/R SPLIT — Defense: types, ODMs, allowlists, and least privilege**
VISUAL: `The Document Filter` across the top with shield badges snapping onto `[Request Parser]`, `[Query Object / $where]`, and `[MongoDB Engine]`. Left panel (`App & ODM Layer`): `if (typeof username !== 'string') return 400;`, `mongoose.set('sanitizeFilter', true)` (wraps `$`-keys in `$eq`), `Mongoose >= 8.9.5` (`CVE-2025-23061` patched), `Allowlist accepted fields & operators (never blocklist)`. Right panel (`MongoDB Layer`): `mongod.conf: security.javascriptEnabled: false` (`--noscripting` blocks `$where`, `mapReduce`, `$function`, `$accumulator`), and `Least-Privilege RBAC` (`custom role: read/write on app collection only`, crossed-out `__system`).
DIRECTION: Snap the three shields onto the diagram nodes, illuminate the type check and `sanitizeFilter` snippet on the left, then stamp the `--noscripting` setting and scoped RBAC role on the right.
DIALOGUE: "Stopping NoSQL injection takes four layers. First, enforce strict input types with schema validation or typeof string checks, so an attacker's JSON object returns four hundred instead of entering findOne. Second, use parameterized driver APIs and enable ODM protections like Mongoose sanitizeFilter, which wraps dollar keys inside dollar eq. Third, allowlist accepted characters, field names, and query operators instead of relying on a blocklist like Rocket.Chat did. Fourth, harden MongoDB itself: disable server side JavaScript with security dot javascriptEnabled false or dash dash noscripting to kill dollar where, and run app accounts with least-privilege collection roles, never system-wide privileges."

## Part 6 — Recap (8:20–8:45)

**[8:20–8:45] FULL — Recap: locking the Document Filter**
VISUAL: Full-frame return of `The Document Filter` (`[Client Input] -> [Request Parser] -> [Query Object / $where] -> [MongoDB Engine] -> [Response]`) with all flaw markers cleared and four summary callouts beneath: `1. NoSQL replaces SQL tables with JSON objects, not immunity`, `2. Operator injection ($ne, $regex) turns objects into logic`, `3. $where runs JS, leaking unknown keys via Object.keys(this)`, `4. Validate types, allowlist keys, disable JS, scope DB roles`.
DIRECTION: Illuminate each node left to right, lock shield badges onto the parser, query object, and engine, hold the completed diagram for 3 seconds, then cut cleanly to end card.
DIALOGUE: "Hold The Document Filter in mind and every NoSQL injection flaw maps to one break in trust. Flexible JSON documents eliminate SQL tables, not injection. Operator injection turns unexpected JSON objects like dollar n e and dollar regex into query logic, and dollar where evaluates JavaScript that can enumerate unknown keys. Lock input types, allowlist keys, disable server side scripting, and scope database roles."
