# GraphQL API Vulnerabilities — Explainer Video Script

<!--
SOURCES (fetched 2026-12-08; every CVE, report, quote and lab mechanic below traces to one of these)
PortSwigger Web Security Academy, topic page: https://portswigger.net/web-security/graphql
  (universal query, common endpoint names, GET / x-www-form-urlencoded, introspection probe and full query,
   introspection-defense bypass with spaces/newlines/commas, alias batching, CSRF conditions, prevention list,
   Clairvoyance, Apollo hideSchemaDetailsFromClientErrors)
PortSwigger labs (all 5 fetched, solutions used for exact payloads and responses):
  /web-security/graphql/lab-graphql-reading-private-posts
  /web-security/graphql/lab-graphql-accidental-field-exposure
  /web-security/graphql/lab-graphql-find-the-endpoint
  /web-security/graphql/lab-graphql-brute-force-protection-bypass
  /web-security/graphql/lab-graphql-csrf-via-graphql-api
HackerOne #291531: https://hackerone.com/reports/291531.json (zuriel, submitted 2017-11-18, disclosed
  2017-11-22; hackerone.com/graphql; first_response_time field disclosed only via introspection; closed duplicate)
HackerOne #435066: https://hackerone.com/reports/435066.json (jobert, 2018-11-06, critical 10.0; parameter
  embedded_submission_form_uuid; Ruby "SET SESSION #{key} TO #{value};"; pg_sleep timing proof; fixed same day;
  disclosed 2018-11-30; investigation concluded not exploited)
CVE-2024-40094: https://nvd.nist.gov/vuln/detail/cve-2024-40094 (NVD page; published 2024-07-30; graphql-java
  before 21.5, also 20.9 / 19.11; ENF handling in introspection queries; DoS)
Batching context: Checkmarx 2022-12-21 and Imperva 2023-09-05 (query batching / alias overloading, rate-limit
  bypass, OTP brute force); OWASP GraphQL Cheat Sheet (batching attack mitigations)
NOT CLAIMED: no specific breached company or record count is asserted beyond HackerOne's own reports (which
  state the SQL injection was not exploited). The five PortSwigger GraphQL labs do not include a SQL injection
  lab; that segment is grounded in HackerOne #435066, not in a PortSwigger lab.
-->

## Production notes

- **Runtime target:** 8:56 (within 8:00–9:00; roughly 1,330 spoken words at 152 words per minute plus two 6-second quiz holds).
- **Visual style:** Dark theme, palette owned by the visual designer. 2D flat vector diagrams, JSON request and response inspectors, a schema tree built from introspection results, alias lists that multiply like a spreadsheet, an auto-submitting HTML form, and full-frame quiz cards. No live action.
- **Layout zones:**
  - `FULL`: full-frame request-path diagram, disclosure timeline, verification checklist, recap.
  - `L/R SPLIT`: left holds the request or query, right holds the response, resolver code, or resulting data.
  - `LOWER THIRD`: one pinned invariant along the bottom strip.
  - `QUIZ CARD`: full-frame multiple choice, question, 3 numbered options, 6-second hold, reveal.
- **Recurring diagram asset:** **The GraphQL Request Path**, built in Part 1 and re-lit throughout: `[query + variables] -> [single endpoint] -> [validate against schema] -> [resolver] -> [database or service]`, with two satellites, `__schema` above validation and `suggestions` on the error path. Each lab marks the node it abuses.
- **PortSwigger lab walkthrough:** *Finding a hidden GraphQL endpoint* (lab three of the five-lab GraphQL API Vulnerabilities track), with short Repeater steps from labs one, two, four and five.

## Part 1 — Cold open, real-world impact, and the request path (0:00–1:57)

