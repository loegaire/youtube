<!--
SOURCES (all fetched 2026-12-28; every CVE, date, figure, lab name, wordlist, and mechanic below traces to one of these)
1. https://portswigger.net/web-security/api-testing
   - API testing scope (RESTful and JSON APIs not fully used by front-end; OWASP API Top 10 alignment);
     API recon (endpoints, input data, HTTP methods, media formats, rate limits, auth);
     API documentation (human-readable vs machine-readable JSON/XML/YAML; /api, /swagger/index.html,
     /openapi.json; stripping base paths like /api/swagger/v1/users/123; Burp Scanner, OpenAPI Parser BApp,
     Postman, SoapUI); identifying endpoints (browsing, JS files, JS Link Finder BApp, Intruder with
     wordlists on PUT /api/user/update -> delete/add); interacting with endpoints (GET, PATCH, OPTIONS,
     built-in HTTP verbs list, testing low-priority objects; Content-Type header, Content type converter
     BApp); hidden parameters (Intruder, Param miner BApp up to 65,536 param names per request, Content
     discovery tool); mass assignment / auto-binding (GET /api/users/123 leaking id and isAdmin: false;
     PATCH /api/users/ with isAdmin: "foo" probe then isAdmin: true); preventions (secure docs if not
     public, keep docs updated, allowlist HTTP methods, validate expected content type, generic errors,
     protect all API versions, allowlist updatable properties and blocklist sensitive ones).
2. https://portswigger.net/web-security/api-testing/server-side-parameter-pollution
   - SSPP definition (embedding user input into server-side requests to internal APIs without adequate
     encoding; distinct from prototype pollution and HTTP parameter pollution WAF bypass); query-string
     SSPP (URL-encoded %23 truncation, %26 parameter injection, overriding existing params: PHP last,
     ASP.NET combines with comma, Node.js/Express first); REST URL SSPP (/api/users/123,
     peter%2f..%2fadmin -> /api/private/users/peter/../admin); structured data format injection (JSON
     name=peter","access_level":"administrator); Backslash Powered Scanner BApp & Suspicious input
     transformation; preventions (character allowlist, encode user input before server-side requests,
     validate expected format and structure).
3. https://portswigger.net/web-security/api-testing/top-10-api-vulnerabilities
   - OWASP API Security Top 10 2023 alignment table mapping API1 BOLA, API2 Broken Auth, API3 Broken
     Object Property Level Authorization (Mass assignment), API4 Unrestricted Resource Consumption,
     API5 Broken Function Level Authorization, API9 Improper Inventory Management (API testing),
     API10 Unsafe Consumption of APIs (API testing).
4. https://portswigger.net/web-security/all-topics, https://portswigger.net/web-security/all-labs,
   and https://portswigger.net/sitemap.xml
   - all-topics shows "API testing" with client-hydrated academy-labcount widget; all-labs#api-testing
     lists 5 academy-labstatus widgets, matching the 5 lab URLs in sitemap.xml (3 on api-testing + 2 on
     server-side-parameter-pollution) and TOPICS.md's count of 5.
