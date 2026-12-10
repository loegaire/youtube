# Web Cache Poisoning - Explainer Video Script

Dec 3, 2026 · @sadda

This 8-minute script explains what web cache poisoning is, what it does, why it happens, how it works and how to stop it. It assumes the viewer knows what an HTTP request, a response and a header are.

**Screen areas used in every scene**

- **Title bar:** top strip, holds the scene title.
- **Stage:** large centre area for diagrams, requests and responses. In diagrams, users are on the left, the cache in the middle and the server on the right.
- **Caption strip:** bottom, holds one key sentence or term at a time.

## Scene 1: Hook (0:00-0:40)

**Layout:** Title bar empty at first. Stage holds one attacker on the left, a website in the middle and a group of visitors on the right.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 0:00-0:12 | Attacker icon slides in. One request arrow travels from the attacker to the website. | "Imagine you open a website you use every day. The address is correct, the padlock is there, and you did not click anything strange." |
| 0:12-0:25 | Visitors appear one by one. Each requests the page and receives a copy marked with a warning symbol. A counter above them goes up. | "But the page runs a script written by an attacker. The next visitor gets it too, and so does the one after that." |
| 0:25-0:40 | Pull back to show the single attacker request beside the large visitor count. Title bar types in "Web Cache Poisoning". | "The attacker may have sent just one well-timed request. This is web cache poisoning: what it is, what it does, why and how it happens, and how to stop it." |

## Scene 2: What a web cache is (0:40-1:30)

**Layout:** Stage shows User A and User B stacked on the left, a box labelled "Cache" in the centre and a box labelled "Origin server" on the right.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 0:40-0:52 | Boxes appear from left to right. | "A web cache sits between users and the server. It can be a CDN, a proxy like Nginx or Varnish, or part of your framework." |
| 0:52-1:08 | User A's request moves to the cache, then continues to the origin. Label "MISS" appears on the cache. The response travels back and leaves a copy inside the cache. | "User A asks for the home page. The cache has no copy yet, which is called a miss. It forwards the request to the server, gets the response, saves a copy and passes it on to User A." |
| 1:08-1:20 | User B's request moves to the cache and returns immediately. Label "HIT". The origin box stays still. | "Now User B asks for the same page. The cache already has it, so it answers directly. This is a hit. The server never sees User B's request." |
| 1:20-1:30 | A timer appears on the stored copy, counts down and the copy disappears. Caption: `Cache-Control: max-age=30`. | "The copy only lives for a set time. Here it is 30 seconds. After that, the next request goes to the server again. This saves bandwidth and makes sites faster." |

## Scene 3: Cache keys (1:30-2:15)

**Layout:** Stage split in two. Left half holds a full HTTP request. Right half holds an empty box labelled "Cache key".

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 1:30-1:40 | The request appears line by line: `GET /home HTTP/1.1`, `Host: shop.example`, `User-Agent: Firefox`, `X-Forwarded-Host: shop.example`. | "How does the cache know two requests are asking for the same thing? It cannot compare every byte, because browsers all send slightly different headers." |
| 1:40-1:55 | The method, path and Host value lift out of the request and move into the "Cache key" box. | "So it picks a few parts and compares only those. This is the cache key. Typically it is the method, the path with its query string, and the Host header." |
| 1:55-2:05 | The remaining lines stay on the left and get the label "Unkeyed". | "Everything else is unkeyed. The cache ignores it when deciding which saved response to send. The server, however, still receives these headers and may read them." |
| 2:05-2:15 | A second request with a different `User-Agent` appears. Both requests produce the same key, and an equals sign joins them. Caption: "Same key = same response". | "These two requests have different User-Agent values but the same key. To the cache they are identical. Remember this, because the whole attack depends on it." |

## Scene 4: Quiz 1, what is in the key? (2:15-2:45)

**Layout:** Two requests side by side at the top of the stage. Three answer boxes in a row below. Countdown in a corner.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 2:15-2:28 | Request 1: `GET /products?id=5`, `Cookie: theme=dark`. Request 2: `GET /products?id=5`, `Cookie: theme=light`. Answers slide in: A) Server twice, B) Server once, C) Never cached. | "Quick question. The cache is empty, the page is cacheable and cookies are not in the key. How often is the server asked?" |
| 2:28-2:35 | Countdown from 5. No other movement. | "Take a few seconds." |
| 2:35-2:45 | Box B enlarges. The cookie lines get the label "Unkeyed". | "The answer is B, once. The cookie is not in the key, so the second user gets the first user's response. If the page changed with the cookie, the second user now sees the wrong theme." |

