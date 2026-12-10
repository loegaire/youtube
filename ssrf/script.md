## Video Blueprint: *The Bouncer & The Inside Job — CORS and SSRF Explained*

**Target Runtime:** 8:00 (approx. 1,150–1,250 spoken words at ~150 WPM + quiz countdown pauses)

**Visual Style:** Clean vector motion graphics on a dark slate canvas (`#0F172A`), color-coded network packets (Blue = Safe/Allowed, Amber = Preflight/Check, Red = Blocked/Exploit), and split-screen HTTP header overlays.

---

## Act 1: Web Application Theory & The Browser's Trust Model (0:00 – 1:15)

### 0:00 – 0:30 | The Hook

* **Visual:** Split-screen animation. On the left, a sleek browser window acts as a velvet-rope club bouncer checking IDs. On the right, a cloud server inside a high-security vault happily hands a stack of secret keys to a stranger through a mail slot.
* **Narration:** "Every time you open a web app, two completely different security models are fighting to keep your data safe. On the client side, your browser acts like a paranoid bouncer—that’s where **CORS** lives. On the server side, there is no browser bouncer at all—and if you trick a server into fetching the wrong URL, you get **SSRF**. In the next eight minutes, we’re going under the hood of both, from raw HTTP packets to a real-world cloud breach."

### 0:30 – 1:15 | Anatomy of a Web Request & "The Origin"

* **Visual:** A browser window loads `[https://mybank.com](https://mybank.com)`. Animated packets fly from the server back to the browser: `index.html`, `app.js`, and a glowing golden key labeled `Set-Cookie: session_id=9f8a`. The key drops into a "Cookie Jar" stamped `mybank.com`. Next, the URL `[https://mybank.com:443/dashboard](https://mybank.com:443/dashboard)` explodes into three highlighted blocks:
* **Scheme:** `https://`
* **Host:** `mybank.com`
* **Port:** `:443`
* *(The path `/dashboard` fades into gray.)*


* **Narration:** "To understand browser security, you first have to understand how browsers treat identity. When you log into your bank, the server hands your browser a session cookie. From that moment on, your browser automatically attaches that cookie to every single request headed back to that domain. Now, how does the browser decide which websites are 'the same' and which are strangers? It uses an **Origin**—a strict tuple of three things: the **scheme**, the **domain**, and the **port**. Change the path from `/login` to `/balance`? Same origin. Change `https` to `http`, or port `443` to `8443`? Completely different origin."

---

## Act 2: Why CORS Exists & What It Prevents (1:15 – 2:45)

### 1:15 – 2:00 | Real Situation #1: The Two-Tab Trap

* **Visual:** Two browser tabs sit side by side.
* **Tab 1:** `[https://mybank.com](https://mybank.com)` (Green padlock, active session cookie).
* **Tab 2:** `[https://free-prizes.evil](https://free-prizes.evil)` (Red skull icon).
* Inside Tab 2, a code block types itself out:
```javascript
fetch("https://mybank.com/api/account-balance", {
  credentials: "include"
}).then(res => res.json()).then(stealData);

```


* A red packet shoots from Tab 2 to `mybank.com`, picks up the golden cookie on the way out, and `mybank.com` returns `200 OK { "balance": "$42,500" }`. Right before the response enters Tab 2's JavaScript engine, a glowing blue shield labeled **SOP** slams down and vaporizes the data.


* **Narration:** "Picture this real-world scenario. You’re logged into `mybank.com` in Tab 1. In Tab 2, you click a shady link to `free-prizes.evil`. That shady site runs JavaScript to `fetch()` your bank’s API. Because browsers automatically attach cookies to requests for `mybank.com`, your bank actually *processes* the request and sends your balance back. So why doesn’t the attacker get your money? Because of the **Same-Origin Policy (SOP)**. SOP is the browser's default isolation wall: it lets sites send certain cross-origin requests, but it strictly blocks JavaScript on one origin from *reading* the response from another."

### 2:00 – 2:25 | Enter CORS: The Controlled Exception