**[0:00–0:26] FULL — Cold open: one request, one hundred login attempts**
VISUAL: Left: `POST /graphql` (`json`) body `mutation {`, `bruteforce0: login(input:{password:"123456", username:"carlos"}) { token success }`, `bruteforce1: login(input:{password:"password", username:"carlos"}) { token success }`, `...`, `bruteforce99: login(input:{password:"letmein", username:"carlos"}) { token success }`, `}`. Right: response list of 100 results, 99 with `"success": false`, one with `"success": true`, `"token": "eyJhbGciOi..."`. Top-right a `429 Too Many Requests` stamp on single attempts, `200` on the batch. Bottom `Lab: Bypassing GraphQL brute force protections`.
DIRECTION: The mutation body assembles alias by alias until the list is full, the response table fills alongside it, one row glows, then the 429 and the 200 stamps land on their requests.
DIALOGUE: "One HTTP request opens this login form one hundred times. The body is a single GraphQL mutation with aliases, bruteforce zero through ninety-nine, each trying a different password for carlos from PortSwigger's authentication wordlist. The response lists every attempt, and one returns success true. No rate limiter fired, because the limiter counted requests, not operations. That is PortSwigger's Bypassing GraphQL brute force protections lab."

**[0:26–1:14] FULL — Real-world impact: HackerOne introspection, HackerOne SQLi, graphql-java DoS**
VISUAL: Three columns. Column one `HackerOne #291531`, `18 November 2017`, `Introspection query leaks sensitive graphql system information`, `hackerone.com/graphql`, `field: first_response_time`, `closed as duplicate`. Column two `HackerOne #435066`, `6 November 2018`, `SQL injection in GraphQL endpoint through embedded_submission_form_uuid parameter`, `Severity: critical 10.0`, `SELECT pg_sleep(5)`, `fixed same day, not exploited`. Column three `CVE-2024-40094`, `30 July 2024`, `graphql-java < 21.5`, `ExecutableNormalizedFields`, `fixed 21.5 / 20.9 / 19.11`.
DIRECTION: Columns land in date order, each header, then its quoted line, then its payload or version strip.
DIALOGUE: "Three disclosures trace the same arc. In November two thousand seventeen, HackerOne published report twenty-nine one five three one, where introspection on hackerone dot com slash graphql exposed fields like first underscore response underscore time that ordinary queries never returned. In November two thousand eighteen, report four three five zero six six hit HackerOne's own endpoint: a GraphQL parameter reached a PostgreSQL SET SESSION statement, and a pg sleep payload proved injection in production. HackerOne rated it critical, fixed it the same day, then confirmed it was not exploited. In July two thousand twenty-four, CVE two thousand twenty-four, four zero zero nine four showed graphql-java before twenty-one point five could be knocked over by deep introspection queries."

**[1:14–1:44] L/R SPLIT — Building The GraphQL Request Path and the no-menu restaurant**
VISUAL: Top rail builds `The GraphQL Request Path`: `[query + variables] -> [single endpoint /graphql] -> [validate against schema] -> [resolver] -> [database]`, with `__schema` attached above the validation node and `suggestions` attached to its error output. Left panel: a diner writing an order on a blank card while the kitchen reads it against an ingredient list. Right panel: `POST /graphql`, `{"query":"{ product(id:1){ name price } }"}`, then `{"data":{"product":{"name":"Camera","price":1299}}}`.
DIRECTION: Six nodes lock left to right, the satellites attach with a pulse, then the request and response pair resolves under the diagram.
DIALOGUE: "GraphQL replaces dozens of REST routes with one endpoint and one typed schema. Each request carries a query string, optional variables, and an operation name, and queries and mutations go to the same URL. The server parses it, validates it against the schema, then calls resolvers that fetch data. Picture a restaurant with no fixed menu: you write your own order and the kitchen assembles it. That flexibility is the feature and the attack surface."

**[1:44–1:57] LOWER THIRD — Three properties, three labs**
VISUAL: Lower-third strip: `One endpoint, a self-describing schema, and many operations per request`. Above it, three chips pointing at pipeline nodes: `single endpoint -> discovery`, `schema -> introspection and suggestions`, `many operations -> aliases and CSRF`.
DIRECTION: Strip slides in; the three chips light in sequence against their nodes.
DIALOGUE: "Three properties change the game. The API is usually one URL, the schema describes every field and argument, and a single HTTP request can carry many operations. Each property maps to a lab."