## Scene 5: What poisoning is and why it happens (2:45-3:30)

**Layout:** Cache in the centre of the stage. Below it, two overlapping circles that will be filled in during the scene.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 2:45-3:00 | A saved response inside the cache gets a warning symbol. Several user requests arrive and each takes a copy of it. | "A wrong theme is harmless. But if an ignored part can change something dangerous, an attacker gets a harmful page saved and served to everyone." |
| 3:00-3:15 | Left circle appears: "Input changes the response". Right circle appears: "Input is not in the cache key". | "It happens when two things are true together. First, some part of the request changes what the server sends back. Second, the cache does not include that part in the key." |
| 3:15-3:30 | The circles move together. The overlap is labelled "Poisonable". A third label appears underneath: "Response is cacheable". | "The cache and the server disagree about what matters. The server thinks the input is important. The cache thinks it is not. If that response can also be cached, you have a poisoning bug." |

## Scene 6: How the attack works (3:30-4:35)

**Layout:** Attacker top left, victim bottom left, cache centre, origin right. A code panel under the diagram shows the current request or response.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 3:30-3:45 | Code panel shows the server template: `<script src="https://{X-Forwarded-Host}/app.js"></script>`. The placeholder is outlined. | "Here is an example. A shop sits behind a proxy. To build links, the server reads a header called X-Forwarded-Host and puts its value into the address of a script." |
| 3:45-4:00 | Attacker's request appears: `GET /home`, `Host: shop.example`, `X-Forwarded-Host: evil.example`. It travels to the cache, which shows "MISS", then on to the origin. | "The attacker waits until the saved copy of the home page has expired. Then they request it with that header set to their own domain. The cache has nothing stored, so it forwards the request." |
| 4:00-4:12 | Origin builds the response. The panel shows `<script src="https://evil.example/app.js"></script>`. | "The server trusts the header and writes the attacker's domain into the script tag. The response looks normal apart from that one line." |
| 4:12-4:22 | The response enters the cache. The key beside it reads `GET shop.example /home`. The header is shown falling away from the key. | "The cache saves it under the key for the ordinary home page, because the extra header was never part of the key." |
| 4:22-4:35 | Victim sends a plain request with no extra header. Cache shows "HIT" and returns the poisoned copy. An arrow goes from the victim to `evil.example`. | "A victim sends a normal request and gets the poisoned page. The attacker's script runs as part of the shop and can act as the user." |

## Scene 7: How testers find it safely (4:35-5:10)

**Layout:** Request on the left of the stage, response with its headers on the right.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 4:35-4:47 | A header line `X-Forwarded-Host: test123` is added to the request. `test123` then appears highlighted in the response body. | "To find this on a system you are allowed to test, add a header with a unique value and search the response for it. If it shows up, that input affects the output." |
| 4:47-4:57 | Response headers appear: `X-Cache: miss`, then on resend `X-Cache: hit`, `Age: 4`. | "Then check whether the response is cached. Headers such as X-Cache and Age often tell you, although the names differ between products." |
| 4:57-5:10 | The path changes to `/home?cb=8841`. A separate storage slot opens in the cache, apart from the one real users use. | "Always add a cache buster, a random query value. If the query string is keyed, your test gets its own slot, away from real users." |

## Scene 8: Quiz 2, is it exploitable? (5:10-5:40)

**Layout:** Three cards in a row. Each card lists two properties of one site. Countdown in a corner.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 5:10-5:23 | Cards appear one at a time. A: header is reflected, response is `Cache-Control: no-store`. B: header is reflected, header is unkeyed, response is cached. C: header is unkeyed, server never reads it. | "Three sites, each with the properties shown on its card. Read them. Which one can be poisoned?" |
| 5:23-5:30 | Countdown from 5. | "Pause here if you need to." |
| 5:30-5:40 | Card B enlarges. A is crossed out with "Not stored". C is crossed out with "No effect". | "Only B. A is never stored, assuming the cache obeys that header. On C the input changes nothing. You need the effect, the missing key and the caching together." |

