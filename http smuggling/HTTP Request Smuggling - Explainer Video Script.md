# HTTP Request Smuggling - Explainer Video Script

Dec 3, 2026 · @sadda

This 8-minute script explains what HTTP request smuggling is, what it does, why it happens, and how it is tested and stopped. The viewer is assumed to know what an HTTP request and a header are.

**Shared layout:** title strip on top. A diagram area in the middle holds Client, Front-end, and Back-end from left to right. A code panel sits below it. Quiz cards take over the whole frame.

**Notation:** on screen, every `\r\n` is a line break worth 2 bytes. It is shown explicitly whenever bytes are counted.

## Scene 1: Hook (0:00–0:30)

**Layout:** two user icons on the left, one server stack on the right.

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 0:00–0:10 | User A and User B slide in. Each sends one envelope toward the server. | Two people visit the same website. One is an attacker. The other is you. You never click a bad link or install anything. |
| 0:10–0:20 | A's envelope splits in two. The second half stops inside the server and waits. B's envelope arrives and sticks to it. | But the attacker's request leaves something behind on the server, and that leftover gets glued to the front of your request. |
| 0:20–0:30 | The stuck envelopes pulse once. Title "HTTP Request Smuggling" moves in from the top. | This is HTTP request smuggling. In the next few minutes, we will see what it is, why it happens, how it works, and how to stop it. |

## Scene 2: Two servers, one connection (0:30–1:20)

**Layout:** Client, Front-end, Back-end in a row. One long pipe joins Front-end to Back-end.

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 0:30–0:45 | The three boxes appear left to right. Labels appear under Front-end: load balancer, reverse proxy, CDN. | Most websites are not a single server. Your request first reaches a front-end, such as a load balancer, a reverse proxy, or a CDN. The front-end then passes it to a back-end that runs the application. |
| 0:45–1:02 | Three clients send envelopes. The front-end lines them up into the single pipe, one behind another. | Opening a new connection for every request is slow. So the front-end often keeps one connection to the back-end open and sends many requests through it, one after another, even from different users. |
| 1:02–1:20 | The envelopes merge into one continuous strip of bytes. Dividers appear, then blink between requests. | On that connection, the back-end sees one long stream of bytes. It has to work out where each request ends and the next one begins. If the two servers pick different places, we have a problem. |

## Scene 3: Where does a request end? (1:20–2:20)

**Layout:** two code panels side by side. A byte counter sits under each.

```http
POST /login HTTP/1.1                 POST /login HTTP/1.1
Host: shop.example                   Host: shop.example
Content-Length: 8                    Transfer-Encoding: chunked

name=bob                             8\r\n
                                     name=bob\r\n
                                     0\r\n
                                     \r\n
```

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 1:20–1:33 | Left panel appears alone. The counter ticks from 1 to 8 as each body character is highlighted. | HTTP/1.1 gives two ways to mark the end of a body. The first is Content-Length. It states the size in bytes. Here it says 8, and "name=bob" is exactly 8 bytes. |
| 1:33–1:55 | Right panel slides in. Highlight moves over the size line, the data, then the zero. | The second is Transfer-Encoding: chunked. The body comes in pieces. Each piece starts with its size written in hexadecimal, followed by the data. A chunk of size zero, then an empty line, means the body is finished. |
| 1:55–2:05 | Both headers move into one request. A question mark appears between them. | What if one request carries both? The standard, RFC 9112, says Transfer-Encoding wins, and the server must close the connection afterward. Not every server behaves that way. |
| 2:05–2:15 | Quiz card: "Body is `hello world`. What is Content-Length?" Options: A) 10, B) 11, C) b. A 5-second countdown runs. | Quick check. The body is "hello world". What goes in Content-Length? Pause if you need to. |
| 2:15–2:20 | B is highlighted. A side note shows `b` next to "chunk size". | It is 11, because the space counts. In chunked form, that same 11 would be written as b. |

## Scene 4: The desync (2:20–2:50)

**Layout:** one byte strip across the frame. Front-end reads from above, Back-end from below.

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 2:20–2:35 | Front-end places an end marker at the right edge of the strip. Back-end places its marker in the middle. | Request smuggling is when the front-end and back-end disagree about where a request ends. The front-end thinks it forwarded one complete request. The back-end thinks that request finished earlier. |
| 2:35–2:50 | The bytes after the back-end's marker detach and wait. A new envelope arrives and attaches behind them. Labels appear: CL.TE, TE.CL, TE.TE. | The leftover bytes stay in the connection and become the start of the next request. This is called a desync. It comes in three classic forms, named after which header each server follows, front-end first. |