## Part 2 — Finding the endpoint and reading the schema (1:57–3:59)

**[1:57–2:32] L/R SPLIT — Fingerprinting a GraphQL endpoint**
VISUAL: A candidate path list `[ /graphql, /api, /graphql/v1, /api/graphql ]` above two verified probe results: `GET /api -> 400 "Query not present"`, `GET /api?query=query{__typename} -> 200 {"data":{"__typename":"query"}}`. Methods strip: `application/json`, `application/x-www-form-urlencoded`, `GET with ?query=`. Right panel: a JSON body `{"query":"{__typename}"}` -> `{"data":{"__typename":"query"}}`.
DIRECTION: Rows land one by one, the 400 row highlights as a hint, then the methods strip cycles through json, form, GET.
DIALOGUE: "Finding the endpoint is step one. Send a universal query, query open brace underscore underscore typename close brace, to common paths: slash graphql, slash api, slash graphql slash v one, slash api slash graphql. The universal query asks only for the type name, so it needs no schema knowledge. A JSON reply with data and typename means GraphQL. Then try POST with application slash json, GET with the query in the URL, and form encoding. A four hundred saying Query not present is a hint, not a dead end."

**[2:32–3:07] L/R SPLIT — Walkthrough: Finding a hidden GraphQL endpoint**
VISUAL: `PortSwigger` card (`PRACTITIONER`) `Lab: Finding a hidden GraphQL endpoint`, `You won't be able to find this endpoint by simply clicking pages in the site. The endpoint also has some defenses against introspection.` Left: `GET /api -> 400 Query not present`, then `GET /api?query=query{__typename} -> {"data":{"__typename":"query"}}`. Middle: introspection blocked, `regex: "__schema{"`, bypass rows `__schema\n{`, `__schema ,{`, `__schema {`. Right: `mutation { deleteOrganizationUser(input:{id: 3}) { user { id } } }` -> `200 {"data":{"deleteOrganizationUser":{"user":{"id":3}}}}`, `LAB SOLVED`.
DIRECTION: The 400 and universal query resolve first, the regex block flashes, the three bypass rows try in sequence with the newline one succeeding, the mutation lands, solved banner.
DIALOGUE: "Lab three is Finding a hidden GraphQL endpoint. GET slash api answers Query not present, so append question mark query equals query open brace underscore underscore typename close brace and the reply confirms a GraphQL endpoint. Introspection is blocked by a regex matching underscore underscore schema open brace. Insert a newline after the schema keyword, before the opening brace, and the regex misses while GraphQL ignores it. With the schema recovered, send the deleteOrganizationUser mutation with id three, the numeric user id straight from that dump, to remove carlos."

**[3:07–3:34] L/R SPLIT — Lab one: a field the interface never used**
VISUAL: `Lab: Accessing private GraphQL posts`, `The blog page for this lab contains a hidden blog post that has a secret password.` Left: `POST /graphql/v1` response `{"posts":[{"id":1},{"id":2},{"id":4}]}`, id 3 highlighted as missing. Right: introspection type `type BlogPost { id: Int! title: String postPassword: String }`; in Repeater `Variables: {"id": 3}` and `+ postPassword` added to the query -> `{"postPassword":"2B2tlPyJQfJDynyKME5D02Cw0ouydMpZ"}`.
DIRECTION: The id sequence lists with a gap at 3, introspection reveals the field, the query fills it, the password string types out.
DIALOGUE: "Lab one is Accessing private GraphQL posts. The blog query returns posts with sequential ids, and id three is missing. Send the request to Repeater, run introspection, and the BlogPost type has a field called postPassword that the front end never requests. Query post id three with that field added, and the response hands you the hidden post's password. The schema advertised a field the interface never used."