5. Lab pages (PortSwigger Web Security Academy), fetched individually for exact titles, levels, and steps:
   - /web-security/api-testing/lab-exploiting-api-endpoint-using-documentation
     ("Lab: Exploiting an API endpoint using documentation", Practitioner: PATCH /api/user/wiener ->
     strip to /api/user -> strip to /api interactive docs -> DELETE carlos)
   - /web-security/api-testing/lab-exploiting-unused-api-endpoint
     ("Lab: Finding and exploiting an unused API endpoint", Practitioner: GET /api/products/1/price ->
     OPTIONS shows GET, PATCH -> PATCH requires Content-Type: application/json -> {} missing price ->
     {"price":0} -> buy Lightweight "l33t" Leather Jacket for $0.00)
   - /web-security/api-testing/lab-exploiting-mass-assignment-vulnerability
     ("Lab: Exploiting a mass assignment vulnerability", Practitioner: GET /api/checkout leaks
     chosen_discount -> POST /api/checkout with chosen_discount: "x" errors (not a number) ->
     chosen_discount: {"percentage": 100} buys jacket)
   - /web-security/api-testing/server-side-parameter-pollution/lab-exploiting-server-side-parameter-pollution-in-query-string
     ("Lab: Exploiting server-side parameter pollution in a query string", Practitioner: POST /forgot-password
     with username=administratorx -> Invalid username; %26x=y -> Parameter is not supported; %23 ->
     Field not specified; %26field=x%23 -> Invalid field; Intruder Server-side variable names -> username
     and email return 200; /static/js/forgotPassword.js leaks reset_token; %26field=reset_token%23 ->
     reset administrator password -> delete carlos)
   - /web-security/api-testing/server-side-parameter-pollution/lab-exploiting-server-side-parameter-pollution-in-rest-url
     ("Lab: Exploiting server-side parameter pollution in a REST URL", Practitioner: administrator%23 / %3F ->
     Invalid route; ./administrator -> baseline; ../administrator -> Invalid route; ../../../../openapi.json%23
     -> /api/internal/v1/users/{username}/field/{field}; /static/js/forgotPassword.js leaks passwordResetToken;
     ../../v1/users/administrator/field/passwordResetToken%23 -> reset admin password -> delete carlos)
6. SecLists API wordlists (GitHub danielmiessler/SecLists, Discovery/Web-Content/api):
   - Verified filenames: api-seen-in-wild.txt and api-endpoints.txt.
   https://github.com/danielmiessler/SecLists/tree/master/Discovery/Web-Content/api
7. GitHub 2012 Mass Assignment Incident & CVE-2012-2055:
   - GitHub Blog, "Public Key Security Vulnerability and Mitigation", March 4, 2012, Tom Preston-Werner:
     8:49am PT user exploited mass-assignment in public key update form to add SSH key to rails org and
     push a file; fix deployed 9:53am PT; 3 accounts compromised (rails + 2 proof-of-concept accounts).
     https://github.blog/news-insights/the-library/public-key-security-vulnerability-and-mitigation/
   - NVD CVE-2012-2055: GitHub Enterprise before 20120304, public_key[user_id] mass assignment.
     https://services.nvd.nist.gov/rest/json/cves/2.0?cveId=CVE-2012-2055
8. Facebook / Meta 2021 Contact Importer Scraping & 2022 Irish DPC Fine:
   - Meta Newsroom, "The Facts on News Reports About Facebook Data", April 6, 2021, Mike Clark:
     Business Insider April 3, 2021 story on >530 million Facebook users; scraped prior to September 2019
     via contact importer imitating the app to upload large phone-number sets.
     https://about.fb.com/news/2021/04/facts-on-news-reports-about-facebook-data/
   - Irish Data Protection Commission, announced 28 November 2022 (decision adopted 25 November 2022):
     €265 million fine on Meta Platforms Ireland Limited under GDPR Articles 25(1) and 25(2) covering
     Facebook Search, Messenger Contact Importer, and Instagram Contact Importer (May 2018–Sep 2019).
     https://www.dataprotection.ie/en/news-media/press-releases/data-protection-commission-announces-decision-in-facebook-data-scraping-inquiry
9. T-Mobile US 2023 Single-API Breach:
   - T-Mobile US Form 8-K, filed with SEC January 19, 2023: identified January 5, 2023; began around
     November 25, 2022; bad actor obtained data through a single Application Programming Interface (API)
     without authorization; preliminary total ~37 million current postpaid and prepaid customer accounts
     (name, billing address, email, phone number, DOB, account number, lines/plan features; no PCI/SSN/PINs).
     https://www.sec.gov/Archives/edgar/data/1283699/000119312523010949/d641142d8k.htm

GATE NOTES / CAVEATS
- Lab count check: sitemap.xml, all-labs#api-testing, and TOPICS.md all agree on 5 Practitioner labs
  (3 core API testing + 2 server-side parameter pollution).
