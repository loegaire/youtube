**Title:** How JWTs Work and How They Break

**Target Runtime:** 8 minutes 15 seconds (~1,200 spoken words at 145 WPM + three 5-second quiz countdowns)

**Visual Style:** 2D flat vector graphics on a dark charcoal background (`#121418`). Color-coded syntax: **Red** (`#FF5C5C`) = Header, **Purple** (`#B366FF`) = Payload, **Cyan** (`#33D1FF`) = Signature, **Green** (`#3DDC84`) = Valid, **Amber** (`#FFB020`) = Attacker/Warning.

---

## [00:00 – 01:15] Part 1: Why JWT Was Invented

 VISUAL:

A browser on the left sends a `POST /login` request to a single server on the right. The server inserts a row into a database cylinder labeled `Sessions DB` (`session_id: 8f9a2 | user: alex`) and returns a cookie (`SID=8f9a2`) to the browser.

 NARRATOR:

To see why JSON Web Tokens exist, look at how web login worked before them. When you logged into a site, the server generated a random session ID, saved it in a database next to your user ID, and sent that session ID back to your browser in a cookie. Every time you clicked a link or loaded a page, your browser sent that cookie back, and the server queried the database to figure out who you were.

 VISUAL:

The single server splits into six application servers behind a load balancer, alongside three separate microservices labeled `Billing`, `Profile`, and `Notifications`. Red arrows fire from every service toward the single `Sessions DB` cylinder, which turns red and displays `LATENCY: 940ms`.

 DIRECTION: Speed up the incoming request arrows so the database bottleneck is obvious.

 NARRATOR:

That setup is completely fine when you run one server, because the database sits right there and handles the load easily. Once you scale up to multiple servers behind a load balancer, or split your backend into separate services for billing, profiles, and notifications, every single incoming request forces a network call back to that central session store. If the session database slows down or goes offline, the entire application stalls, and sharing sessions across different domains becomes a real headache to configure.

 VISUAL:

Clear the screen and show two diagrams side by side. On the left, a server checks a central database for every incoming user request (`Stateful Session`). On the right, a user hands a signed token to three different servers, and each server validates the math locally with a green checkmark (`Stateless JWT`).

 NARRATOR:

JSON Web Tokens, defined in RFC 7519, solve this by moving the session data off the server and into a signed token that lives on the client. When you log in, the authentication server packs your user ID, role, and expiration time into a token, signs it with a cryptographic key, and hands it to your browser. Whenever you make a request, any server that knows the key can verify the signature locally in memory without ever touching a database.

---

## [01:15 – 02:55] Part 2: How a JWT Is Built

 VISUAL:

A full JWT string animates across the center of the screen:

`eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiI0MiIsInJvbGUiOiJ1c2VyIiwiZXhwIjoxNzgwMDAwMDAwfQ.SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c`

The two dots expand and highlight in white, separating the string into Red, Purple, and Cyan segments.

 NARRATOR:

Under the hood, a JWT is a plain text string made of three Base64URL-encoded sections separated by periods.

 VISUAL:

The **Red** segment unfolds into a JSON card:

```json
{
  "alg": "HS256",
  "typ": "JWT"
}

```

Then the **Purple** segment unfolds beside it:

```json
{
  "sub": "42",
  "role": "user",
  "exp": 1780000000
}

```

 NARRATOR:

The first section is the header, which declares the token type and the signing algorithm used to create it, such as `HS256`. The second section is the payload, which carries the actual data called claims—things like the user's subject ID, their permission role, and a Unix timestamp showing when the token expires.

 VISUAL:

The Red and Purple strings flow into a box labeled `HMAC-SHA256` alongside a gold key labeled `SERVER SECRET`, producing the **Cyan** signature block at the bottom. An amber cursor then changes `"role": "user"` to `"role": "admin"`, causing the recomputed signature to turn red and fail comparison.

 NARRATOR:

The third section is the signature. To build it, the server takes the encoded header and the encoded payload, combines them with a secret key, and runs them through the signing algorithm. When the token comes back on a later request, the server runs that exact same calculation and compares the result to the signature attached to the token. If anyone alters even a single letter in the payload—like changing `user` to `admin`—the math comes out completely different and the server rejects the request.

 VISUAL:

Screen dims and an amber **QUIZ #1** card slides in. It displays a decoded payload:

```json
{
  "sub": "42",
  "email": "alex@mail.com",
  "api_key": "sk_live_99812"
}

```

Question text: *"If someone intercepts this JWT from browser storage or a log file, can they read `api_key` without knowing the server's secret?"*

A 5-second circular timer counts down.

 SFX: Quiet 5-second tick, followed by a soft chime.

 NARRATOR:

Before we go further, take five seconds to check your understanding on this example. Suppose a developer puts an API key inside this payload, and an attacker grabs the token from a log file. Can the attacker read that `api_key` without knowing the server's signing secret? *(5-second pause)*

 VISUAL:

A green **YES** badge appears. The Purple string drops into a browser console running `atob()` and immediately prints the readable JSON.

 NARRATOR:

They can read it immediately, because Base64URL only encodes the JSON so it travels safely inside HTTP headers and URLs without breaking anything. Standard JWTs provide zero encryption on their own, so anyone holding the string can decode the header and payload in one line of JavaScript. You should keep passwords, API keys, and sensitive personal data completely out of a regular JWT payload.

 VISUAL:

Split screen showing **Symmetric (`HS256`)** on the left (one gold key shared by both Auth Server and API Server) and **Asymmetric (`RS256` / `ES256`)** on the right (Auth Server holds a locked gold Private Key; three API services hold open silver Public Keys).

 NARRATOR:

You also need to know the two ways signing keys work. Symmetric algorithms like `HS256` use one shared secret to both sign and verify tokens, which works when a single backend handles both jobs. Asymmetric algorithms like `RS256` or `ES256` use a private key on the authentication server to sign tokens, while every other microservice gets a copy of the public key so they can verify tokens without ever gaining the ability to forge new ones.

---

## [02:55 – 05:45] Part 3: Five Ways JWTs Break

 VISUAL:

Amber section title: **5 WAYS JWTS BREAK**. A code editor opens with a Node.js middleware snippet:

```js
const user = jwt.decode(req.headers.authorization);
if (user.role === 'admin') allowAccess();

```

The `.decode(` call highlights in red.

 NARRATOR:

When JWT authentication gets breached in real applications, the underlying cryptography almost always held up fine, and the actual bug came from how the server verified the token. The simplest mistake is calling `decode()` instead of `verify()`. Most JWT libraries provide a `decode()` helper that parses the Base64 text without checking the signature at all. If a developer accidentally uses `decode()` inside authentication middleware, an attacker can change their role to `admin`, leave the signature blank or corrupted, and gain full access.

 VISUAL:

The Header JSON card slides in. An attacker replaces `"HS256"` with `"none"`, deletes the Cyan signature block so the token ends in a trailing period (`header.payload.`), and sends it through a server gate that lights up green.

 NARRATOR:

The second classic bug is the `alg: none` attack. Early versions of the JWT standard allowed `"alg": "none"` for unsigned tokens, so some older libraries and custom validators trusted whatever algorithm the incoming header asked for. An attacker simply sets the header algorithm to `none`, edits the payload to `admin`, removes the signature while keeping the trailing dot, and sends it in. If the server obeys the header blindly, it skips signature verification completely and accepts the forged token.

 VISUAL:

Amber **QUIZ #2** card drops in. It shows a server using `RS256` with its public key available at `/.well-known/jwks.json`, and this verification code:

```js
const publicKey = fs.readFileSync('public.pem');
const payload = jwt.verify(token, publicKey);

```

Question text: *"This developer properly called `jwt.verify()` instead of `decode()`. How can an attacker still forge an admin token?"*

5-second timer counts down.

 SFX: 5-second tick, followed by a chime.

 NARRATOR:

Here is your second quiz, and this one shows up constantly in security audits and CTF challenges. This server signs tokens with `RS256` and publishes its public key at `jwks.json`. The developer remembered to call `jwt.verify()`, passing in the token and the public key. Look closely at that second line and take five seconds to spot how an attacker can still forge an admin token. *(5-second pause)*

 VISUAL:

A red bracket highlights the missing options object in `jwt.verify(token, publicKey)`. An animation shows the attacker downloading `public.pem`, changing the token header from `"RS256"` to `"HS256"`, and signing their forged admin payload using `public.pem` as a plain HMAC secret.

 NARRATOR:

This vulnerability is called algorithm confusion, and it happens because the developer forgot to specify an allowed algorithm list inside `verify()`. Since the library reads the algorithm straight from the untrusted token header, the attacker downloads the server's public key, switches the header from `RS256` to `HS256`, and signs their forged admin payload using that public key as a symmetric HMAC secret. When the server receives the token, it sees `HS256`, passes `public.pem` into the HMAC verifier, and watches the signature match cleanly.

 VISUAL:

A terminal runs `hashcat -a 0 -m 16500 jwt.txt rockyou.txt`. The speed counter climbs to `45,000,000 hashes/sec`, and a green line prints `Secret found: secret123`.

 NARRATOR:

The fourth failure mode is using a weak secret with `HS256`. Because a JWT carries all of its own data and signature, an attacker only needs to capture one valid token and take it offline. They can run a cracking tool like Hashcat against a wordlist at tens of millions of guesses per second without ever triggering rate limits on your server. If your signing secret is a short word or a leftover string from a tutorial, it gets cracked in seconds, and the attacker can mint valid tokens for any account in your system.

 VISUAL:

Zoom into a Header JSON containing `"kid": "../../../../dev/null"`. An arrow traces it into `readFile("/keys/" + header.kid)`, which resolves to `/dev/null` and returns an empty string `""`.

 NARRATOR:

The fifth issue is header parameter injection. JWT headers can include extra fields like `kid` for Key ID or `jku` for JWK Set URL so the server knows which key to load for verification. If your backend feeds `kid` directly into a file path, an attacker can traverse up to `/dev/null` on Linux, which always reads as an empty file, and sign their forged token with an empty string. If `kid` goes straight into a database query, you end up with SQL injection, and if the server blindly fetches any URL inside `jku`, an attacker can host their own public key on their own server and point your backend straight to it.