* **Visual:** The solid blue SOP wall slides open a narrow glass window. A new tab (`[https://app.company.com](https://app.company.com)`) sends a request to `[https://api.company.com](https://api.company.com)`. The API responds with a glowing green stamp: `Access-Control-Allow-Origin: [https://app.company.com](https://app.company.com)`. The browser bouncer inspects the stamp, nods, and passes the JSON to JavaScript.
* **Narration:** "Here’s the catch: modern web apps *need* to talk across origins—like your frontend on `app.company.com` calling your backend on `api.company.com`. That’s why **CORS**—Cross-Origin Resource Sharing—exists. Developers often think CORS is a security wall blocking them. It’s actually the exact opposite. SOP is the wall; CORS is the permission slip the server hands the browser to poke a safe, controlled hole through it."

### 2:25 – 2:45 | Viewer Quiz #1

* **Visual:** Screen dims; a 5-second radial timer ticks down with upbeat synth music.
* **Question:** *Your page at `[https://shop.com/cart](https://shop.com/cart)` runs `fetch()` to `[https://shop.com:8443/api/pay](https://shop.com:8443/api/pay)`. Does CORS apply, and does SOP stop the request from reaching the server?*
* **Options:** A) No CORS needed; same domain. | B) CORS applies; SOP blocks the request before it leaves the browser. | C) CORS applies; for a simple request, the server still receives it, but the browser blocks JS from reading the response.


* **Narration:** "Quick check—pause if you need a second. Your frontend at `[https://shop.com](https://shop.com)` calls `[https://shop.com:8443](https://shop.com:8443)`. Does CORS apply? ... Time’s up! The answer is **C**. Different port means a different origin. And remember: for simple requests, SOP doesn’t necessarily stop the request from hitting the server—it stops the browser from letting JavaScript read the response. That’s also why CORS is *not* a replacement for CSRF protection!"

---

## Act 3: How the Browser Fetches JS, Simple Requests & Preflights (2:45 – 4:30)

### 2:45 – 3:30 | How the Browser Fetches Scripts, Images, and `fetch()`

* **Visual:** A three-lane highway inside the browser’s rendering engine:
* **Lane 1 (`<img>`, `<script src="[cdn.com/lib.js](https://cdn.com/lib.js)">`):** Packets zoom across origins without CORS headers. A padlock icon appears over `<script>` showing "Execute Only — Can't read raw source text."
* **Lane 2 (`<script type="module">`, Web Fonts, `<canvas>`):** A CORS checkpoint gate drops down; requires `Access-Control-Allow-Origin`.
* **Lane 3 (`fetch()` / `XMLHttpRequest`):** Full CORS inspection booth.


* **Narration:** "Wait—if cross-origin requests are restricted, how does your browser load jQuery from a CDN or images from another server? Browsers treat **embedding** differently from **reading**. Classic `<script>` and `<img>` tags can fetch and execute or render cross-origin resources without CORS, because your page's JavaScript can't directly read the raw bytes—try reading pixel data off a cross-origin image on a `<canvas>`, and the browser 'taints' the canvas to lock you out. Modern features like ES JavaScript modules (`<script type="module">`), web fonts, and `fetch()` calls, however, are strictly governed by CORS."

### 3:30 – 4:10 | Simple Requests vs. The `OPTIONS` Preflight

* **Visual:** A flowchart splits into two paths:
* **Top Path (Simple Request):** `GET` / `HEAD` / `POST` + only safe headers (`text/plain`, `multipart/form-data`, `application/x-www-form-urlencoded`). Single arrow directly to server.
* **Bottom Path (Preflighted Request):** `DELETE /api/user/42` with `Content-Type: application/json` and `Authorization: Bearer ...`.
1. An Amber scout drone labeled `OPTIONS` flies ahead with headers:
* `Origin: [https://app.company.com](https://app.company.com)`
* `Access-Control-Request-Method: DELETE`
* `Access-Control-Request-Headers: Authorization, Content-Type`


2. Server replies `204 No Content` with `Access-Control-Allow-Methods: DELETE` and `Access-Control-Max-Age: 86400` (cached for 24h).
3. Only *then* does the real `DELETE` packet launch.