- Sibling-overlap rule: IDOR/access control, SQLi, filesystem path traversal, web cache poisoning,
  GraphQL, prototype pollution, and race conditions are owned by published sibling videos; this script
  names them only when scoping or contrasting mechanics and never re-teaches them.
- GitHub's 2012 fix window (8:49am to 9:53am PT) and 3-account scope come directly from Tom
  Preston-Werner's March 4, 2012 postmortem; T-Mobile's ~37 million figure and field list come directly
  from the January 19, 2023 SEC Form 8-K; Facebook's >530 million and €265 million figures come from
  Meta's April 6, 2021 statement and the Irish DPC's November 28, 2022 press release.
-->

# API Testing — Explainer Video Script

## Production notes

- **Runtime target:** 8:46 (within 8:00–9:00 target; ~1,235 spoken words at ~143 wpm plus two 6-second quiz holds).
- **Visual style:** Dark theme (palette and styling owned by the visual designer); 2D flat vector diagrams, HTTP request and response inspectors, Burp Repeater and Intruder panels, JSON diff views, OpenAPI trees, SecLists wordlist snippets, SEC and DPC timeline cards, and full-frame quiz cards. All directions are strictly structural and motion-based.
- **Layout zones:**
  - `FULL`: full-frame vector diagram, real-world breach timeline, verification checklist, or recap.
  - `L/R SPLIT`: left panel holds the client request, JS source, or probe payload; right panel holds the API response, internal sub-request, or documentation view.
  - `LOWER THIRD`: concise API security invariant or boundary rule pinned along the bottom strip over the main canvas.
  - `QUIZ CARD`: full-frame multiple-choice card with a question, 3 numbered options, a 6-second hold, and the reveal.
- **Recurring diagram asset:** **The API Proxy Chain** (`[Client / Browser] -> [Public Endpoint & Method] -> [Parser & Object Binder] -> [Internal API Call] -> [Backend Resource]`), constructed once in Part 1 and re-highlighted across Parts 2, 3, 4, 5, and 6 with each vulnerability's exact hop marked.
- **PortSwigger lab walkthrough:** *Exploiting server-side parameter pollution in a query string* (Practitioner, from the five-lab API testing track), paired with Repeater steps from the remaining four labs.

## Part 1 — Cold open, real-world breaches, and why APIs widen the surface (0:00–1:50)

**[0:00–0:26] FULL — Cold open: buying a leather jacket for zero dollars**
VISUAL: Left: `PortSwigger` `WEB SECURITY ACADEMY` card (`PRACTITIONER`), `Lab: Finding and exploiting an unused API endpoint`, product page `Lightweight "l33t" Leather Jacket`. Middle: `GET /api/products/1/price` -> `OPTIONS /api/products/1/price` (`Allow: GET, PATCH`) -> `PATCH /api/products/1/price` (`Content-Type: application/json`, body `{"price": 0}`). Right: product page reloads showing `$0.00` -> `Place order` -> `LAB SOLVED`.
DIRECTION: Open on the store price tag, flip the HTTP verb from GET to PATCH in the middle inspector, send the zero-price JSON body, then cut to the zero-dollar checkout banner.
DIALOGUE: "A storefront lists the Lightweight leet Leather Jacket with no edit price button. Proxy history shows the browser calling GET slash api slash products slash one slash price. Change GET to OPTIONS: the server replies that PATCH is allowed too. Send PATCH with Content Type application slash json and price zero, and the jacket costs zero dollars."