## Scene 5: CL.TE (2:50–3:55)

**Layout:** diagram on top, code panel below.

```http
POST / HTTP/1.1\r\n
Host: shop.example\r\n
Content-Length: 6\r\n
Transfer-Encoding: chunked\r\n
\r\n
0\r\n
\r\n
G
```

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 2:50–3:02 | Code types in line by line. Tags appear: Front-end uses CL, Back-end uses TE. | First, CL.TE. The front-end reads Content-Length. The back-end reads Transfer-Encoding. The attacker sends one request that contains both. |
| 3:02–3:17 | A bracket grows over the body, counting: 0, `\r\n`, `\r\n`, G. Total reads 6. The whole request travels to the back-end. | The front-end counts 6 bytes: the zero, two line breaks of two bytes each, and the letter G. That matches, so it forwards everything. |
| 3:17–3:32 | Back-end cursor stops after the empty line. The G drops out and stays in the pipe. | The back-end reads chunks instead. It sees a chunk of size zero and decides the request is over. The G has not been read. It sits there waiting. |
| 3:32–3:40 | Quiz card: "The next user sends `POST /search`. What method does the back-end see?" A 5-second countdown runs. | Your turn. The next user sends a POST request. What method does the back-end see? |
| 3:40–3:55 | The G slides onto the front of the next request to form `GPOST`. An error response travels back to User B. | It sees GPOST. The G is attached to the front of their request. The server does not know that method, so this innocent user gets an error. One letter is harmless, but the attacker can leave much more than one letter. |

## Scene 6: TE.CL (3:55–5:00)

**Layout:** same as Scene 5.

```http
POST / HTTP/1.1\r\n
Host: shop.example\r\n
Content-Length: 4\r\n
Transfer-Encoding: chunked\r\n
\r\n
5c\r\n
GPOST / HTTP/1.1\r\n
Content-Type: application/x-www-form-urlencoded\r\n
Content-Length: 15\r\n
\r\n
x=1\r\n
0\r\n
\r\n
```

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 3:55–4:07 | Code appears. The two tags swap places. | TE.CL is the reverse. Now the front-end reads chunks, and the back-end reads Content-Length. |
| 4:07–4:25 | A bracket covers the lines from `GPOST` through `x=1`, labeled 0x5c = 92 bytes. Cursor then reaches the zero chunk. | The front-end sees a chunk of size 5c in hexadecimal, which is 92 bytes. Those 92 bytes look like a whole second request, but to the front-end they are only data. Then comes the zero chunk, so it forwards everything. |
| 4:25–4:42 | Back-end bracket covers only `5c\r\n`, labeled 4 bytes. Everything below detaches. | The back-end trusts Content-Length, which says 4. Four bytes covers just "5c" and its line break. The request ends there. Everything after it, starting with GPOST, is treated as a new request. |
| 4:42–4:50 | Quiz card: "The smuggled request says Content-Length: 15, but fewer body bytes follow. What happens?" A) Error at once, B) Back-end takes bytes from the next request, C) Nothing. | Quiz. The hidden request claims 15 bytes of body, but only 10 are there. What does the back-end do? |
| 4:50–5:00 | B is highlighted. Five bytes move from User B's request into the smuggled body. | The answer is B. It waits, then takes the missing 5 bytes from whoever sends the next request. |

## Scene 7: TE.TE (5:00–5:30)

**Layout:** two server boxes, each with a header inspector under it.

```http
Transfer-Encoding: xchunked
Transfer-Encoding : chunked
```

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 5:00–5:12 | Both inspectors show a normal `Transfer-Encoding: chunked` and a check mark. | In TE.TE, both servers support chunked encoding. So at first it looks like they will always agree. |
| 5:12–5:30 | The altered headers appear in turn. One inspector accepts, the other ignores and falls back to Content-Length. | The attacker disguises the header, for example with a wrong value or an extra space before the colon. If one server still accepts it and the other ignores it, the ignoring server falls back to Content-Length. Then we are back to CL.TE or TE.CL. |

## Scene 8: Example: getting past an access rule (5:30–6:15)

**Layout:** Front-end carries a rule card: "Block /admin". Back-end holds an admin page.