**[3:34–3:59] QUIZ CARD — Quiz 1: What suggestions leak**
VISUAL: Full-frame quiz card. Question: `Introspection is disabled, but the server still answers unknown fields with "Did you mean ...?" suggestions. What can an attacker recover?` Options: `1) Nothing, because suggestions are cosmetic`, `2) Field and type names, which rebuild most of the schema`, `3) The database password`.
DIRECTION: Hold 2 seconds, slide options in, 6-second radial countdown, dim 1 and 3, checkmark on option 2.
DIALOGUE: "Quick check. Introspection is disabled, but the server still returns Did you mean suggestions. What can an attacker recover? One, nothing, because suggestions are cosmetic. Two, field and type names, which rebuild most of the schema. Three, the database password. Six seconds. Option two, and Clairvoyance automates it."

## Part 3 — Introspection, field exposure, and suggestions (3:59–5:26)

**[3:59–4:33] L/R SPLIT — Introspection as a self-describing schema**
VISUAL: Left: probe `{"query":"{__schema{queryType{name}}}"}` -> `{"data":{"__schema":{"queryType":{"name":"Query"}}}}`, then the full query `query IntrospectionQuery { __schema { queryType { name } mutationType { name } types { ...FullType } directives { name } } }`. Right: Burp menu `GraphQL > Set introspection query`, then site map tree `Query`, `Mutation`, `BlogPost`, `User`, `User.password`, `User.token`.
DIRECTION: Probe resolves, full query expands into the tree, the right-click menu highlights, the tree unfolds types and fields.
DIALOGUE: "Introspection is GraphQL describing itself. The probe query open brace underscore underscore schema open brace queryType open brace name close brace close brace close brace lists root queries. The full IntrospectionQuery walks types, fields, arguments, and deprecations. Descriptions and deprecation reasons come back too, and often explain business rules better than field names. Burp inserts the query from the right-click menu, and the site map saves every query it finds. On a public API that map is documentation; on an internal one it is reconnaissance."

**[4:33–5:06] L/R SPLIT — Lab two: credentials in a resolver nobody guarded**
VISUAL: `Lab: Accidental exposure of private GraphQL fields`, `The lab contains an access control vulnerability whereby you can induce the API to reveal user credential fields.` Left: login mutation `mutation { login(input:{username:"wiener", password:"peter"}) { token } }`; site map list `login`, `getUser`. Middle: `getUser(id: 0)` -> `null`, `getUser(id: 1)` -> `{"username":"administrator","password":"8f4a2c..."}`. Right: admin panel `Users -> delete carlos` -> `carlos deleted`, `LAB SOLVED`.
DIRECTION: Mutation, site map, id zero null, id one credentials, then the delete mutation and solved banner.
DIALOGUE: "Lab two is Accidental exposure of private GraphQL fields. Login is a GraphQL mutation carrying username and password. Run introspection, save the queries to Burp's site map, and read them. A getUser query returns a user's username and password and takes a direct id. Send it with id zero, then id one, a small integer the resolver never guarded, the same weakness as the private-post lab. The response is the administrator's credentials. Log in and delete carlos. The resolver had no field-level authorization."

**[5:06–5:26] LOWER THIRD — Suggestions are a schema oracle**
VISUAL: An Apollo error box: `"Cannot query field \"passwrod\" on type \"User\". Did you mean \"password\"?"`, then a second: `Did you mean "passwordHash", "passwordUpdatedAt", or "password"?`. Beside it a tool panel `Clairvoyance` recovering `User.mfaEnabled`, `User.email`, `User.role`. Lower third: `Disable suggestions, or errors will rebuild the schema for you`.
DIRECTION: Error box appears, the suggestion list expands, the recovered field chips fill the tool panel, strip slides in.
DIALOGUE: "Suggestions appear when a query names a field that does not exist. Apollo answers with Did you mean, and the correction leaks a real field name. That is how you walk a schema with introspection off. PortSwigger's fix is to disable suggestions, and in Apollo Server four and later set hideSchemaDetailsFromClientErrors."

## Part 4 — Aliases, batching, and CSRF (5:26–6:52)