* **Narration:** "When JavaScript triggers a cross-origin `fetch()`, the browser asks: *Is this a Simple Request?* If it’s a `GET`, `HEAD`, or `POST` with basic content types like plain text or form data and no custom headers, the browser sends it immediately. Anything spicier—like a `DELETE` request, a JSON body, or an `Authorization` header—triggers a **Preflight**. Before sending the real request, the browser fires an automatic `OPTIONS` request to ask the server, *'Hey, `app.company.com` wants to send a `DELETE` with an auth token—are you cool with that?'*. If the server doesn't explicitly say yes, the real request never even leaves your machine."

### 4:10 – 4:30 | Viewer Quiz #2 (The Misconfiguration Trap)

* **Visual:** Two server configs appear side by side with a 5-second countdown:
* **Config A:**
```http
Access-Control-Allow-Origin: *
Access-Control-Allow-Credentials: true

```


* **Config B (Dynamic Reflection):**
```http
Access-Control-Allow-Origin: https://free-prizes.evil  (copied from Request Origin)
Access-Control-Allow-Credentials: true

```


* **Question:** *Which configuration actually lets an attacker steal authenticated user data?*


* **Narration:** "Time for Quiz 2. A tired developer wants to 'just make CORS work.' Which of these two configs lets an attacker steal logged-in user data? ... Ready? It’s **Config B**! Browsers explicitly reject the wildcard `*` combined with `Credentials: true` as a safety net. So developers often write middleware that blindly copies the incoming `Origin` header into `Access-Control-Allow-Origin`. That completely disables SOP and hands any malicious website full authenticated read access. Trusting `Origin: null` with credentials creates the exact same hole."

---

## Act 4: Flipping the Perspective — Server-Side Request Forgery (4:30 – 6:30)

### 4:30 – 5:00 | Leaving the Browser Behind

* **Visual:** The camera zooms out from the user's browser, flies across the public internet, passes through a glowing orange Firewall ring, and lands inside a private Cloud VPC (`10.0.0.0/16`). Inside are three locked boxes: `Web App Server`, `Internal Admin Panel (127.0.0.1:8080)`, and `Cloud Metadata Service (169.254.169.254)`.
* **Narration:** "Everything we just covered only works because the **browser** enforces it. Now forget the browser. What happens when we trick the *server itself* into making HTTP requests? Servers don’t have a Same-Origin Policy. They don’t care about CORS headers. And worse—they live *inside* your private network, behind the firewall. That is **SSRF: Server-Side Request Forgery**."

### 5:00 – 5:55 | Real Situation #2: The Avatar Importer & The Cloud Heist

* **Visual:** A web app UI shows a profile settings box: *"Import Avatar from URL."*
* **Normal flow:** User submits `[https://cdn.photos.com/cat.png](https://cdn.photos.com/cat.png)`. The Web App Server fetches the image and returns it.
* **Attack flow:** An attacker intercepts the request in a proxy and changes the JSON payload:
```http
POST /api/fetch-avatar HTTP/1.1
Host: app.acme.com

{"url": "http://169.254.169.254/latest/meta-data/iam/security-credentials/prod-role"}

```


* Inside the VPC, the Web App Server acts like an obedient receptionist. It walks right past the firewall, queries the AWS Instance Metadata IP (`169.254.169.254`), grabs temporary AWS Access Keys, and pipes them straight back into the attacker's HTTP response.


* **Narration:** "Let’s walk through a real-world scenario. Suppose Acme Corp builds a harmless feature: paste an image URL, and the backend fetches it to set your profile picture. From the outside, an attacker can’t reach Acme’s internal admin panel on `127.0.0.1` or its cloud metadata service. So the attacker simply passes `[http://169.254.169.254/latest/meta-data/](http://169.254.169.254/latest/meta-data/)` as their avatar URL. That magic link-local IP is used by cloud providers like AWS to hand out temporary IAM credentials to the server. The server doesn't question it—it fetches the secret keys and hands them right back to the attacker. This exact class of SSRF-to-metadata attack was at the heart of the 2019 Capital One breach, exposing over 100 million customer records."