**[0:26–1:04] FULL — Real-world impact: GitHub, Facebook Contact Importer, T-Mobile**
VISUAL: Three columns in chronological order. Column 1: `GitHub` `March 4, 2012` `CVE-2012-2055`, `public_key[user_id]`, `8:49am PT -> rails org commit`, `patched 9:53am PT`, `3 accounts compromised`. Column 2: `Meta / Facebook` `April 6, 2021` `>530 million users`, `Contact Importer API`, `DPC Ireland, Nov 25, 2022: €265 million fine` (`GDPR Art. 25`). Column 3: `T-Mobile US` `SEC Form 8-K, Jan 19, 2023`, `single API`, `Nov 25, 2022 – Jan 5, 2023`, `~37 million customer accounts`.
DIRECTION: Resolve each column top-down as its year lands on a timeline bar along the foot of the frame.
DIALOGUE: "Three incidents show why hidden API behavior matters. In March two thousand twelve, a mass assignment flaw tracked as CVE twenty twelve twenty fifty five let a user inject public key user id on GitHub, attach an SSH key to the rails organization, and compromise three accounts before a fix shipped an hour later. In April two thousand twenty one, Facebook confirmed over five hundred thirty million users scraped via its Contact Importer, drawing a two hundred sixty five million euro Irish fine in two thousand twenty two. And in January two thousand twenty three, T-Mobile's Form eight K disclosed one API abused for forty one days to pull roughly thirty seven million accounts."

**[1:04–1:34] L/R SPLIT — Building The API Proxy Chain and the kitchen pass-through**
VISUAL: Top rail assembles the five-node recurring diagram `The API Proxy Chain`: `[Client / Browser] -> [Public Endpoint & Method] -> [Parser & Object Binder] -> [Internal API Call] -> [Backend Resource]`. Left panel: a restaurant counter with a printed two-item menu while behind it a pass-through window takes custom order tickets straight to the kitchen. Right panel: sibling scope pills `GraphQL`, `IDOR`, `SQLi`, `Path traversal`, `Race conditions` tucked beside `REST & JSON API surface`.
DIRECTION: Build the five nodes left to right across the top rail; animate a custom slip passing past the counter on the left while the scope pills fade cleanly on the right.
DIALOGUE: "Picture a restaurant counter where customers only see a short printed menu, yet a pass through window behind it still accepts custom kitchen slips. Modern web apps widen their attack surface the same way: the browser interface hides routes, HTTP verbs, and JSON fields that the backend API still parses. GraphQL, IDOR, SQL injection, path traversal, cache poisoning, and race conditions each have their own video. This one maps the REST and JSON surface itself."

**[1:34–1:50] LOWER THIRD — The browser hides buttons, not endpoints**
VISUAL: `The API Proxy Chain` centered with `[Public Endpoint & Method]` and `[Parser & Object Binder]` highlighted. Lower-third strip: `The UI only calls a fraction of the API; every route, verb, and field is still reachable`.
DIRECTION: Pulse both highlighted nodes, then slide in the lower-third rule.
DIALOGUE: "PortSwigger's API testing track aligns with OWASP's API Top Ten for a simple reason: the front end only shows the happy path. Any endpoint, method, or parameter the server still accepts is fair game."

## Part 2 — API recon: docs, methods, and content types (1:50–3:48)

**[1:50–2:24] L/R SPLIT — Traffic analysis, JavaScript mining, wordlists, and docs**
VISUAL: `[Public Endpoint & Method]` lit on `The API Proxy Chain`. Left panel `Endpoint Discovery`: `Proxy HTTP history` (`/api/books`), `JS Link Finder BApp` scanning `.js` bundles, `Burp Intruder` testing `PUT /api/user/update` -> `delete`, `add` with SecLists `api-seen-in-wild.txt` and `api-endpoints.txt`. Right panel `API Docs`: path stripping `/api/swagger/v1/users/123` -> `/api/swagger/v1` -> `/api/swagger` -> `/api`, `/swagger/index.html`, `/openapi.json`; tool strip `Burp Scanner`, `OpenAPI Parser BApp`, `Postman`, `SoapUI`.
DIRECTION: Trace the URL discovery paths down the left panel, then strip the `/api/swagger/v1/users/123` URL upward on the right into the OpenAPI tool strip.
DIALOGUE: "Map endpoints from four sources. Watch Burp's proxy history for slash api paths, and inspect JavaScript files with the JS Link Finder BApp for uncalled routes. Use Intruder with SecLists api seen in wild dot txt and api endpoints dot txt to swap verbs like update for delete or add. Check common documentation paths: slash api, slash swagger slash index dot html, slash openapi dot json. Machine readable JSON or YAML specs load straight into Burp Scanner, the OpenAPI Parser BApp, Postman, or SoapUI."

