# OAuth stage plan v5 — dense facsimiles, per-block rationale

> **Superseded by the SCALE rebuild (v4 pipeline).** The current plan, scene
> architecture and verified numbers live in `README.md` and `SCALE-REPORT.md`.
> This file is kept as history for the per-block metaphor reasoning.

**Standard:** REAL-WORLD MATERIAL MANDATE + the 2026 density review. Every
named disclosure, product or lab page is a researched facsimile; every
technical beat shows the actual message. Six panels per material block, each
element carrying 2+ concrete strings, and a beat map where no target is used
twice in a row.

**Numbers:** 15 blocks / **48 elements** / **297 material strings** / 261 beats
(0.464/s over 562.567 s) / 10 recorded sources.

**New mechanics**
- `reveal` marks: a line/row/passage starts at 55 % ink and each beat that
  targets it lifts it to full ink (and leaves it there). The stage resolves
  progressively instead of re-highlighting a finished picture.
- **trail tags**: every beat leaves a numbered annotation at the target
  (`01…26`), so the beat count is visible as an accumulating layer.
- **unique-target walk**: when a block has at least as many targets as beats the
  emitter assigns each target exactly once; a post-pass rejects any beat that
  would repeat the previous beat's (element, target).
- **phase windows**: each panel declares the fraction of the block it belongs to
  (`phase: [0.38, 0.70]`), so a lexical tie cannot put the March quote on the
  October column. All six material blocks
  now report `distinct == beats` and `consecutive duplicates == 0`.

---

## 1 — Cold open (6 elements, 14 beats, 14 distinct)
`lab` ArticleCard (PortSwigger / APPRENTICE / real lab title + description) ·
`login` BrowserScreen (`LAB-ID.web-security-academy.net/my-account`, `Log in
with social media`, `wiener:peter`) · `authreq` CodePanel (`GET /auth?client_id=...
&response_type=token`, `&redirect_uri=...`, `&scope=openid%20profile%20email`) ·
`authres` CodePanel (`HTTP/1.1 302 Found`, `Location: .../oauth-callback#access_token=eyJ...`) ·
`body` CodePanel (`{"email": "wiener@normal-user.net", "username": "wiener", "token": "4f9c8a..."}`, `email` boxed) ·
`session` CodePanel (`GET /my-account`, `200 OK`, `Signed in as: carlos`).
Source: PortSwigger implicit-flow lab.

## 2 — Real-world impact (6 elements, 20 beats, 20 distinct)
Three ArticleCards over three chain panels.
Booking — Salt Labs, 2 March 2023, headline `Traveling with OAuth — Account
Takeover on Booking.com`, passages on the three gaps; chain: `redirect_uri=https://account.booking.com/`,
`oauth2/authorize?.../settings/oauth_callback`, `response_type=code, token`,
`#code=...&token=... -> attacker.com`.
Descope — 20 June 2023, `nOAuth: How Microsoft OAuth Misconfiguration…`,
passages `the email claim is both mutable and unverified` and `merging user
accounts results in full account takeover`; chain: `sub: attacker object id`,
`email: omer@descope.com`, `tenant: l33th4x0r.onmicrosoft.com`, `merge by email
-> victim session`.
Grammarly — 24 October 2023, `Oh-Auth — Abusing OAuth to take over millions of
accounts`, passages on Grammarly/Vidio/Bukalapak and “hundreds of millions”;
chain: `token minted for app 92356 (Vidio)`, `GET /me (Grammarly) Authorization:
Bearer`, `200 OK -> victim profile`, `no audience check`.

## 3 — Dance build (3 elements, 13 beats)
DanceBand + valet-key MetaphorScene + `GET /api/contacts` CodePanel. Abstract
mechanism; unchanged staging, now with trail tags.

## 4 / 5 — Auth vs authn, implicit vs PKCE (1 element each, 10 / 19 beats)
MetaphorScene only: the concept *is* the metaphor. These are the blocks where
target reuse still happens (4–7 actor targets); the post-pass guarantees no
two consecutive beats sit on the same actor, but the same actor recurs later.

## 6 — Walkthrough (6 elements, 24 beats, 24 distinct)
Lab card · `proxy · HTTP history` StatusTable (4 rows, `#access_token in
fragment` … `session cookie`) · `GET /auth` request · `POST /authenticate ·
Repeater` body with `email` boxed · `302 Found` + `Set-Cookie: ***` + `Signed in
as: carlos` · `backend` (`provider.validToken(req.body.token)`, `-> true`,
`createSession(req.body.email)`, footer `LAB SOLVED`).