---

## [05:45 – 07:35] Part 4: What to Check When Auditing or Testing JWTs

 VISUAL:

A four-item verification checklist appears on screen. Each item highlights and checks off in green as it is explained.

 NARRATOR:

Whenever you are reviewing production code or working through a JWT security challenge, you can verify the implementation by walking through four concrete checks.

 VISUAL:

**Check 1: Signature & Algorithm Pinning.**

Code snippet shows the fixed call:

```js
jwt.verify(token, publicKey, {
  algorithms: ['RS256']
});

```

Red Xs appear over `alg: none`, `HS256`, and untrusted `jku` URLs.

 NARRATOR:

First, confirm that the server verifies the signature on every protected route and enforces a strict, hardcoded allowlist of expected algorithms. The token's own header should never dictate how the server validates it. If you use `HS256`, make sure the secret is at least 32 random bytes from a cryptographic generator, and if you look up keys via `kid`, match the ID against a fixed allowlist of known keys rather than raw file paths or SQL queries.

 VISUAL:

**Check 2: Standard Claims.**

Badges for `exp`, `nbf`, `iss`, and `aud` appear. Below them, a token carrying `aud: "chat-app"` hits `billing-api` and gets bounced back in red.

 NARRATOR:

Second, verify that the server validates the standard claims inside the payload. Every access token needs an `exp` timestamp so it eventually dies, and the server should check both `iss` for the expected issuer and `aud` for the intended audience. If an API skips the audience check, a legitimate token minted for your chat service can be replayed against your billing service and accepted as valid.

 VISUAL:

**Check 3: Client Storage & Transport.**

Left side shows `localStorage.getItem('jwt')` with an `XSS Script` icon extracting the token. Right side shows `Set-Cookie: token=...; HttpOnly; Secure; SameSite=Strict` blocking the script.

 NARRATOR:

Third, check how the client stores and sends the token. Saving JWTs in `localStorage` leaves them exposed to any cross-site scripting bug on the page, because injected JavaScript can read them right out of storage. Storing the token in an `HttpOnly`, `Secure`, `SameSite` cookie keeps client-side scripts from touching it directly, and you should also make sure tokens are never placed in URL query strings where they leak into browser history and proxy logs.

 VISUAL:

Amber **QUIZ #3** card slides in. Animation shows an employee fired at 10:00 AM whose admin JWT has an `exp` set for seven days from now. IT deletes their account from the login database, and the employee logs out in the browser, having already copied the JWT string to a text file.

Question text: *"Can they still call `/api/delete-all` at 10:05 AM, and how do you architect around this?"*

5-second timer counts down.

 SFX: 5-second tick, followed by a chime.

 NARRATOR:

Here is the final quiz. Suppose an employee is fired at 10 AM while holding an admin JWT that expires in seven days. IT deletes their user row from the auth database, and the employee logs out in their browser, except they already copied the JWT string to a notepad. Can they still call your admin API five minutes later, and what is the standard way to prevent this? Take five seconds. *(5-second pause)*

 VISUAL:

Green **YES** badge appears, followed by an architecture diagram:

* **Access Token (JWT):** `exp: 15 min`
* **Refresh Token:** `HttpOnly` cookie, stored in DB, rotated on use, revocable.

 NARRATOR:

They still have full admin access for the entire week, because stateless servers validate the signature locally and never ask the database whether that user was deleted. That brings us to Check 4: planning for revocation. Keep JWT access tokens short-lived—around 5 to 15 minutes—and pair them with a server-tracked refresh token stored in an `HttpOnly` cookie with refresh token rotation. If your app requires an instant kill-switch before those 15 minutes expire, you will need to add a small Redis denylist for revoked token IDs.

---

## [07:35 – 08:15] Part 5: Choosing Between JWTs and Sessions

 VISUAL:

A clean two-column comparison table fades in:

* **Best fit for JWTs:** Microservices, OAuth 2.0 / OpenID Connect, Cross-domain APIs, Short-lived authorization.
* **Best fit for Server Sessions:** Single monolithic backends, Banking/high-security apps needing instant forced logout, Simpler state management.

 NARRATOR:

Because of that revocation tradeoff, JWTs only make sense when you actually need what they give you. They shine when multiple independent services or domains need to verify user identity without hammering a single central database, or when you are implementing standards like OAuth 2.0 and OpenID Connect. If you are building a single-backend web application where instant logout and simple session control matter more than horizontal statelessness, a standard `HttpOnly` session cookie backed by Redis or Postgres is easier to manage and gives you far fewer ways to introduce subtle security bugs.

 VISUAL:

The three-color JWT graphic (`Red . Purple . Cyan`) fades back in cleanly, followed by an end card summarizing the four checks: *Verify Signature • Pin Algorithm • Validate Claims • Keep Short-Lived*.

 SFX: Clean resolving synth chord.

 NARRATOR:

Keep those four checks in mind—verify the signature, pin the algorithm, validate your claims, and keep tokens short-lived—and you will avoid almost every JWT mistake in production.