**[2:24–2:54] L/R SPLIT — Lab 1: Exploiting an API endpoint using documentation**
VISUAL: `PortSwigger` card (`PRACTITIONER`) `Lab: Exploiting an API endpoint using documentation`, `wiener:peter`. Left: `Proxy > HTTP history` showing `PATCH /api/user/wiener`, then Repeater trimming `/wiener` -> `PATCH /api/user` (`error: missing user identifier`), then trimming `/user` -> `GET /api` (`200 OK` Swagger HTML/JSON). Right: `Show response in browser` -> interactive API docs UI showing `DELETE /api/user/{username}`, input `carlos`, `Send request` -> `LAB SOLVED`.
DIRECTION: Highlight `PATCH /api/user/wiener`, peel off two path segments in Repeater, render the interactive Swagger page on the right, and execute the DELETE call for carlos.
DIALOGUE: "PortSwigger's documentation lab shows path stripping in practice. Log in as wiener, update your email, and send PATCH slash api slash user slash wiener to Repeater. Strip slash wiener: the error asks for a missing identifier. Strip slash user, and GET slash api returns interactive API documentation. Open that response in Burp's browser, expand the DELETE row, enter carlos, and send."

**[2:54–3:22] L/R SPLIT — Lab 2: Changing HTTP methods and content types**
VISUAL: Left: `GET /api/products/1/price` -> `OPTIONS` (`Allow: GET, PATCH`), side note `Burp HTTP verbs list + test low-priority objects`, plus `Content type converter BApp` (`application/json <-> application/xml`). Right: `PATCH /api/products/1/price` (`no body`) -> `400 Content-Type must be application/json` -> add header + `{}` -> `400 missing price parameter` -> `{"price": 0}` -> `200 OK`.
DIRECTION: Cycle the HTTP method from GET to OPTIONS to PATCH on the left, then step through the two guided error messages on the right until `{"price": 0}` succeeds.
DIALOGUE: "Error messages often write your exploit for you. In the unused API endpoint lab, cycling methods with OPTIONS or Burp's built in HTTP verbs list on low priority objects exposes PATCH on slash api slash products slash one slash price. Sending PATCH triggers an error asking for Content Type application slash json, and an empty JSON object asks for a price parameter. The Content type converter BApp, swapping JSON for XML, can also expose parsers with weaker validation."

**[3:22–3:48] QUIZ CARD — Quiz 1: uncovering unlinked API surface**
VISUAL: Full-frame quiz card. Question: `Proxy history shows POST /api/v2/orders/14/cancel returning 200. You want to find undocumented endpoints and hidden methods without guessing blind. What is your strongest first move?` Options: `1) Send a thousand SQL payloads inside the order number`, `2) Walk up the base path (/api/v2/orders, /api/v2, /api), mine JS files, and probe OPTIONS plus api-endpoints.txt`, `3) Run a GraphQL introspection query against /cancel`.
DIRECTION: Hold 2 seconds on the question, slide options 1, 2, 3 in together, run a 6-second radial countdown, dim options 1 and 3, lock a checkmark onto option 2.
DIALOGUE: "Quick check. Proxy history shows POST slash api slash v two slash orders slash fourteen slash cancel returning two hundred. What is the strongest first move to map hidden API surface? Six seconds. Option two: walk up the base paths toward slash api, inspect JavaScript files, and probe OPTIONS alongside an endpoint wordlist."

## Part 3 — Hidden parameters and mass assignment (3:48–5:26)