## 7 — Quiz 1 (1 element, 11 beats)
QuizCard; format repeats by design.

## 8 — redirect_uri bypasses (6 elements, 26 beats, 26 distinct)
**Three lab cards** (redirect_uri, open redirect, proxy page) + the full
authorization URL (`client_id`, `redirect_uri`, `/oauth-callback/../post/next?path=`,
`https://exploit-server.net/exploit`) + the probe panel (`https://client.app.attacker.test (prefix)`,
`https://evil.client.app (wildcard)`, `/oauth-callback/../post?postId=1 (traversal)`,
`?code= leaked in Referer + history`) + the fragment/postMessage panel (`302`,
`Location: ...#access_token=eyJ...`, `window.location = '/?'+document.location.hash.substr(1)`,
`parent.postMessage(location.href, '*')`).

## 9 — Takeover patterns (6 elements, 24 beats, 24 distinct)
Forced-linking lab card · Descope QuoteBanner (Omer Cohen, 20 June 2023) ·
`azure claim` FieldTable with **five rows**: `sub` (attacker object id), `email`
(`omer@descope.com`, mutable/unverified), `tenant` (`l33th4x0r.onmicrosoft.com`),
`iss` (`https://sts.windows.net/`, issuer-not-identifier), `merge` (`find user
by email -> victim session`) · `redirect_uri allowlist` (`*.company.com`,
`CNAME old-promo.company.com -> unclaimed cloud app`, `?code=`) · `GET
/oauth-linking?code=attacker_code` (`state: (missing)`, `drop the request ->
code stays valid`) · iframe panel (`<iframe src="/oauth-linking?code=attacker_code">`,
`admin profile -> attacker social login`, `Signed in as: admin`, `LAB SOLVED`).

## 10 — Provider SSRF (6 elements, 17 beats, 17 distinct)
SSRF lab card · discovery BrowserScreen (`issuer`,
`registration_endpoint: ".../reg"`) · `POST /reg` (`POST /reg HTTP/1.1`,
`Content-Type: application/json`, `"redirect_uris"`) · `logo_uri` panel
(`"logo_uri": "http://169.254.169.254/latest/meta-data/iam/...`,
`-> GET /client/CLIENT-ID/logo`) · the logo fetch (`GET /client/CLIENT-ID/logo`,
`200 OK`, metadata path) · `metadata` (`"AccessKeyId"`, `"SecretAccessKey"`,
`"Token"`).

## 11–15 — Detection route, checklist, lockdown, Quiz 2, recap
Metaphors / quiz / recap. Unchanged content; trail tags only.

---

## Validation (static; no render)

| check | result |
|---|---|
| blocks | 15/15 aligned with the script |
| elements | **48** (10 ArticleCard, 22 CodePanel, 2 BrowserScreen, 1 StatusTable, 1 FieldTable, 1 QuoteBanner, 6 MetaphorScene, 2 DanceBand, 1 Checklist, 2 QuizCard) |
| material strings | **297**; 295 in VISUAL, 85 also traced to a source phrase, 0 unsourced |
| echo | max cue 0.40 (block 5, untouched metaphor), max beat 0.18; material blocks 0.03–0.25 |
| distinct identity | 13 unique non-quiz signatures |
| beat/material | material blocks 1,2,6,8,9,10: **distinct == beats**; all 15 blocks: **0 consecutive duplicates** |
| timing | 261 beats, sum(D) = 562.567 s = narration |
| build | `tsc --noEmit` PASS · `npm run build` PASS |

## Honest limits

- Blocks 3/4/5/7/11/12/13/14 are single-element metaphor/quiz stages; they obey
  the no-consecutive-repeat rule but reuse actors later. The 6–10 element
  density applies to the material blocks, where it is now met exactly (6 each).
- `reveal` dims unrevealed lines to 55 %, not to invisible: in a block with more
  lines than beats (block 1: 14 beats / 21 targets) some lines stay recessed —
  legible, but never lifted. That is intentional (the narration only annotates
  what it discusses) and is the one place where “every line revealed” is not
  literally true.
- `FieldTable`, dense slots (`e00-e05`, `f00-f12`), reveal marks and trail tags
  are new renderer code; they compile and the plan validates, but nothing has
  been rendered/eyeballed yet.
- No master render in this pass, per instruction.