### 5:55 – 6:30 | Blind SSRF & Bypass Tricks

* **Visual:** Rapid-fire visual cards slide across the screen:
1. **Blind SSRF:** Server fetches `http://internal-db:6379`, returns only `200 OK` (no body), while a stopwatch measures response time differences to map open ports.
2. **Scheme Abuse:** `file:///etc/passwd` reads local server files.
3. **Filter Bypasses:** `127.0.0.1` morphs into decimal `[http://2130706433/](http://2130706433/)`, then into a `302 Redirect` from `[https://evil.com/pic.png](https://evil.com/pic.png)` $\rightarrow$ `[http://169.254.169.254/](http://169.254.169.254/)`.


* **Narration:** "Even if the server doesn't show you the response body, **Blind SSRF** still lets attackers scan internal ports by measuring response times or triggering out-of-band DNS callbacks. And if the server’s HTTP library supports other schemes, an attacker can swap `https://` for `file:///etc/passwd` to read local files."

---

## Act 5: Final Quiz & Defense in Depth (6:30 – 8:00)

### 6:30 – 7:05 | Viewer Quiz #3 (The Final Boss)

* **Visual:** A code snippet appears with a 5-second countdown:
```javascript
if (url.includes("127.0.0.1") || url.includes("localhost") || url.includes("169.254")) {
  throw new Error("Blocked!");
}
const response = await fetch(url); // follows redirects by default

```


* **Question:** *Acme Corp deploys this blocklist to patch their avatar importer. Name TWO ways an attacker can still bypass it.*


* **Narration:** "Final boss quiz! Acme’s engineers add a quick blocklist rejecting `127.0.0.1`, `localhost`, and `169.254`. Are they safe? ... Nope! First, **HTTP Redirects**: the attacker submits `[https://evil.com/cat.png](https://evil.com/cat.png)`—which passes the check—and `evil.com` responds with a `302 Redirect` pointing to `[http://169.254.169.254](http://169.254.169.254)`. Second, **IP Obfuscation or DNS Rebinding**: `[http://2130706433](http://2130706433)` is the exact same IP as `127.0.0.1`, or an attacker can point their own domain's DNS record directly to `127.0.0.1`. Blocklists almost always lose."

### 7:05 – 7:40 | The Cheat Sheet: CORS vs. SSRF

* **Visual:** A clean, high-contrast comparison table animates onto the screen:

| Dimension | CORS (Client-Side) | SSRF (Server-Side) |
| --- | --- | --- |
| **Who is tricked?** | The **Victim's Browser** | Your **Backend Server** |
| **Enforced by** | Browser (Same-Origin Policy) | Network Firewalls & Server Code |
| **Primary Risk** | Reading authenticated user data cross-origin | Reaching internal networks, localhost & cloud metadata |
| **Core Defense** | Strict `Origin` allowlist; never blindly reflect `Origin` or trust `null` | Domain allowlist, HTTPS-only, validate redirects, network isolation & IMDSv2 |

* **Narration:** "So how do you actually lock both down? For **CORS**, maintain an explicit allowlist of trusted origins, never dynamically reflect untrusted `Origin` headers, and remember it’s a browser read-control—not authentication. For **SSRF**, flip from blocklists to strict **allowlists** of permitted domains, restrict schemes to `https://` only, disable or re-validate HTTP redirects, and isolate outbound-fetching services with least-privilege network rules—plus enforce IMDSv2 on cloud instances so simple GET requests can't grab metadata."

### 7:40 – 8:00 | Outro

* **Visual:** Return to the opening split-screen: the browser bouncer now checks a crisp, laminated allowlist, and the server's mail slot has a steel iris valve that only opens for verified external domains.
* **Narration:** "Web security comes down to knowing who is holding the keys. CORS governs what a *browser* will share across tabs; SSRF governs where your *server* is allowed to walk inside your own house. Respect both boundaries, and you’ll shut down two of the most common vulnerabilities on the modern web."

---

