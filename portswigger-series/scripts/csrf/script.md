<!--
SOURCES (all fetched 2026-12-08; every CVE, date, lab name and mechanic below traces to one of these)
1. https://portswigger.net/web-security/csrf
   - Definition of CSRF; the three conditions (relevant action, cookie-based session handling,
     no unpredictable request parameters); defenses (tokens, SameSite, Referer validation);
     "Since 2021, Chrome enforces Lax SameSite restrictions by default"; SameSite=None needs Secure.
2. https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions
   - Site = TLD+1; scheme counts; same-site vs same-origin table (app.example.com vs
     intranet.example.com = same-site, not same-origin; port and scheme break origin);
     Strict/Lax/None semantics; Lax = GET + top-level navigation; on-site client-side
     redirect gadgets; sibling-domain XSS bypass; CSWSH note.
3. Lab pages (PortSwigger Web Security Academy), fetched individually for exact mechanics:
   - /web-security/csrf/lab-no-defenses
   - /web-security/csrf/bypassing-token-validation/lab-token-validation-depends-on-request-method
   - /web-security/csrf/bypassing-token-validation/lab-token-validation-depends-on-token-being-present
   - /web-security/csrf/bypassing-token-validation/lab-token-not-tied-to-user-session
   - /web-security/csrf/bypassing-token-validation/lab-token-tied-to-non-session-cookie
   - /web-security/csrf/bypassing-token-validation/lab-token-duplicated-in-cookie
   - /web-security/csrf/bypassing-samesite-restrictions/lab-samesite-lax-bypass-via-method-override
   - /web-security/csrf/bypassing-samesite-restrictions/lab-samesite-strict-bypass-via-client-side-redirect
   - /web-security/csrf/bypassing-samesite-restrictions/lab-samesite-strict-bypass-via-sibling-domain
   - /web-security/csrf/bypassing-referer-based-defenses/lab-referer-validation-depends-on-header-being-present
   - /web-security/csrf/bypassing-referer-based-defenses/lab-referer-validation-broken
4. https://portswigger.net/web-security/all-topics ("Cross-site request forgery (CSRF) 12 Labs")
   and https://portswigger.net/web-security/all-labs (11 named CSRF labs listed). The script
   therefore never states a lab count; it names labs only.
5. Symantec press release, 15 February 2007, "Drive-by Pharming" (with Indiana University):
   malicious JavaScript rewrites home-router DNS settings; "up to 50 percent of home broadband
   users are susceptible".
   https://symantec.com/about/newsroom/press-releases/2007/symantec_0215_01
6. HackerOne report #410099, U.S. Dept of Defense, disclosed 15 September 2018, reporter mik317:
   CSRF on "Account details" replaced the victim's email, then "Forgot password" completed
   account takeover. https://hackerone.com/reports/410099
7. HackerOne report #1253462, TikTok, "CSRF Account Takeover", disclosed, severity high,
   reporter s3c (no date or endpoint stated in the report; the script states none).
   https://hackerone.com/reports/1253462
8. Corgea research, 24 November 2026, CVE-2026-131914 (Idunno.AntiCsrf): Mandiant, CVSS 4.0 9.3,
   published 18 November 2026, CISA KEV 24 November 2026; ObjectStateFormatter.Deserialize()
   fallback to BinaryFormatter; project abandoned since December 2008.
   https://corgea.com/research/cve-2026-131914-idunno-anticsrf-objectstateformatter-deserialization-exploited-november-2026
9. MDN, Set-Cookie cookie prefixes (__Host-: Secure, no Domain, Path=/, sent only to the host
   that set it) and Sec-Fetch-Site (Baseline since March 2023; same-origin/same-site/cross-site).
   https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Set-Cookie
   https://developer.mozilla.org/en-US/docs/Web/HTTP/Reference/Headers/Sec-Fetch-Site
10. Django docs, "How to use Django's CSRF protection": CsrfViewMiddleware, random secret cookie,
   csrfmiddlewaretoken hidden field, secret changed on login.
   https://docs.djangoproject.com/en/5.2/ref/csrf/