**[3:48–4:22] L/R SPLIT — Finding hidden parameters: history, Param miner, Intruder**
VISUAL: `[Parser & Object Binder]` lit on `The API Proxy Chain`. Left `Four Parameter Sources`: `1. Compare GET vs POST/PATCH JSON bodies`, `2. Read API docs and .js bundles`, `3. Burp Intruder parameter-name wordlists`, `4. Param miner BApp (up to 65,536 params/request) + Content discovery`. Right: side-by-side diff showing `GET /api/users/123` (`"id": 123, "name": "John Doe", "email": "john@example.com", "isAdmin": "false"`) next to `PATCH /api/users/` (`"username"`, `"email"`).
DIRECTION: List the four discovery methods top to bottom on the left, highlighting Param miner's 65,536-per-request counter, then spotlight `"isAdmin": "false"` on the right.
DIALOGUE: "Hunt for parameters the UI never sends. Compare GET responses against POST or PATCH bodies for extra keys, read JavaScript bundles, and brute force names in Intruder. Param miner BApp guesses up to sixty five thousand five hundred thirty six parameter names per request, and the Content discovery tool catches unlinked inputs."

**[4:22–4:54] L/R SPLIT — Mass assignment: when frameworks auto-bind objects**
VISUAL: Left: `Auto-binding` diagram showing JSON keys flowing straight into `User` object fields (`username`, `email`, `isAdmin`), plus `CVE-2012-2055` (`public_key[user_id]`). Right: three `PATCH /api/users/` tests: `1) "isAdmin": false` (baseline), `2) "isAdmin": "foo"` (type error / behavior shift), `3) "isAdmin": true` (privilege escalation).
DIRECTION: Connect incoming JSON keys directly to internal object slots on the left, then step through the false, foo, and true probes on the right.
DIALOGUE: "Mass assignment, or auto binding, happens when a framework copies request fields straight into internal object properties. If GET slash api slash users slash one two three returns isAdmin false, the object owns that field. Send isAdmin false, then a garbage type like foo: if the error changes, the parser reads your key, and isAdmin true can elevate privileges, just like GitHub's public key user id field in twenty twelve."

**[4:54–5:26] L/R SPLIT — Lab 3: Exploiting a mass assignment vulnerability**
VISUAL: `PortSwigger` card (`PRACTITIONER`) `Lab: Exploiting a mass assignment vulnerability`, `wiener:peter`. Left: `Proxy > HTTP history` pairing `GET /api/checkout` (returns `"chosen_discount": {"percentage": 0}`, `"chosen_products": [...]`) and `POST /api/checkout` (sends `"chosen_products"` only). Right: Repeater `POST /api/checkout` probes: `1) "chosen_discount": {"percentage": 0}` -> `201/400 not enough credit`, `2) "chosen_discount": "x"` -> `error: value is not a number`, `3) "chosen_discount": {"percentage": 100}` -> `LAB SOLVED`.
DIRECTION: Reveal the extra `chosen_discount` block in the GET response on the left, copy it into POST on the right, trigger the `"x"` type error, then flip percentage to `100`.
DIALOGUE: "PortSwigger's mass assignment lab puts this on checkout. Log in as wiener, add the leather jacket, and place the order without enough credit. GET slash api slash checkout returns a chosen discount object with percentage zero that POST slash api slash checkout never sends. Copy chosen discount into the POST JSON, test string x to prove it binds, then set percentage to one hundred."

## Part 4 — Server-side parameter pollution and walkthrough (5:26–7:30)