Would you like me to expand any specific section—such as generating actual motion-graphics storyboard frames, writing the runnable vulnerable-vs-patched Node.js demo code to record for screen captures, or turning this into a slide deck outline? Video Blueprint: *The Bouncer & The Inside Job — CORS and SSRF Explained*

**Target Runtime:** 8:00 (approx. 1,150–1,250 spoken words at ~150 WPM + quiz countdown pauses)

**Visual Style:** Clean vector motion graphics on a dark slate canvas (`#0F172A`), color-coded network packets (Blue = Safe/Allowed, Amber = Preflight/Check, Red = Blocked/Exploit), and split-screen HTTP header overlays.

---

## Act 1: Web Application Theory & The Browser's Trust Model (0:00 – 1:15)

### 0:00 – 0:30 | The Hook

* **Visual:** Split-screen animation. On the left, a sleek browser window acts as a velvet-rope club bouncer checking IDs. On the right, a cloud server inside a high-security vault happily hands a stack of secret keys to a stranger through a mail slot.
* **Narration:** "Every time you open a web app, two completely different security models are fighting to keep your data safe. On the client side, your browser acts like a paranoid bouncer—that’s where **CORS** lives. On the server side, there is no browser bouncer at all—and if you trick a server into fetching the wrong URL, you get **SSRF**. In the next eight minutes, we’re going under the hood of both, from raw HTTP packets to a real-world cloud breach."

### 0:30 – 1:15 | Anatomy of a Web Request & "The Origin"

* **Visual:** A browser window loads `[https://mybank.com](https://mybank.com)`. Animated packets fly from the server back to the browser: `index.html`, `app.js`, and a glowing golden key labeled `Set-Cookie: session_id=9f8a`. The key drops into a "Cookie Jar" stamped `mybank.com`. Next, the URL `[https://mybank.com:443/dashboard](https://mybank.com:443/dashboard)` explodes into three highlighted blocks:
* **Scheme:** `https://`
* **Host:** `mybank.com`
* **Port:** `:443`
* *(The path `/dashboard` fades into gray.)*


* **Narration:** "To understand browser security, you first have to understand how browsers treat identity. When you log into your bank, the server hands your browser a session cookie. From that moment on, your browser automatically attaches that cookie to every single request headed back to that domain. Now, how does the browser decide which websites are 'the same' and which are strangers? It uses an **Origin**—a strict tuple of three things: the **scheme**, the **domain**, and the **port**. Change the path from `/login` to `/balance`? Same origin. Change `https` to `http`, or port `443` to `8443`? Completely different origin."

---

## Act 2: Why CORS Exists & What It Prevents (1:15 – 2:45)

### 1:15 – 2:00 | Real Situation #1: The Two-Tab Trap

* **Visual:** Two browser tabs sit side by side.
* **Tab 1:** `[https://mybank.com](https://mybank.com)` (Green padlock, active session cookie).
* **Tab 2:** `[https://free-prizes.evil](https://free-prizes.evil)` (Red skull icon).
* Inside Tab 2, a code block types itself out:
```javascript
fetch("https://mybank.com/api/account-balance", {
  credentials: "include"
}).then(res => res.json()).then(stealData);

```


* A red packet shoots from Tab 2 to `mybank.com`, picks up the golden cookie on the way out, and `mybank.com` returns `200 OK { "balance": "$42,500" }`. Right before the response enters Tab 2's JavaScript engine, a glowing blue shield labeled **SOP** slams down and vaporizes the data.


* **Narration:** "Picture this real-world scenario. You’re logged into `mybank.com` in Tab 1. In Tab 2, you click a shady link to `free-prizes.evil`. That shady site runs JavaScript to `fetch()` your bank’s API. Because browsers automatically attach cookies to requests for `mybank.com`, your bank actually *processes* the request and sends your balance back. So why doesn’t the attacker get your money? Because of the **Same-Origin Policy (SOP)**. SOP is the browser's default isolation wall: it lets sites send certain cross-origin requests, but it strictly blocks JavaScript on one origin from *reading* the response from another."

### 2:00 – 2:25 | Enter CORS: The Controlled Exception