```http
POST / HTTP/1.1\r\n
Host: shop.example\r\n
Content-Length: 37\r\n
Transfer-Encoding: chunked\r\n
\r\n
0\r\n
\r\n
GET /admin HTTP/1.1\r\n
X-Ignore: x
```

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 5:30–5:40 | A direct `GET /admin` hits the front-end and bounces back. | Here is why this matters. Say the front-end blocks everyone from the admin page, and the back-end trusts whatever the front-end lets through. |
| 5:40–5:53 | The CL.TE request passes the rule card, which checks only `POST /`. | The attacker uses CL.TE. The front-end sees a normal POST to the home page and allows it. The admin request is hidden in the body. |
| 5:53–6:05 | The hidden GET detaches at the back-end. A second request from the attacker attaches; its first line merges into `X-Ignore`. | The back-end splits it off. The attacker then sends a second request. Its first line is swallowed by the X-Ignore header, and its remaining headers complete the hidden admin request. |
| 6:05–6:15 | Admin page travels back to the attacker. Four short labels appear one by one: bypass controls, capture requests, poison caches, hijack users. | The attacker receives the admin page. The same trick can be used to capture other users' requests, poison caches, or take over their sessions. |

## Scene 9: HTTP/2 downgrading (6:15–6:50)

**Layout:** Client to Front-end labeled HTTP/2. Front-end to Back-end labeled HTTP/1.1.

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 6:15–6:28 | HTTP/2 frames move to the front-end, each with its length attached. | You might think HTTP/2 fixes this. HTTP/2 sends data in frames that carry their own length, so there is little room to disagree. |
| 6:28–6:40 | Front-end rebuilds the frames as HTTP/1.1 text. A `content-length: 0` field is copied across. | But many front-ends accept HTTP/2 and then rewrite it as HTTP/1.1 for the back-end. This is called downgrading. |
| 6:40–6:50 | Back-end ends the request at zero bytes. The remaining body detaches. Label: H2.CL. | If a false content-length survives the rewrite, the back-end believes it, and the rest of the body is smuggled. This variant is called H2.CL. |

## Scene 10: Finding and stopping it (6:50–7:35)

**Layout:** left half titled Test, right half titled Defend.

```http
POST / HTTP/1.1
Host: lab.example
Transfer-Encoding: chunked
Content-Length: 4

1
A
X
```

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 6:50–7:02 | Probe appears on the left. Front-end forwards only part of it. A timer runs at the back-end. | To test for CL.TE, send an incomplete chunked body. The front-end forwards only 4 bytes. A vulnerable back-end keeps waiting for the rest, so the response is noticeably slow. |
| 7:02–7:12 | Tool label "Burp: HTTP Request Smuggler" appears. A permission notice moves in under it. | The HTTP Request Smuggler extension for Burp automates this. Only test systems you have permission to test, because a probe can break other users' requests. |
| 7:12–7:25 | Right half fills one item at a time: HTTP/2 end to end; no downgrading. | The strongest fix is to use HTTP/2 all the way to the back-end, with no downgrading. |
| 7:25–7:35 | More items: normalize, reject, close; limit connection reuse. | If you cannot, have the front-end normalize requests, and have the back-end reject ambiguous ones and close the connection. Turning off connection reuse helps, but does not stop every variant. |

## Scene 11: Recap quiz (7:35–8:00)

**Layout:** three quiz cards shown one at a time, then a summary strip.

| Time | Visual and direction | Dialogue |
| --- | --- | --- |
| 7:35–7:41 | Card 1: "In TE.CL, which server reads Content-Length?" Countdown, then "Back-end". | Last round. In TE.CL, who reads Content-Length? The back-end. |
| 7:41–7:47 | Card 2: "Where do smuggled bytes end up?" Countdown, then "Start of the next request". | Where do smuggled bytes go? To the start of the next request. |
| 7:47–7:52 | Card 3: "Does HTTP/2 at the front alone make you safe?" Countdown, then "No". | Is HTTP/2 at the front enough? No. |
| 7:52–8:00 | Summary strip builds left to right: Two parsers, One disagreement, Leftover bytes. End card. | Smuggling needs two servers reading the same bytes differently. Make them agree, or remove the ambiguity, and the leftover has nowhere to hide. |

## Sources

- [PortSwigger Web Security Academy: HTTP request smuggling](https://portswigger.net/web-security/request-smuggling): variants, impact, prevention, practice labs.
- [James Kettle: HTTP/1.1 must die](https://portswigger.net/research/http1-must-die) (August 2025): why upstream HTTP/2 is the long-term fix.