**[5:26–5:58] L/R SPLIT — Server-side parameter pollution in query strings**
VISUAL: `[Internal API Call]` lit on `The API Proxy Chain`. Left: browser `GET /userSearch?name=peter%23foo&back=/home` -> internal call `GET /users/search?name=peter#foo&publicProfile=true` (truncates `publicProfile=true`); `name=peter%26foo=xyz` -> `&foo=xyz` injected. Right: override test `name=peter%26name=carlos` across three stacks: `PHP -> carlos (last)`, `ASP.NET -> peter,carlos (combined)`, `Node.js / Express -> peter (first)`.
DIRECTION: Animate `%23` chopping the trailing `&publicProfile=true` on the internal request, then resolve the three framework parser rules on the right.
DIALOGUE: "Server side parameter pollution is a front end server embedding your input into an internal API call without encoding, a different bug from prototype pollution. In a query string, percent two three sends a literal hash that truncates trailing parameters like publicProfile equals true. Percent two six injects an ampersand. Duplicate a name: PHP keeps the last value, Node Express the first, ASP dot NET combines both."

**[5:58–6:38] L/R SPLIT — Walkthrough: Server-side parameter pollution in a query string**
VISUAL: `PortSwigger` card (`PRACTITIONER`) `Lab: Exploiting server-side parameter pollution in a query string`. Left: `POST /forgot-password` sequence: `username=administratorx` (`Invalid username`), `username=administrator%26x=y` (`Parameter is not supported`), `username=administrator%23` (`Field not specified`), `username=administrator%26field=x%23` (`Invalid field`). Right: Intruder `username=administrator%26field=§x§%23` (`Server-side variable names` -> `username`, `email` `200 OK`), `/static/js/forgotPassword.js` (`/forgot-password?reset_token=${resetToken}`), `username=administrator%26field=reset_token%23` -> token -> reset admin -> delete `carlos` -> `LAB SOLVED`.
DIRECTION: Step through all four Repeater error clues on the left, launch the Intruder wordlist hit on the right, pivot to `forgotPassword.js` for `reset_token`, and stamp `LAB SOLVED`.
DIALOGUE: "Walk through the query string pollution lab. Send POST slash forgot password for administrator to Repeater: administrator x answers Invalid username. Append percent two six x equals y: Parameter is not supported. Send administrator percent two three: Field not specified, proving the hash truncated a field parameter. Brute force field in Intruder with the Server side variable names list: username and email answer. Read slash static slash js slash forgotPassword dot js for reset underscore token, inject field equals reset underscore token percent two three, reset the administrator password, and delete carlos."

**[6:38–7:06] L/R SPLIT — REST URL pollution and structured JSON injection**
VISUAL: `Lab: Exploiting server-side parameter pollution in a REST URL` (`PRACTITIONER`). Left: `POST /forgot-password` probes `administrator%23` / `administrator%3F` (`Invalid route`), `./administrator` (baseline), `../administrator` (`Invalid route`), `../../../../openapi.json%23` -> error exposes `/api/internal/v1/users/{username}/field/{field}`. Right: `username=../../v1/users/administrator/field/passwordResetToken%23` -> token returned -> delete `carlos`; bottom strip `JSON SSPP: name=peter","access_level":"administrator`.
DIRECTION: Climb out of the REST path with `../` on the left until `openapi.json` leaks the v1 route, pivot into `v1` for `passwordResetToken` on the right, then flash the JSON injection strip below.
DIALOGUE: "In an internal REST path, percent two three and percent three f return Invalid route, while dot slash matches the original page. In the REST URL lab, climbing out with four dot dot slashes and openapi dot json percent two three reveals slash api slash internal slash v one slash users slash username slash field slash field. forgotPassword dot js expects passwordResetToken on version one, so pivot with dot dot slash v one to steal the admin token. The same missing encoding breaks JSON sub requests."

**[7:06–7:30] QUIZ CARD — Quiz 2: diagnosing backend SSPP truncation**
VISUAL: Full-frame quiz card. Question: `On a forgot-password endpoint, username=wiener%23 returns "Field not specified", while username=wiener%26field=test%23 returns "Invalid field". What did %23 prove?` Options: `1) The database query is vulnerable to SQL injection`, `2) Input is concatenated unencoded into a backend query string, and %23 truncated a required field parameter`, `3) The server only accepts XML requests`.
DIRECTION: Hold 2 seconds on the question, slide in the three options, run a 6-second radial countdown, dim options 1 and 3, lock a checkmark onto option 2.
DIALOGUE: "Second check. On a forgot password form, username equals wiener percent two three answers Field not specified, while wiener percent two six field equals test percent two three answers Invalid field. What did percent two three prove? Six seconds. Option two: input reaches an internal query string unencoded, and the hash cut off a required trailing field parameter."