GATE NOTES / CAVEATS
- The TikTok report (#1253462) has no visible disclosure date in the fetched page; it is named
  in the visual only, with no date claim.
- CVE-2026-131914 details come from a single secondary write-up (Corgea) quoting Mandiant's
  MNDT-2026-0048; NVD/Mandiant advisories were not fetched directly.
- The "twelve labs" figure on the topic index does not match the eleven named labs on the
  all-labs index; no count is spoken in the narration.
- Gate run 2026-12-08: all 11 lab names present in this script matched the academy's own lab
  pages; every CVE and date above matched the named source. The Symantec URL returned 404 on a
  later re-check but was fetched successfully earlier in the same session (its quoted lines are
  from that fetch).
-->

# Cross-Site Request Forgery (CSRF) — Explainer Video Script

## Production notes

- **Runtime target:** 8:48 (within 8:00–9:00 target; ~1,259 spoken words at ~143 wpm plus two 6-second quiz holds).
- **Visual style:** Dark theme (palette and styling owned by the visual designer); 2D flat vector diagrams, raw HTTP request inspectors, browser and exploit-server panels, email clients, cookie-jar tables, and full-frame quiz cards. All directions are strictly structural and motion-based.
- **Layout zones:**
  - `FULL`: full-frame vector diagram, real-world disclosure timeline, verification checklist, or architecture map.
  - `L/R SPLIT`: left panel holds the attacker page, exploit HTML, or browser state; right panel holds the target's request validation, cookie jar, or server response.
  - `LOWER THIRD`: concise invariant, boundary warning, or defense rule pinned along the bottom strip over the main canvas.
  - `QUIZ CARD`: full-frame multiple-choice card with a question, 3 numbered options, a 6-second hold, and the reveal.
- **Recurring diagram asset:** **The Ambient Authority Loop** (`[Victim session cookie] -> [Attacker page] -> [Auto-submitted request] -> [Browser attaches cookie] -> [Server trusts it] -> [State change]`), constructed once in Part 1 and re-highlighted across Parts 2, 3, 4, 5, and 6 with each flaw's exact position marked.
- **PortSwigger lab walkthrough:** *CSRF vulnerability with no defenses* (from the CSRF track of PortSwigger Web Security Academy).

## Part 1 — Cold open, real-world impact, and why a cookie is not consent (0:00–1:52)

**[0:00–0:26] FULL — Cold open: changing wiener's email from an attacker's page**
VISUAL: Top-left the `PortSwigger` `WEB SECURITY ACADEMY` card (`APPRENTICE`): `Lab: CSRF vulnerability with no defenses`. Top-right the blog `My Account` page at `https://LAB-ID.web-security-academy.net/my-account` with `Signed in as: wiener`. Bottom-left the attacker page at `https://EXPLOIT-SERVER.net/exploit` holding `<form method="POST" action="https://LAB-ID.web-security-academy.net/my-account/change-email">`, `<input type="hidden" name="email" value="attacker@evil.net">`, `<script>document.forms[0].submit();</script>`. Bottom-right the confirmation page with `Your email has been changed to attacker@evil.net`, then the login page `Forgot password` and `Email sent`.
DIRECTION: Show wiener's account page, cut to the hidden form, fire the auto-submit, then cut to the changed-email confirmation and the reset link.
DIALOGUE: "Here is a blog account, signed in as wiener. In another tab, an attacker page holds one hidden form: a POST to slash my account slash change email, with the address attacker at evil dot net. wiener opens that page and clicks nothing, because a three line script submits the form for him. The blog sees a request carrying wiener's session cookie, changes his email, and the attacker finishes with a password reset. No password was ever stolen."

**[0:26–1:04] FULL — Real-world impact: drive-by pharming, a DoD report, and an anti-CSRF library**
VISUAL: Three columns, each a real source above its payload. 2007 column: `Symantec Security Response` `February 15, 2007` `Drive-by Pharming`, quote `malicious JavaScript code is used to change the DNS settings on the user's router`, `up to 50 percent of home broadband users are susceptible`, chain `malicious page -> router admin panel -> attacker DNS`. 2018 column: `HackerOne #410099` `U.S. Dept Of Defense` `September 15, 2018` `mik317`, `Account takeover due to CSRF in "Account details"`, quote `the email is different`, `request the Forgot password option`. 2026 column: `Corgea Research` `November 24, 2026` `CVE-2026-131914` `Idunno.AntiCsrf` `CVSS 4.0 9.3` `CISA KEV`, body `new ObjectStateFormatter().Deserialize()`, `project dead since December 2008`.
DIRECTION: Resolve each column top-down, masthead then date then headline then quote; land the 2007 chain, the 2018 mail swap, and the 2026 KEV badge on their own columns.
DIALOGUE: "This is not a museum piece. In February two thousand seven, Symantec and Indiana University described drive by pharming: a malicious page rewrote the DNS settings on home routers, and their informal study put up to fifty percent of home broadband users at risk. In September two thousand eighteen, researcher mik317 reported a Department of Defense CSRF that swapped a victim's email and then used forgot password for takeover. And in November two thousand twenty six, Mandiant published CVE twenty twenty six one three one nine one four, a nine point three severity in an abandoned ASP.NET anti CSRF module, now in CISA's exploited list."

**[1:04–1:32] L/R SPLIT — Building The Ambient Authority Loop and the mail clerk**
VISUAL: Across the top rail, six connected nodes assemble the recurring diagram `The Ambient Authority Loop`: `[Victim session cookie] -> [Attacker page] -> [Auto-submitted request] -> [Browser attaches cookie] -> [Server trusts it] -> [State change]`. Left panel illustrates a clerk stamping a wax seal on every outgoing envelope, with the caption `seal travels, author does not`. Right panel shows the target's log line `POST /my-account/change-email Cookie: ***` and `email=attacker@evil.net`.
DIRECTION: Construct the six nodes left to right and pin the loop on the top rail; light each node in step with the clerk stamping the seal on the left and the logged request on the right.
DIALOGUE: "Three ingredients make CSRF work, and they line up on one loop. The target has an action worth forcing, like changing an email or a password. The session rides only on a cookie the browser attaches by itself. And the request contains no value the attacker cannot guess. Picture a mail clerk who stamps every outgoing envelope with your personal wax seal, no matter who wrote the letter. The server sees the seal and trusts the note. The cookie is ambient authority: it travels because the browser was asked, not because you agreed to this request."

**[1:32–1:52] LOWER THIRD — The three conditions, in order**
VISUAL: `The Ambient Authority Loop` sits centered with the three conditions stacked beside two of its nodes: `1. A relevant action`, `2. Cookie-based session handling`, `3. No unpredictable request parameters`. Lower-third strip reads: `Ambient authority: the browser sends the cookie, not the user`.
DIRECTION: Pulse the `[Browser attaches cookie]` node while the three conditions land one at a time, then slide in the lower-third banner.
DIALOGUE: "PortSwigger states the conditions in the same order: a relevant action, cookie based session handling, and no unpredictable parameters. That last one is the whole game. The moment a request carries a value the attacker cannot know, the note and the seal no longer match."

## Part 2 — Sites, origins, and the first lab (1:52–3:34)

**[1:52–2:22] L/R SPLIT — Same-site is not same-origin**
VISUAL: A five-row comparison table beside `The Ambient Authority Loop`. Rows: `https://example.com -> https://example.com` `Same-site: yes` `Same-origin: yes`; `https://app.example.com -> https://intranet.example.com` `Same-site: yes` `Same-origin: no`; `https://example.com -> https://example.com:8080` `Same-site: yes` `Same-origin: no`; `https://example.com -> http://example.com` `Same-site: no` `Same-origin: no`; `https://example.com -> https://example.co.uk` `Same-site: no` `eTLD mismatch`. Right panel the cookie line `Set-Cookie: ***` and a rule chip `site = TLD + 1`.
DIRECTION: Fill the table rows top to bottom, highlighting the `Same-origin: no` cells, while the `site = TLD + 1` chip locks onto the loop.
DIALOGUE: "SameSite is judged on the site, not the origin. A site is the top level domain plus one label, so app dot example dot com and intranet dot example dot com are same site, even though they are different origins. A different port breaks origin but not site, and moving from https to http breaks both. That definition explains most bypasses: anything that lands code on a sibling subdomain inherits your cookies."

**[2:22–3:04] L/R SPLIT — Walkthrough: CSRF vulnerability with no defenses**
VISUAL: The `PortSwigger` card (`APPRENTICE`) `Lab: CSRF vulnerability with no defenses` with `wiener:peter`. `proxy · HTTP history` table: `POST /my-account/change-email` (`session cookie, one body field`), `GET /my-account` (`Signed in as: wiener`). Request inspector: `POST /my-account/change-email HTTP/1.1`, `Cookie: ***`, `Content-Type: application/x-www-form-urlencoded`, `email=wiener@normal-user.net`. Exploit server body: the same auto-submitting form with `email=attacker@evil.net`. Final banner `LAB SOLVED`.
DIRECTION: Card, then the two history rows, then the raw request with the cookie boxed, then the exploit body, then the solved banner.
DIALOGUE: "Run PortSwigger's first CSRF lab. Log in as wiener and change the email once. Burp records POST slash my account slash change email, one body field, and a session cookie. Generate a CSRF proof of concept, edit the address, host it on the exploit server, and deliver it to the victim. His browser submits the form, the cookie rides along, and the lab solves. The exploit is a form and a submit call."

**[3:04–3:34] QUIZ CARD — Quiz 1: method-dependent token, Lax default**
VISUAL: Full-frame quiz card. Question: `An app verifies a per-session CSRF token, but only when the request method is POST. Its session cookie has no SameSite attribute, so Chrome applies its default. Which change lets an attacker forge the request?` Options: `1) Switch to a cross-site top-level GET navigation, where the token check never runs`, `2) Delete the csrf parameter and hope validation is skipped`, `3) Forge a random token that looks like the real one`.
DIRECTION: Hold 2 seconds on the prompt, slide in numbered options together, run a 6-second radial countdown, then dim options 2 and 3 and lock a checkmark onto option 1.
DIALOGUE: "Quick check. An app verifies a per session CSRF token, but only when the method is POST, and its session cookie has no SameSite attribute, so Chrome applies Lax. Which change lets an attacker forge the request? Six seconds. Option one: a cross site top level GET navigation, because the token check never runs and Lax still sends the cookie."

## Part 3 — Token bypasses: five ways a check fails (3:34–5:52)

**[3:34–4:12] L/R SPLIT — Conditional validation: method and presence**
VISUAL: Two `PortSwigger` cards side by side. Left: `Lab: CSRF where token validation depends on request method` (`PRACTITIONER`), inspector `POST /my-account/change-email` with `csrf=TOKEN`, then `Change request method` arrow and `GET /my-account/change-email?email=attacker@evil.net` with the annotation `csrf no longer verified`. Right: `Lab: CSRF where token validation depends on token being present` (`PRACTITIONER`), inspector `email=attacker@evil.net` with the `csrf` parameter struck out and the response badge `request accepted`.
DIRECTION: Reveal the two cards, then run the method swap on the left and the parameter deletion on the right, each landing its own `request accepted` badge.
DIALOGUE: "The next five labs are broken token logic. One checks the token only on POST, so Burp's change request method turns the attack into a GET with no token at all. Another checks the token only if the parameter exists, so deleting csrf passes. Both are the same mistake: validation is conditional on a shape the attacker controls, not on the action. Neither lab needs the victim to type anything, because the attacker page does the work."

**[4:12–4:58] L/R SPLIT — Unbound tokens and the csrfKey cookie**
VISUAL: Left: `Lab: CSRF where token is not tied to user session` (`PRACTITIONER`) with two account columns `wiener:peter` and `carlos:montoya`, an arrow carrying `csrf=TOKEN-A` into carlos's request, and `accepted`. Right: `Lab: CSRF where token is tied to non-session cookie` (`PRACTITIONER`), cookie jar showing `session` and `csrfKey`, request `POST /my-account/change-email` `csrf=TOKEN-A&email=attacker@evil.net`, injection URL `/?search=test%0d%0aSet-Cookie:csrfKey=ATTACKER-KEY`, and the delivery tag `<img src="https://LAB-ID.../?search=..." onerror="document.forms[0].submit()">`.
DIRECTION: Move the token between accounts on the left, then on the right stage the cookie jar, the CRLF injection URL, and the img tag that submits the form after it loads.
DIALOGUE: "Two more labs abuse binding. A token that is valid but not tied to the session is a password everyone can read: log in twice, move the token from account A into account B's request, and it is accepted. Better code ties the token to a separate csrf key cookie, but here the search box reflects input into a Set Cookie header, so a zero d zero a line break smuggles a cookie into the victim's browser before the form submits."

**[4:58–5:28] L/R SPLIT — Double submit, and why duplicated values prove nothing**
VISUAL: `Lab: CSRF where token is duplicated in cookie` (`PRACTITIONER`). Cookie jar `csrf=fake` matched against body `csrf=fake`, check code `if (body.csrf === cookie.csrf) allow;` with the `===` boxed. Same injection route `/?search=test%0d%0aSet-Cookie:csrf=fake` and delivery tag `<img src="..." onerror="document.forms[0].submit();">`. A side note `double submit: the cookie is the token`.
DIRECTION: Show the equality check, then overwrite the cookie with `fake` through the CRLF URL, then submit the form so the two fakes match.
DIALOGUE: "Double submit compares the csrf body field with the csrf cookie, nothing else. If an attacker can write that cookie, matching values cost nothing. The same carriage return line feed in the search parameter sets csrf to fake, the form sends fake, and the comparison passes. Double submit is not a defense on a site that lets anyone set cookies, including through a sibling subdomain."

**[5:28–5:52] LOWER THIRD — Random is not the same as bound**
VISUAL: `The Ambient Authority Loop` with the `[Server trusts it]` node lit. Two labels face each other: `Unpredictable: attacker cannot guess it` and `Bound: valid for exactly one session`. Lower-third strip reads: `A token fails if it is guessable, reusable across sessions, or validated only sometimes`.
DIRECTION: Split the node into the two labels, hold, then slide in the lower-third rule.
DIALOGUE: "A token is only unpredictable to someone who cannot read it, and only useful when it is bound to one session. Every lab so far broke one of those two clauses. Random, single use, and bound to the session: all three, or the check is decoration."

## Part 4 — SameSite and Referer: the browser-side defenses (5:52–7:06)

**[5:52–6:28] L/R SPLIT — Lax by default, and the _method override**
VISUAL: `Set-Cookie: ***` with no attribute, an arrow to a Chrome badge `Lax by default since 2021`, and the Lax rule chips `GET` + `top-level navigation`. Right: `Lab: SameSite Lax bypass via method override` (`PRACTITIONER`), inspector `GET /my-account/change-email?email=pwned@web-security-academy.net&_method=POST HTTP/1.1`, router note `_method=POST -> routed as a write`, and the exploit line `document.location = "https://LAB-ID.../my-account/change-email?email=pwned@...&_method=POST"`.
DIRECTION: Show the unlabelled cookie becoming Lax, then the two Lax chips, then the override request and the `document.location` line.
DIALOGUE: "Since two thousand twenty one, Chrome treats an unlabelled cookie as Lax. Lax still travels on a top level GET navigation, which is why a POST only action looks safe until the framework honours an override. In the method override lab, the endpoint rejects a plain GET, but adding underscore method equals POST to the query string makes the framework route it as a write. One link, one click, email changed."

**[6:28–7:06] L/R SPLIT — Strict needs a same-site hop: gadgets, siblings, Referer**
VISUAL: Three stacked panels. Gadget: `SameSite=Strict`, `/resources/js/commentConfirmationRedirect.js`, `GET /post/comment/confirmation?postId=1/../../my-account/change-email?email=pwned%40web-security-academy.net%26submit=1`, `second request is same-site`. Sibling: `cms-LAB-ID.web-security-academy.net` login form, `Invalid username: <script>alert(1)</script>`, `new WebSocket('wss://LAB-ID.web-security-academy.net/chat')`, `ws.send("READY")`. Referer: `meta name="referrer" content="no-referrer"`, `Referer: https://arbitrary.net?LAB-ID.web-security-academy.net`, `history.pushState("", "", "/?LAB-ID...")`, `Referrer-Policy: unsafe-url`.
DIRECTION: Walk the gadget traversal, then the sibling XSS into the WebSocket handshake, then the two Referer bypasses side by side.
DIALOGUE: "Strict cookies need a same site hop, and the labs hand you two. A comment confirmation page builds a redirect from the post id parameter, so dot dot slash walks from that gadget to slash my account slash change email, and the second request is same site with cookies attached. The sibling lab is blunter: a CMS subdomain reflects a script tag, and that same site script opens a WebSocket to the chat and exfiltrates history. Referer checks fail the same way, either by deleting the header with a no referrer meta tag, or by hiding the trusted domain in a query string while a referrer policy of unsafe url keeps it."

## Part 5 — Quiz, verification, and the fix (7:06–8:26)

**[7:06–7:36] QUIZ CARD — Quiz 2: Strict cookie plus a double-submit token**
VISUAL: Full-frame quiz card. Question: `A team sets SameSite=Strict on its session cookie and keeps a CSRF token that is compared only with a csrf cookie. Which attack still works?` Options: `1) A cross-site form POST from an attacker page`, `2) A script on a sibling subdomain that sets csrf=fake and submits the form, because Strict cookies still travel within the same site`, `3) A top-level GET link from an unrelated domain`.
DIRECTION: Hold 2 seconds, slide in the options, run the 6-second radial countdown, dim options 1 and 3, lock a checkmark onto option 2.
DIALOGUE: "Next check. A team sets SameSite to Strict on its session cookie and keeps a CSRF token compared only with a csrf cookie. Which attack still works? Six seconds. Option two: a script on a sibling subdomain sets csrf to fake and submits the form, because a Strict cookie still travels inside the same site."

**[7:36–8:00] FULL — CSRF verification checklist**
VISUAL: Full-screen card titled `CSRF Verification Checklist` with six unticked rows: `1. Baseline the same change on two accounts you own`, `2. Replay account A's csrf token in account B's request`, `3. Delete the token, switch POST to GET, add _method=POST`, `4. Strip Referer, then hide the target domain in the query string`, `5. Walk client-side redirect gadgets with ../ traversal`, `6. Test sibling subdomains for XSS and CSWSH`.
DIRECTION: Fade in all six rows unticked, then lock a checkmark into each box as its clause finishes.
DIALOGUE: "Before you write the report, run six checks. Record a baseline change on two accounts you own. Move one account's token into the other's request. Delete the token, then switch POST to GET and add an override. Strip the Referer, then hide the target domain in a query string. Walk any client side redirect gadget with dot dot slash. And check every sibling subdomain for script injection, because same site is one site."

**[8:00–8:26] L/R SPLIT — Fixing CSRF by binding, not by hiding**
VISUAL: `The Ambient Authority Loop` with shield badges on `[Browser attaches cookie]` and `[Server trusts it]`. Left panel: `session-bound token (HMAC over session id)`, `SameSite=Lax minimum`, `SameSite=Strict + Secure`, `reject state-changing GET`. Right panel code: `if (!timingSafeEqual(token, session.csrf)) return 403;`, `Origin: https://app.example.com`, `Sec-Fetch-Site: same-origin`, `Set-Cookie: __Host-csrf=...; Secure; Path=/; HttpOnly`, and a chip `Django CsrfViewMiddleware`.
DIRECTION: Snap shields onto the two nodes, then illuminate the cookie attributes on the left and the server checks on the right, ending on the `__Host-` cookie line.
DIALOGUE: "The fix is not a token, it is a binding. Generate a random token, store it server side against the session, and compare both. Set SameSite to Lax at minimum and Strict on anything that moves money or identity, and remember that None requires Secure. Check Origin or Sec Fetch Site on state changing requests, reject GET writes, and use the underscore underscore Host cookie prefix so a sibling subdomain cannot plant an overriding cookie. Django's CSRF middleware does the token half. The cookie attributes are yours."

## Part 6 — Recap (8:26–8:48)

**[8:26–8:48] FULL — Recap: one loop, three failures**
VISUAL: Full-frame return of `The Ambient Authority Loop` (`[Victim session cookie] -> [Attacker page] -> [Auto-submitted request] -> [Browser attaches cookie] -> [Server trusts it] -> [State change]`) with flaw markers cleared and four callouts beneath: `1. Cookie = ambient authority, not consent`, `2. Tokens must be random, single-use, session-bound`, `3. SameSite is judged per site, so siblings inherit cookies`, `4. Verify Origin or Sec-Fetch-Site, never GET for writes`.
DIRECTION: Illuminate each node left to right, lock shield icons onto every arrow, hold the completed loop for 3 seconds, then cut to end card.
DIALOGUE: "Every CSRF bug ends on the same loop: a cookie the browser volunteers, a request the attacker can shape, and an action worth forcing. Tokens help only when they are random, single use, and bound to the session. SameSite helps only when you know what a site is. And the cheapest fix is the oldest: never let a cookie alone authorise a write."