* **Visual:** The solid blue SOP wall slides open a narrow glass window. A new tab (`[https://app.company.com](https://app.company.com)`) sends a request to `[https://api.company.com](https://api.company.com)`. The API responds with a glowing green stamp: `Access-Control-Allow-Origin: [https://app.company.com](https://app.company.com)`. The browser bouncer inspects the stamp, nods, and passes the JSON to JavaScript.
* **Narration:** "Here’s the catch: modern web apps *need* to talk across origins—like your frontend on `app.company.com` calling your backend on `api.company.com`. That’s why **CORS**—Cross-Origin Resource Sharing—exists. Developers often think CORS is a security wall blocking them. It’s actually the exact opposite. SOP is the wall; CORS is the permission slip the server hands the browser to poke a safe, controlled hole through it."

### 2:25 – 2:45 | Viewer Quiz #1

* **Visual:** Screen dims; a 5-second radial timer ticks down with upbeat synth music.
* **Question:** *Your page at `[https://shop.com/cart](https://shop.com/cart)` runs `fetch()` to `[https://shop.com:8443/api/pay](https://shop.com:8443/api/pay)`. Does CORS apply, and does SOP stop the request from reaching the server?*
* **Options:** A) No CORS needed; same domain. | B) CORS applies; SOP blocks the request before it leaves the browser. | C) CORS applies; for a simple request, the server still receives it, but the browser blocks JS from reading the response.


* **Narration:** "Quick check—pause if you need a second. Your frontend at `[https://shop.com](https://shop.com)` calls `[https://shop.com:8443](https://shop.com:8443)`. Does CORS apply? ... Time’s up! The answer is **C**. Different port means a different origin. And remember: for simple requests, SOP doesn’t necessarily stop the request from hitting the server—it stops the browser from letting JavaScript read the response. That’s also why CORS is *not* a replacement for CSRF protection!"

---

## Act 3: How the Browser Fetches JS, Simple Requests & Preflights (2:45 – 4:30)

### 2:45 – 3:30 | How the Browser Fetches Scripts, Images, and `fetch()`

* **Visual:** A three-lane highway inside the browser’s rendering engine:
* **Lane 1 (`<img>`, `<script src="[cdn.com/lib.js](https://cdn.com/lib.js)">`):** Packets zoom across origins without CORS headers. A padlock icon appears over `<script>` showing "Execute Only — Can't read raw source text."
* **Lane 2 (`<script type="module">`, Web Fonts, `<canvas>`):** A CORS checkpoint gate drops down; requires `Access-Control-Allow-Origin`.
* **Lane 3 (`fetch()` / `XMLHttpRequest`):** Full CORS inspection booth.


* **Narration:** "Wait—if cross-origin requests are restricted, how does your browser load jQuery from a CDN or images from another server? Browsers treat **embedding** differently from **reading**. Classic `<script>` and `<img>` tags can fetch and execute or render cross-origin resources without CORS, because your page's JavaScript can't directly read the raw bytes—try reading pixel data off a cross-origin image on a `<canvas>`, and the browser 'taints' the canvas to lock you out. Modern features like ES JavaScript modules (`<script type="module">`), web fonts, and `fetch()` calls, however, are strictly governed by CORS."

### 3:30 – 4:10 | Simple Requests vs. The `OPTIONS` Preflight

* **Visual:** A flowchart splits into two paths:
* **Top Path (Simple Request):** `GET` / `HEAD` / `POST` + only safe headers (`text/plain`, `multipart/form-data`, `application/x-www-form-urlencoded`). Single arrow directly to server.
* **Bottom Path (Preflighted Request):** `DELETE /api/user/42` with `Content-Type: application/json` and `Authorization: Bearer ...`.
1. An Amber scout drone labeled `OPTIONS` flies ahead with headers:
* `Origin: [https://app.company.com](https://app.company.com)`
* `Access-Control-Request-Method: DELETE`
* `Access-Control-Request-Headers: Authorization, Content-Type`


2. Server replies `204 No Content` with `Access-Control-Allow-Methods: DELETE` and `Access-Control-Max-Age: 86400` (cached for 24h).
3. Only *then* does the real `DELETE` packet launch.