## Part 5 — Verification checklist and defenses (7:30–8:24)

**[7:30–7:56] FULL — Six-step API verification checklist**
VISUAL: Full-screen card titled `API Testing Verification Checklist` with six unticked rows: `1. Crawl traffic, mine .js files, and walk base paths to /api, /swagger, /openapi.json`, `2. Fuzz unlinked routes with api-seen-in-wild.txt and api-endpoints.txt`, `3. Probe OPTIONS, alternate HTTP verbs, and Content-Type swaps on low-priority objects`, `4. Diff GET responses against POST/PATCH bodies and run Param miner (65,536 names)`, `5. Confirm mass assignment with a type-mismatch canary before testing privilege fields`, `6. Test backend calls with %23, %26, ../, and Server-side variable names`.
DIRECTION: Fade in all six rows unticked, then lock a checkmark into each box as its clause finishes.
DIALOGUE: "Audit every API in six passes. One, trace proxy traffic, JavaScript files, and base paths for OpenAPI docs. Two, fuzz unlinked routes with api seen in wild and api endpoints wordlists. Three, test OPTIONS, alternate methods, and content types on low priority items. Four, diff GET and write JSON bodies, then run Param miner. Five, prove mass assignment with a type mismatch canary first. Six, probe internal calls with encoded hashes, ampersands, and dot dot slash."

**[7:56–8:24] L/R SPLIT — Defending The API Proxy Chain**
VISUAL: `The API Proxy Chain` with shield badges snapped onto `[Public Endpoint & Method]`, `[Parser & Object Binder]`, `[Internal API Call]`, and `[Backend Resource]`. Left `Surface & Binding`: `Lock down non-public docs; keep public specs current`, `Allowlist HTTP methods + validate Content-Type`, `Generic errors + protect all API versions`, `Allowlist updatable model fields; blocklist sensitive ones`. Right `Internal Calls`: `Allowlist safe characters`, `URL-encode / JSON-encode all user input before sub-requests`, `Validate input format and JSON schema`.
DIRECTION: Snap shields onto the four nodes, then highlight the surface and binding rules on the left and the internal encoding controls on the right.
DIALOGUE: "Lock down the chain at every boundary. Keep non public documentation off the internet, allowlist HTTP methods, validate content types, return generic errors, and protect legacy API versions. Stop mass assignment by allowlisting editable fields and blocklisting sensitive properties like isAdmin. Stop server side parameter pollution by allowlisting safe characters, encoding user input before backend sub requests, and validating structure."

## Part 6 — Recap (8:24–8:46)

**[8:24–8:46] FULL — Recap: test what the browser hides**
VISUAL: Full-frame return of `The API Proxy Chain` (`[Client / Browser] -> [Public Endpoint & Method] -> [Parser & Object Binder] -> [Internal API Call] -> [Backend Resource]`) with flaw markers cleared and four callouts beneath: `1. UI buttons hide endpoints, HTTP verbs, and JSON fields`, `2. Recon pairs docs and JS mining with Param miner and wordlists`, `3. Mass assignment binds client keys straight to internal objects`, `4. Unencoded input pollutes internal query strings and REST paths`.
DIRECTION: Light each node left to right, lock shield icons onto every arrow, land the four callouts in sequence, hold 3 seconds, then cut to end card.
DIALOGUE: "Hold The API Proxy Chain in mind whenever you test an API. What the browser hides, the backend often still accepts across docs, alternate methods, auto bound fields, and internal sub requests. Map the full surface, allowlist every method and property, encode every downstream call, and never mistake a quiet user interface for a locked down API."