**[5:26–5:58] L/R SPLIT — Lab four: the rate limiter counts requests**
VISUAL: `Lab: Bypassing GraphQL brute force protections`, `The API endpoint has a rate limiter that returns an error if it receives too many requests from the same origin in a short space of time.` Left: three single logins -> `429`, `Retry-After: 60`. Middle: one mutation, alias rows `bruteforce0 ... bruteforce99`, each `login(input:{password:"...", username:"carlos"}) { token success }`. Right: response table 100 rows, one `true`, token highlighted, `LAB SOLVED`.
DIRECTION: 429 stamps accumulate on the left, the alias block expands to 100 rows in the middle, the response table scrolls and locks on the true row.
DIALOGUE: "Lab four is Bypassing GraphQL brute force protections. The login mutation returns token and success. After a few wrong passwords the API rate limits your origin. Instead, send one mutation holding one hundred aliases, each calling login for carlos with a different password from the authentication wordlist. Delete the variables block and the operation name first, or the batch will not parse. The limiter sees one request. The response holds one hundred results; search for true and that alias carries the token."

**[5:58–6:21] L/R SPLIT — Array batching and the one-time password**
VISUAL: Left: JSON array body `[{"query":"mutation{login(...)}"},{"query":"mutation{login(...)}"},{"query":"mutation{login(...)}"}]` -> `200` with three result objects. Right: a 6-digit OTP grid with a single request arrow spanning `000000` to `999999`, and a caption `1 HTTP request, many OTP guesses`. Sources cited: `Checkmarx, 21 December 2022`, `Imperva, 5 September 2023`, `OWASP GraphQL Cheat Sheet`.
DIRECTION: The array expands to four example objects, the arrow sweeps the OTP grid, the three source chips land.
DIALOGUE: "Aliases are not the only route. Some servers accept a JSON array of operations in one POST. Imperva and Checkmarx both document this as a rate-limit bypass, and Imperva notes the same trick slips past WAFs that count HTTP requests. Against a one-time password it turns a six digit code into one request carrying every guess."

**[6:21–6:52] QUIZ CARD — Quiz 2: What actually blocks GraphQL CSRF**
VISUAL: Full-frame quiz card. Question: `An endpoint accepts only POST with Content-Type: application/json, validates that header, and rejects form bodies. Which statement is true?` Options: `1) A cross-site HTML form can still forge the mutation`, `2) A browser cannot send that content type cross-origin without a CORS preflight, so the CSRF path is closed`, `3) Renaming the mutation to a random string closes it`.
DIRECTION: Hold 2 seconds, options in, 6-second countdown, dim 1 and 3, checkmark on option 2.
DIALOGUE: "Second check. An endpoint accepts only POST with application slash json, validates the header, and rejects form bodies. Which statement is true? One, a cross-site HTML form can still forge the mutation. Two, a browser cannot send that content type cross-origin without a CORS preflight, so the CSRF path is closed. Three, renaming the mutation closes it. Six seconds. Option two."

## Part 5 — Lab five, injection through arguments, detection and fix (6:52–8:37)

**[6:52–7:25] L/R SPLIT — Lab five: form encoding reopens CSRF**
VISUAL: `Lab: Performing CSRF exploits over GraphQL`, `The endpoint accepts requests with a content-type of x-www-form-urlencoded and is therefore vulnerable to cross-site request forgery (CSRF) attacks.` Left: body `query=mutation+changeEmail($input:+ChangeEmailInput!)+{...}&operationName=changeEmail&variables={"input":{"email":"hacker@hacker.com"}}`. Right: generated HTML ` <form action="https://LAB-ID.web-security-academy.net/graphql" method="POST">`, `<input type="hidden" name="query" value="mutation changeEmail($input: ChangeEmailInput!) {...}">`, `<input type="hidden" name="variables" value='{"input":{"email":"attacker@evil.net"}}'>`, `<script>document.forms[0].submit()</script>`, `victim email changed`.
DIRECTION: The form-encoded body resolves first, then the generated HTML, then the auto-submit and the changed email row.
DIALOGUE: "Lab five is Performing CSRF exploits over GraphQL. The email change is a mutation, and the endpoint also accepts content type x dash w w w dash form dash urlencoded, which a browser can send cross-site without a preflight. Build an HTML form posting to slash graphql with query, operationName changeEmail, and variables holding the new email, then auto submit it from the exploit server. The victim's cookie rides along, their email changes, and the response echoes the new address inside their session."