* **Narration:** "When JavaScript triggers a cross-origin `fetch()`, the browser asks: *Is this a Simple Request?* If it’s a `GET`, `HEAD`, or `POST` with basic content types like plain text or form data and no custom headers, the browser sends it immediately. Anything spicier—like a `DELETE` request, a JSON body, or an `Authorization` header—triggers a **Preflight**. Before sending the real request, the browser fires an automatic `OPTIONS` request to ask the server, *'Hey, `app.company.com` wants to send a `DELETE` with an auth token—are you cool with that?'*. If the server doesn't explicitly say yes, the real request never even leaves your machine."

### 4:10 – 4:30 | Viewer Quiz #2 (The Misconfiguration Trap)

* **Visual:** Two server configs appear side by side with a 5-second countdown:
* **Config A:**
```http
Access-Control-Allow-Origin: *
Access-Control-Allow-Credentials: true

```


* **Config B (Dynamic Reflection):**
```http
Access-Control-Allow-Origin: https://free-prizes.evil  (copied from Request Origin)
Access-Control-Allow-Credentials: true

```


* **Question:** *Which configuration actually lets an attacker steal authenticated user data?*


* **Narration:** "Time for Quiz 2. A tired developer wants to 'just make CORS work.' Which of these two configs lets an attacker steal logged-in user data? ... Ready? It’s **Config B**! Browsers explicitly reject the wildcard `*` combined with `Credentials: true` as a safety net. So developers often write middleware that blindly copies the incoming `Origin` header into `Access-Control-Allow-Origin`. That completely disables SOP and hands any malicious website full authenticated read access. Trusting `Origin: null` with credentials creates the exact same hole."

---

## Act 4: Flipping the Perspective — Server-Side Request Forgery (4:30 – 6:30)

### 4:30 – 5:00 | Leaving the Browser Behind

* **Visual:** The camera zooms out from the user's browser, flies across the public internet, passes through a glowing orange Firewall ring, and lands inside a private Cloud VPC (`10.0.0.0/16`). Inside are three locked boxes: `Web App Server`, `Internal Admin Panel (127.0.0.1:8080)`, and `Cloud Metadata Service (169.254.169.254)`.
* **Narration:** "Everything we just covered only works because the **browser** enforces it. Now forget the browser. What happens when we trick the *server itself* into making HTTP requests? Servers don’t have a Same-Origin Policy. They don’t care about CORS headers. And worse—they live *inside* your private network, behind the firewall. That is **SSRF: Server-Side Request Forgery**."

### 5:00 – 5:55 | Real Situation #2: The Avatar Importer & The Cloud Heist

* **Visual:** A web app UI shows a profile settings box: *"Import Avatar from URL."*
* **Normal flow:** User submits `[https://cdn.photos.com/cat.png](https://cdn.photos.com/cat.png)`. The Web App Server fetches the image and returns it.
* **Attack flow:** An attacker intercepts the request in a proxy and changes the JSON payload:
```http
POST /api/fetch-avatar HTTP/1.1
Host: app.acme.com

{"url": "http://169.254.169.254/latest/meta-data/iam/security-credentials/prod-role"}

```


* Inside the VPC, the Web App Server acts like an obedient receptionist. It walks right past the firewall, queries the AWS Instance Metadata IP (`169.254.169.254`), grabs temporary AWS Access Keys, and pipes them straight back into the attacker's HTTP response.


* **Narration:** "Let’s walk through a real-world scenario. Suppose Acme Corp builds a harmless feature: paste an image URL, and the backend fetches it to set your profile picture. From the outside, an attacker can’t reach Acme’s internal admin panel on `127.0.0.1` or its cloud metadata service. So the attacker simply passes `[http://169.254.169.254/latest/meta-data/](http://169.254.169.254/latest/meta-data/)` as their avatar URL. That magic link-local IP is used by cloud providers like AWS to hand out temporary IAM credentials to the server. The server doesn't question it—it fetches the secret keys and hands them right back to the attacker. This exact class of SSRF-to-metadata attack was at the heart of the 2019 Capital One breach, exposing over 100 million customer records."