## Scene 9: Other forms (5:40-6:20)

**Layout:** Stage divided into two columns. Left: "Denial of service". Right: "Real case: Next.js".

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 5:40-5:55 | Left column: a request with a very long header reaches the origin, which returns `400 Bad Request`. The cache stores it. Users receive the error. | "Poisoning does not need a script. If an oversized header causes an error and the cache saves it, everyone gets a broken page. That is denial of service." |
| 5:55-6:10 | Right column: label `CVE-2025-49005`. One URL has two possible responses, "HTML" and "RSC data". The wrong one drops into the cache. | "A real case is CVE-2025-49005 in Next.js. Under certain conditions, one address could return either a normal HTML page or internal React Server Component data, and the cache could mix them up." |
| 6:10-6:20 | A browser asking for the page receives raw data. Caption: "Affected 15.3.0 to before 15.3.3. Fixed in 15.3.3." | "Visitors could get raw data instead of a page. A Vary header, which tells caches how to separate versions, was missing." |

## Scene 10: Impact (6:20-6:40)

**Layout:** The poisoned cache in the centre. Impact labels appear around it. A small comparison box sits below.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 6:20-6:30 | Labels appear one by one: "Script injection", "Redirects", "Broken pages". The user count grows with each. | "Damage depends on what gets cached: a script, a redirect or an error. Busier pages mean more victims." |
| 6:30-6:40 | Comparison box: "Poisoning: attacker's content goes to victims". "Deception: victim's private data goes to the attacker". | "Do not confuse it with web cache deception. There, the attacker tricks the cache into saving a victim's private page and then reads it." |

## Scene 11: How to prevent it (6:40-7:30)

**Layout:** Checklist on the left of the stage. Code panel on the right, which changes with each item.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 6:40-6:52 | Item 1: "Cache only what is truly static". Code panel: `Cache-Control: no-store` on an account page. | "First, cache only what really is the same for everyone. Mark personal or changing pages as no-store or private, and check what your CDN caches by default." |
| 6:52-7:08 | Item 2: "Remove headers you do not need". Code panel types: `proxy_set_header X-Forwarded-Host $host;` and `proxy_set_header X-Forwarded-Scheme "";` | "Second, do not let clients control headers your app trusts. In Nginx, the first line overwrites X-Forwarded-Host with the host being requested. The second sends an empty value, so X-Forwarded-Scheme is not passed on." |
| 7:08-7:20 | Item 3: "If it changes the response, key it". The header moves into the "Cache key" box. | "Third, if an input really must change the response, add it to the cache key. The Vary header can do this, but confirm your cache actually honours it." |
| 7:20-7:30 | Item 4: "Do not cache unexpected errors. Keep software patched". An error response bounces off the cache. | "Finally, do not cache error responses by accident, validate whatever you reflect, and keep your framework, proxy and CDN settings up to date." |

## Scene 12: Final quiz and recap (7:30-8:00)

**Layout:** Quiz in the top half of the stage. The bottom half stays empty until the recap.

| Time | Visuals and directions | Dialogue |
| --- | --- | --- |
| 7:30-7:40 | Question appears with options: A) Longer cache time, B) Overwrite the header at the proxy, C) Use HTTPS. | "Last question. Your app builds links from an unkeyed header. Which of these changes fixes it?" |
| 7:40-7:46 | Three-second countdown, then B enlarges. | "B. The attacker's value never reaches your app." |
| 7:46-8:00 | Quiz slides up. Three short lines appear in the bottom half: "Input changes the response", "Cache ignores that input", "Response gets cached". Title returns. | "To recap: poisoning needs an input that changes the response, a cache key that ignores it and a response that gets saved. Break any one of these and the attack fails. Thanks for watching." |

## Sources

- [PortSwigger Web Security Academy: Web cache poisoning](https://portswigger.net/Web-security/Web-cache-poisoning)
- [GitLab Advisory Database: CVE-2025-49005](https://advisories.gitlab.com/npm/next/CVE-2025-49005/)

The shop example uses made-up domains.