**[7:25–7:53] L/R SPLIT — Injection behind an argument: HackerOne report 435066**
VISUAL: Left: `POST /graphql?embedded_submission_form_uuid=1%27%3BSELECT%201%3BSELECT%20pg_sleep(5)%3B--%27`, timing `real 5.726s`, then `real 10.557s` for `pg_sleep(10)`. Middle Ruby code `new_parameters.each do |key, value|`, `safe_query += "SET SESSION #{key} TO #{value};"`, `connection.query(safe_query)`. Right: schema note `public schema -> data`, `secure schema -> per-user views`, `GraphQL queries secure by default`.
DIRECTION: The request and its timed response land, the code panel boxes the interpolation, the schema note explains why impact was bounded, then a `not exploited` stamp.
DIALOGUE: "Arguments are where GraphQL meets the database. PortSwigger's unsanitized arguments section starts testing at query arguments, because any argument that reaches a backend query can change it. HackerOne's report four three five zero six six is the canonical case: the embedded underscore submission underscore form underscore uuid parameter was concatenated into SET SESSION statements in Ruby, and a payload ending in SELECT pg underscore sleep five delayed the reply by five seconds."

**[7:53–8:11] LOWER THIRD — Why this track stops short of SQL injection**
VISUAL: Code panel `ALLOWED_KEYS = %w[statement_timeout lock_timeout]`, `raise unless ALLOWED_KEYS.include?(key)`, `connection.exec_params("SET SESSION #{key} TO $1", [value])`, `-> key allowlisted, value bound`. Lab list `1. private posts`, `2. field exposure`, `3. hidden endpoint`, `4. brute force`, `5. CSRF`, with a bracket around all five: `no SQL injection lab in this track`. Lower third: `Every resolver argument is an injection point until it is bound`.
DIRECTION: The prepared statement replaces the interpolated line, the lab list lands inside its bracket, then the strip slides in.
DIALOGUE: "The real fix is an allowlist for the key and a bound parameter for the value, and any resolver that interpolates either one has the same bug. The five PortSwigger labs here cover schema exposure, access control, batching, and CSRF, not injection, but the lesson transfers."

**[8:11–8:37] FULL — Detection checklist and the fix**
VISUAL: Left `Verification checklist`: `1. Fingerprint with {__typename}; note methods and content types`, `2. Run introspection; retry with newline or comma if blocked`, `3. Walk fields through suggestions and error text`, `4. Batch 100 aliases and see whether the limiter counts requests`. Right `Fix`: `Disable introspection and suggestions on private APIs`, `JSON POST only, content type validated`, `CSRF token if forms are accepted`, `Depth, alias, and operation limits`, `Rate limit by operation`, `Authorize every resolver field, parameterize every query`.
DIRECTION: Checklist ticks one by one, then the fix column lands as six stacked bars.
DIALOGUE: "Verify four things before you report: the endpoint with a universal query, the schema through introspection or suggestions, the field list through error text, and a hundred aliased attempts against the limiter. Then fix configuration and resolvers together: JSON POST only with a validated content type, introspection and suggestions off, depth and alias caps, per-operation rate limits, and authorization plus parameterized queries in every resolver."

## Part 6 — Recap (8:37–8:56)

**[8:37–8:56] FULL — Recap: a menu, a door, and a resolver**
VISUAL: Full-frame return of `The GraphQL Request Path` with the five lab markers cleared and four callouts: `1. One endpoint: fingerprint it with {__typename}`, `2. Schema is public: introspection and suggestions map it`, `3. Many operations: aliases and batching bypass request limits`, `4. Arguments reach the database: authorize and parameterize in resolvers`.
DIRECTION: Nodes light left to right, satellites fade, callouts land in sequence, hold 3 seconds, cut to end card.
DIALOGUE: "GraphQL hands the client a menu and one door. Introspection maps the menu, aliases multiply the order, form encoding opens the door to CSRF, and resolver arguments reach the database. Hide the schema, accept one content type, cap operations, and authorize every field, and these five labs stop working."