### 5:55 – 6:30 | Blind SSRF & Bypass Tricks

* **Visual:** Rapid-fire visual cards slide across the screen:
1. **Blind SSRF:** Server fetches `http://internal-db:6379`, returns only `200 OK` (no body), while a stopwatch measures response time differences to map open ports.
2. **Scheme Abuse:** `file:///etc/passwd` reads local server files.
3. **Filter Bypasses:** `127.0.0.1` morphs into decimal `[http://2130706433/](http://2130706433/)`, then into a `302 Redirect` from `[https://evil.com/pic.png](https://evil.com/pic.png)` $\rightarrow$ `[http://169.254.169.254/](http://169.254.169.254/)`.


* **Narration:** "Even if the server doesn't show you the response body, **Blind SSRF** still lets attackers scan internal ports by measuring response times or triggering out-of-band DNS callbacks. And if the server’s HTTP library supports other schemes, an attacker can swap `https://` for `file:///etc/passwd` to read local files."

---

## Act 5: Final Quiz & Defense in Depth (6:30 – 8:00)

### 6:30 – 7:05 | Viewer Quiz #3 (The Final Boss)

* **Visual:** A code snippet appears with a 5-second countdown:
```javascript
if (url.includes("127.0.0.1") || url.includes("localhost") || url.includes("169.254")) {
  throw new Error("Blocked!");
}
const response = await fetch(url); // follows redirects by default

```


* **Question:** *Acme Corp deploys this blocklist to patch their avatar importer. Name TWO ways an attacker can still bypass it.*


* **Narration:** "Final boss quiz! Acme’s engineers add a quick blocklist rejecting `127.0.0.1`, `localhost`, and `169.254`. Are they safe? ... Nope! First, **HTTP Redirects**: the attacker submits `[https://evil.com/cat.png](https://evil.com/cat.png)`—which passes the check—and `evil.com` responds with a `302 Redirect` pointing to `[http://169.254.169.254](http://169.254.169.254)`. Second, **IP Obfuscation or DNS Rebinding**: `[http://2130706433](http://2130706433)` is the exact same IP as `127.0.0.1`, or an attacker can point their own domain's DNS record directly to `127.0.0.1`. Blocklists almost always lose."

### 7:05 – 7:40 | The Cheat Sheet: CORS vs. SSRF

* **Visual:** A clean, high-contrast comparison table animates onto the screen:

| Dimension | CORS (Client-Side) | SSRF (Server-Side) |
| --- | --- | --- |
| **Who is tricked?** | The **Victim's Browser** | Your **Backend Server** |
| **Enforced by** | Browser (Same-Origin Policy) | Network Firewalls & Server Code |
| **Primary Risk** | Reading authenticated user data cross-origin | Reaching internal networks, localhost & cloud metadata |
| **Core Defense** | Strict `Origin` allowlist; never blindly reflect `Origin` or trust `null` | Domain allowlist, HTTPS-only, validate redirects, network isolation & IMDSv2 |

* **Narration:** "So how do you actually lock both down? For **CORS**, maintain an explicit allowlist of trusted origins, never dynamically reflect untrusted `Origin` headers, and remember it’s a browser read-control—not authentication. For **SSRF**, flip from blocklists to strict **allowlists** of permitted domains, restrict schemes to `https://` only, disable or re-validate HTTP redirects, and isolate outbound-fetching services with least-privilege network rules—plus enforce IMDSv2 on cloud instances so simple GET requests can't grab metadata."

### 7:40 – 8:00 | Outro

* **Visual:** Return to the opening split-screen: the browser bouncer now checks a crisp, laminated allowlist, and the server's mail slot has a steel iris valve that only opens for verified external domains.
* **Narration:** "Web security comes down to knowing who is holding the keys. CORS governs what a *browser* will share across tabs; SSRF governs where your *server* is allowed to walk inside your own house. Respect both boundaries, and you’ll shut down two of the most common vulnerabilities on the modern web."

---

