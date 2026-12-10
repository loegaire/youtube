# DOM-Based Vulnerabilities: Explainer Video Script

Dec 2, 2026 · @sadda

## Runtime plan

The video runs 8:37 and has four quizzes. The dialogue is 1,002 words (6:55 at 145 words per minute), the four quiz countdowns add 24 seconds, and about 78 seconds are animation, transitions, and holds with no narration.

**Format:** visual-led technical explainer. Directions are structural and motion only, with no styling or theme cues. Each beat is labeled `VISUAL`, `MOTION`, `ON SCREEN`, or `DIALOGUE`. Only the `DIALOGUE` text is spoken.

| Scene | Time | Length | Spoken words | Speech time | Teaches |
| --- | --- | --- | --- | --- | --- |
| 1. The Bug the Server Never Sees | 0:00 to 0:50 | 50 s | 102 | 42 s | The hash never reaches the server |
| 2. Why the DOM Was Invented | 0:50 to 1:50 | 60 s | 116 | 48 s | Static pages, the live tree, the new attack surface |
| 3. Sources, Flow, Sinks + Quiz 1 | 1:50 to 3:20 | 90 s | 176 | 73 s | The three-part model |
| 4. Three Exploit Paths | 3:20 to 4:45 | 85 s | 176 | 73 s | innerHTML, navigation sinks, postMessage |
| 5. Quiz 2 | 4:45 to 5:37 | 52 s | 100 | 41 s | Why a payload gets neutralized |
| 6. Five Checks + Quiz 3 | 5:37 to 7:30 | 113 s | 208 | 86 s | A repeatable testing routine |
| 7. Quiz 4 | 7:30 to 8:17 | 47 s | 86 | 36 s | Auditing a fix |
| 8. Closing Mental Model | 8:17 to 8:37 | 20 s | 38 | 16 s | The whole video in one map |
| **Total** | **8:37** | **517 s** | **1,002** | **6:55** |  |

| Quiz | Countdown | Question | Answer |
| --- | --- | --- | --- |
| Quiz 1 | 2:52 to 2:58 | Which snippet is a DOM-based vulnerability? | B |
| Quiz 2 | 5:03 to 5:09 | Why did the `img onerror` payload in the hash not run? | B |
| Quiz 3 | 6:44 to 6:50 | Which payload runs inside a `value` attribute built with `innerHTML`? | B |
| Quiz 4 | 7:44 to 7:50 | Is the patched page safe? | C |

Every scene has 3 to 12 seconds of narration-free animation. If the final cut runs long, compress those first.

## Scene 1: The Bug the Server Never Sees (0:00 to 0:50)

**Goal:** show the one fact that defines this bug class. The payload never reaches the server or the firewall.

**Layout:** 50/50 vertical split. Left half: a browser window with an address bar and a viewport. Right half: a web server box with a Web Application Firewall (WAF) gate in front of it and an empty request-log panel under it.

### Beat 1A: Type the URL (0:00 to 0:06)

**VISUAL:** The address bar types this URL one character at a time. On Enter, the unsafe characters in the fragment convert to percent-encoded form inside the bar (this is set up for Scene 5).

```text
https://shop.example/search#<img src=x onerror=alert(document.domain)>
```

**MOTION:** A caret blinks at the end of the URL for half a second, then the hash symbol gets a thin marker line drawn through it.

**ON SCREEN:** none. The first words are spoken over the typing finishing.

### Beat 1B: The request that leaves (0:06 to 0:23)

**MOTION:** Before the packet detaches, a cut line slices the URL at the hash symbol. Everything from `#` onward stays pinned in the address bar. Only a packet labeled `GET /search` travels right.

**MOTION:** The packet passes through the WAF gate. The gate's scanner sweeps once and returns a pass mark. The request-log panel under the server adds one line: `GET /search 200 OK`.

**DIALOGUE:** "Open this URL in a browser. Everything after the hash symbol stays on the user's machine. The server gets a request for slash search and nothing else. The firewall sees a normal request and logs a 200 OK."

### Beat 1C: The script runs locally (0:23 to 0:42)

**VISUAL:** A packet returns from the server carrying a small static HTML file. The viewport on the left renders an empty page, and a script block appears over it:

```html
<div id="out"></div>
<script>
  const raw = decodeURIComponent(location.hash.slice(1));
  document.getElementById("out").innerHTML = raw;
</script>
```

**MOTION:** Zoom into the left half until the browser fills the frame. The server half slides out of view with its log still showing one line.

**MOTION:** Draw a line from the pinned fragment in the address bar into the `location.hash` token in the script. Continue the line through `decodeURIComponent` and into `innerHTML`, then into the viewport. An `img` node appears in the page, a broken-image icon flashes, and an alert modal opens showing `shop.example`.

**DIALOGUE:** "The server returns a page with a small script. The script reads the hash from the address bar and writes it into the page. The payload runs inside the visitor's browser. The server never saw it, so the logs and the firewall have nothing to show."

### Beat 1D: Name it (0:42 to 0:50)

**VISUAL:** Freeze the frame. Pull the server half back in beside the browser: its log still reads one line, `GET /search 200 OK`, with nothing else.

**ON SCREEN (center label):** **DOM-Based Vulnerability**

**ON SCREEN (one line beneath, fades in):** *Client-side JavaScript reads attacker-controlled input and passes it to a dangerous browser API.*

**DIALOGUE:** "This is a DOM-based vulnerability. The flaw is in client-side JavaScript, not in the server's templates or database."

**Spoken words:** 102 (about 42 seconds). The remaining 8 seconds are the typing and the animated cut.

## Scene 2: Why the DOM Was Invented (0:50 to 1:50)

**Goal:** explain the problem the DOM solved and show that the fix is also the attack surface.

**Layout:** a horizontal timeline strip across the top with two stops, `Static Web` and `Live DOM`, and a marker sitting on the first. Below it, the main canvas: a browser on the left, a server on the right, and a counter under the server labeled `requests`.

### Beat 2A: Every click is a round trip (0:50 to 1:08)

**VISUAL:** An early-style page in the browser: three tabs across the top and a form below with one required text field. A cursor clicks Tab 2.

**MOTION:** The round trip plays in full. The browser sends a request packet right. Hold 0.5 seconds. The server builds a brand-new HTML document and sends it back. The entire viewport flashes blank and redraws from top to bottom. The `requests` counter goes to 1.

**MOTION:** The cursor submits the form with the field empty. The same round trip plays a second time, faster. The page redraws and the form comes back blank with an error line. The counter goes to 2.

**DIALOGUE:** "Early web pages were static documents. Click a tab, sort a table, or leave a form field blank, and the browser could not update the page by itself. Every interaction was a request to the server and a full page reload."

### Beat 2B: Transition (1:08 to 1:11)

**MOTION:** The timeline marker slides from `Static Web` to `Live DOM`. The browser and server fade back. The `requests` counter label changes to `requests since page load: 0`.

### Beat 2C: HTML becomes a live tree (1:11 to 1:30)

**VISUAL:** Raw HTML on the left. On the right, the same document as a branching node tree: `document` at the root, then `html`, then `head` and `body`, then `div#status`, `input`, and `p` under `body`.

```html
<body>
  <div id="status">Loading...</div>
  <input id="name">
  <p></p>
</body>
```

**MOTION:** The code lines convert into tree nodes one by one, top to bottom, as the parser reads them.

**MOTION:** A JavaScript gear icon appears next to the tree. Two arrows leave it. Arrow 1 points to the `div#status` node, and its text changes from `Loading...` to `Ready` immediately. Arrow 2 spawns a new child node under `body`. The server icon on the far right stays idle and the counter still reads `requests since page load: 0`.

**ON SCREEN (small labels appear beside the gear as each is spoken):** `read the URL`, `read user input`, `change text`, `add elements`, `redirect the window`.

**DIALOGUE:** "The Document Object Model fixed that. When HTML arrives, the browser parses it into a tree of objects in memory. JavaScript can read and write that tree: change text, add elements, read the URL, redirect the window. None of it needs the server."

### Beat 2D: The same power is the risk (1:30 to 1:50)

**VISUAL:** Zoom into the arrow that runs from the gear into the tree. A warning triangle attaches to the arrow.

**MOTION:** A new data token labeled `attacker-controlled` slides along that arrow. It splits into three paths with a small icon at the end of each: an HTML parser, a code runner, and a navigation arrow.

**ON SCREEN:** `untrusted data` pointing at the three icons, with the line `the browser treats it as instructions` beneath.

**DIALOGUE:** "That write access is the attack surface. When a script passes attacker-controlled data into a function that parses HTML, runs code, or navigates the page, the browser treats the data as instructions."

Hold the warning triangle for 3 seconds after the last word.

**Spoken words:** 116 (about 48 seconds). The rest is the round-trip animation, the transition, and the hold.

## Scene 3: Sources, Data Flow, Sinks, and Quiz 1 (1:50 to 3:20)

**Goal:** give the three-part model every later scene uses, then test it once.

**Layout:** a left-to-right pipeline across the full frame with three columns: `[ SOURCE ]`, `[ DATA FLOW ]`, `[ SINK ]`, joined by arrows. The columns start empty and fill as each is spoken.

### Beat 3A: Sources (1:50 to 2:12)

**VISUAL:** Column 1 fills with a stacked list. Each row highlights for about 2 seconds, in the order it is spoken.

- `location.search` (the query string)
- `location.hash` (the URL fragment)
- `document.referrer` (the previous URL)
- `window.name` (survives navigation between pages)
- `document.cookie`
- `localStorage`
- `postMessage` (the `event.data` value from another window)

**ON SCREEN (header over column 1):** `data an attacker can influence`

**DIALOGUE:** "A DOM-based vulnerability has three parts: a source, a data flow, and a sink. A source is a property that holds data an attacker can influence. The query string, the URL fragment, the referrer, window dot name, cookies, local storage, and the data of an incoming postMessage all count."

### Beat 3B: Data flow and sinks (2:12 to 2:34)

**MOTION:** Focus moves to column 2. A data token enters at the left and passes through four small inline boxes in order: `slice()`, `decodeURIComponent()`, `replace()`, `if (...)`. The token changes shape slightly at each box (a trailing character is trimmed, a `%3C` becomes `<`, one pattern is swapped out), then exits right.

**MOTION:** Focus moves to column 3. Five sinks stack in, each with a short effect tag that appears as the sink is named.

- `innerHTML` / `outerHTML`: parses HTML
- `document.write()`: parses HTML
- `eval()` / `setTimeout(string)`: runs code
- `location.href` / `location.assign()`: navigates
- `setAttribute()`: can set event handlers such as `onclick`

**DIALOGUE:** "The data flow is whatever the script does with the value on the way: slicing, decoding, regex replacement, conditions. A sink is a function or property that does something dangerous with its input. innerHTML parses HTML. eval runs code. location dot href navigates. setAttribute can set event handlers."

### Beat 3C: The rule (2:34 to 2:40)

**MOTION:** A single line draws from the top source row, through the data-flow column, into the top sink row. It locks into place and a label appears on it.

**ON SCREEN:** `source reaches sink without safe handling = vulnerability`

**DIALOGUE:** "When a source reaches a sink without safe handling, the vulnerability exists."

### Beat 3D: QUIZ 1 (2:40 to 3:20)

**Layout:** wipe to a full-frame quiz card. The header reads `QUIZ 1: WHICH ONE IS A DOM-BASED VULNERABILITY?` Three code cards sit side by side under it, numbered A, B, C.

```js
// Option A
const msg = new URLSearchParams(location.search).get("msg");
document.getElementById("out").textContent = msg;
```

```js
// Option B
const raw = decodeURIComponent(location.hash.slice(1));
document.getElementById("out").innerHTML = raw;
```

```html
<!-- Option C: arrives in the server's HTTP response -->
<div id="out">Hello, attacker_input_from_server</div>
```

**DIALOGUE (2:40 to 2:52):** "Quiz one. Three snippets, and only one is a DOM-based vulnerability. Check where each value comes from and where it ends up."

**MOTION (2:52 to 2:58):** A 6-second radial countdown starts in the corner with one tick marker per second. The narrator is silent for the full 6 seconds.

**MOTION (2:58 to 3:20):** On time-out, Options A and C dim and Option B gets a checkmark. Three annotations appear:

- Beside A, a stamp: `SAFE SINK: textContent`
- Beside C, a stamp: `SERVER-SIDE REFLECTION, NOT DOM`
- Beside B, a traced line: `location.hash`, then `decodeURIComponent`, then `innerHTML`

**DIALOGUE (2:58 to 3:20):** "Option B. It reads location dot hash, decodes it, and writes it with innerHTML. Option A reads an attacker-controlled value, but textContent treats it as plain text. Option C is server-side reflection: the server put the input into the HTML before the browser received it."

**Answer:** B. **Spoken words in this scene:** 176 (about 73 seconds), plus the 6-second countdown. The rest is the list build-ins and the card wipe.

## Scene 4: How They Are Broken, Three Exploit Paths (3:20 to 4:45)

**Goal:** show three concrete ways a source reaches a sink: an HTML sink, a navigation sink, and a broken message-origin check.

**Layout:** stacked split. The top 40% shows the vulnerable JavaScript. The bottom 60% shows the address bar, the live DOM tree, and the browser's behavior, reacting step by step. The code block is swapped between cases; the bottom panel is reused.

### Beat 4A: innerHTML (3:20 to 3:58)

**VISUAL (top):** the vulnerable search-results code.

```js
const params = new URLSearchParams(location.search);
const query = params.get("q");
document.getElementById("results").innerHTML = "Results for: " + query;
```

**VISUAL (bottom):** the address bar loads this URL. The DOM tree shows an empty `div#results` under `body`.

```text
https://shop.example/search?q=<script>alert(1)</script>
```

**MOTION:** On Enter, the address bar re-renders the URL with `%3C` and `%3E` in place of the angle brackets. A small tag follows the value into the script: `URLSearchParams.get() decodes it back to <`. (This is why query-string payloads reach the sink as real tags.)

**MOTION:** A `script` node appears inside the `div#results` branch. A `Run` gear icon next to it gets a strike-through, with a callout: `HTML spec: script elements inserted through innerHTML do not execute`.

**DIALOGUE (3:21 to 3:39):** "Case one: innerHTML. This script takes the q parameter and writes it into the results container. Send a script tag and the node lands in the DOM, but it does not run. The HTML spec says script elements inserted through innerHTML are not executed."

**VISUAL (3:39 to 3:43):** The URL in the address bar is replaced with the second payload.

```text
https://shop.example/search?q=<img src=x onerror=alert(document.domain)>
```

**MOTION:** An `img` node attaches under `div#results`. The browser tries to load `x`, a `404` icon flashes, the `onerror` attribute lights up, and a JS-execution box fires. An alert modal opens showing the page's domain.

**ON SCREEN (small footnote):** `same idea: <svg onload=...>`

**DIALOGUE (3:43 to 3:56):** "Send an image with a broken source and an onerror handler instead. The browser parses the element, fails to load the image, fires onerror, and your JavaScript runs in the page's origin."

### Beat 4B: Navigation sinks (3:58 to 4:22)

**VISUAL (top):** the code swaps to a post-login redirect.

```js
const next = new URLSearchParams(location.search).get("next");
if (next) {
  window.location.href = next;
}
```

**MOTION (bottom):** the bottom panel splits into two parallel tracks that run at the same time.

- **Track 1 (left):** the URL `?next=https://phish.example` loads. The address bar leaves the legitimate site and a fake login page renders. Label: `DOM open redirect`.
- **Track 2 (right):** the URL `?next=javascript:alert(document.domain)` loads. The address bar does not change origin, and an alert modal opens on the original page. Label: `DOM XSS through a URL sink`.

**DIALOGUE (3:59 to 4:20):** "Case two: navigation sinks. This login page reads a next parameter and assigns it to window dot location dot href. Pass an external HTTPS address and the visitor lands on the attacker's page: a DOM-based open redirect. Pass a javascript: URL and the browser runs your code in the site's origin."

### Beat 4C: A broken postMessage origin check (4:22 to 4:45)

**VISUAL (top):** the code swaps to a message listener.

```js
window.addEventListener("message", (event) => {
  if (event.origin.includes("app.example")) {
    document.getElementById("widget").innerHTML = event.data;
  }
});
```

**VISUAL (bottom):** two browser windows side by side. Left window address: `https://app.example.attacker.net`. Right window address: `https://app.example`. The left window holds the right one in a frame, so it can post to it.

**MOTION:** A message envelope carrying `<img src=x onerror=alert(1)>` flies from the left window to the right. Zoom into the `if` line. The substring `app.example` highlights inside `https://app.example.attacker.net`, and the condition flips to `TRUE`. The envelope contents then travel into the `widget` node through `innerHTML`.

**ON SCREEN (appears after the zoom):** `strict check: event.origin === "https://app.example"`

**DIALOGUE (4:23 to 4:43):** "Case three: postMessage. Pages use it to talk across windows and iframes. This listener checks the sender with origin dot includes. That only tests for a substring, so a page hosted on app dot example dot attacker dot net passes the check, and its message goes straight into innerHTML."

Hold the final frame for 2 seconds.

**Spoken words:** 176 (about 73 seconds). The remaining 12 seconds are the payload swaps, the split-screen setup, and the holds.

## Scene 5: Quiz 2, Why Did the Exploit Fail? (4:45 to 5:37)

**Goal:** teach the most common reason a correct-looking DOM payload does nothing: the browser encoded it before the script read it.

**Layout:** a full-frame challenge card. Code on top, a browser address bar in the middle, three answer boxes below. A thin console strip is reserved at the very bottom for the reveal.

### Beat 5A: Set up the puzzle (4:45 to 5:03)

**VISUAL:** The challenge code and the test URL build in, code first, then the address bar typing the URL.

```js
// Page script
document.getElementById("banner").innerHTML = location.hash.slice(1);
```

```text
Test URL entered in Chrome:
https://site.example/#<img src=x onerror=alert(1)>
```

**MOTION:** On Enter, the page area below the address bar renders the text `%3Cimg%20src=x%20onerror=alert(1)%3E` as plain text. No image appears and no alert opens. A `no alert` label sits beside it.

**ON SCREEN (three answer boxes appear one at a time):**

- **A.** `innerHTML` blocks `img` event handlers in Chrome.
- **B.** `location.hash` holds percent-encoded text, so `innerHTML` receives no real tags.
- **C.** Inline scripts cannot read `location.hash`.

**DIALOGUE (4:45 to 5:03):** "Quiz two. This code slices the hash and writes it into innerHTML. In Chrome you add an img onerror payload after the hash and press enter. The page shows the payload as text and no alert fires. Why?"

### Beat 5B: Countdown (5:03 to 5:09)

**MOTION:** A 6-second radial countdown with one tick per second. Silent for the full 6 seconds.

### Beat 5C: Answer and the ways around it (5:09 to 5:37)

**MOTION:** Options A and C dim. Option B gets a checkmark.

**VISUAL:** Zoom into the address bar. The typed string morphs, character by character, into the value the script actually reads. The console strip at the bottom shows it:

```text
location.hash === "#%3Cimg%20src=x%20onerror=alert(1)%3E"
```

**MOTION:** The screen splits into two lanes that show when the payload does run.

1. **Lane 1, page decodes the value.** The script line changes to `innerHTML = decodeURIComponent(location.hash.slice(1))`. The `%3C` converts back to `<` and an `img` node attaches. A small tag reads `the Scene 1 page worked for this reason`.
2. **Lane 2, source the browser does not encode.** Three source chips drop in: `postMessage event.data`, `localStorage`, `document.cookie`. Each chip carries a raw `<img ...>` string straight to the sink.

**ON SCREEN (small footnote):** `Encoding is applied by the browser. Behavior differs by browser and version, so test in the target browser.`

**DIALOGUE (5:09 to 5:37):** "B. Browsers that follow the URL standard percent-encode spaces, double quotes, angle brackets, and backticks in the fragment. So location dot hash returns percent 3C img, and innerHTML receives plain text. The payload works if the page decodes the value first, or if the data comes from a source the browser does not encode, such as postMessage, local storage, or a cookie."

**Answer:** B. **Spoken words:** 100 (about 41 seconds), plus the 6-second countdown.

## Scene 6: Five Checks for DOM Challenges and Audits, With a Mini Quiz (5:37 to 7:30)

**Goal:** give the viewer a repeatable procedure for finding a DOM bug and confirming a fix.

**Layout:** a simulated browser DevTools window fills the frame and switches between the **Elements**, **Sources**, **Console**, and **Network** tabs. A numbered checklist, `1` to `5`, is pinned down the left margin. Each number gets a checkmark when its beat ends.

### Beat 6A: Intro (5:37 to 5:42)

**MOTION:** The DevTools frame slides in. The five checklist slots appear empty, one after another.

**DIALOGUE:** "Before guessing payloads, run five checks."

### Check 1: Live DOM, not View Source (5:42 to 5:58)

**VISUAL:** A split pane. Left, labeled `View Source (Ctrl+U)`: it shows an empty `<div id="app"></div>`. Right, labeled `DevTools: Elements`: the same `div` holds a populated set of child nodes.

**MOTION:** The view switches to the **Network** tab and opens the document response. It contains no payload. The Elements tree still does.

**ON SCREEN:** `payload missing from the response, present in Elements = DOM-based`

**DIALOGUE:** "One. Read the live DOM in DevTools Elements, not View Source. View Source shows the original server response. Anything JavaScript adds later appears only in Elements."

### Check 2: Trace source to sink and read the branches (5:58 to 6:20)

**VISUAL:** Switch to the **Sources** tab. Open global search (`Ctrl+Shift+F`), type `innerHTML`, and click one match. The file opens on that line.

**MOTION:** A breakpoint marker is placed on the sink line. The page reloads and execution pauses on it. The **Call Stack** panel on the right highlights. In the code just above the sink, an `if (mode === "preview")` block highlights.

**ON SCREEN (small footnote):** `no obvious sink? Elements > right-click the node > Break on > subtree modifications`

**DIALOGUE:** "Two. Trace the path from source to sink. Search the scripts for sinks like innerHTML, or set a breakpoint on the sink line and read the call stack. Check every condition on the way, because many sinks only run for a specific flag or state."

### Check 3: Read the exact string at the sink (6:20 to 6:34)

**VISUAL:** Still paused on the breakpoint. The cursor hovers over the input variable. The **Scope** panel highlights and shows the literal string, with three small tags showing which step produced it: `after replace()`, `after decodeURIComponent()`, `after JSON.parse()`.

**DIALOGUE:** "Three. Pause at the sink and read the exact string in the Scope panel. Splitting, decoding, and replace calls change your input before it arrives."

### Check 4: Match the payload to the context, with a mini quiz (6:34 to 7:12)

**VISUAL:** A card replaces the DevTools view, headed QUIZ 3: WHICH PAYLOAD RUNS?. The code on top, three payload cards below.

```js
box.innerHTML = '<input value="' + q + '">';
```

- **A.** `<img src=x onerror=alert(1)>`
- **B.** `"><img src=x onerror=alert(1)>`
- **C.** `javascript:alert(1)`

**DIALOGUE (6:34 to 6:44):** "Four. Match the payload to the context. This input's value attribute is built with innerHTML. Which payload runs?"

**MOTION (6:44 to 6:50):** A 6-second radial countdown. Silent.

**MOTION (6:50 to 7:12):** B gets a checkmark. Under each card, the resulting markup renders:

- A: `<input value="<img src=x onerror=alert(1)>">`. The payload sits inside the attribute as text. Label: `still inside the attribute`.
- B: `<input value="">` followed by a separate `img` node. Label: `quote closes the attribute, bracket closes the tag`.
- C: `<input value="javascript:alert(1)">`. Label: `value is not a URL sink`.

Then a 2x2 grid replaces the cards, one cell per insertion context, each cell showing its marker and its requirement:

```html
<!-- 1. HTML body: needs a tag with an event handler -->
<div>INJECT_HERE</div>

<!-- 2. HTML attribute: needs a quote breakout -->
<input value="INJECT_HERE">

<!-- 3. JavaScript string: needs syntax closure -->
<script>const user = "INJECT_HERE";</script>

<!-- 4. URL sink: needs the javascript: scheme -->
<a href="INJECT_HERE">Continue</a>
```

**DIALOGUE (6:50 to 7:12):** "B. It closes the attribute and the tag, then adds an image with onerror. A stays inside the attribute as text. C is not a URL sink. Body contexts need a tag, attributes need a quote breakout, script strings need syntax closure, and URL sinks need a javascript: scheme."

**Answer:** B.

### Check 5: Defenses and fix verification (7:12 to 7:30)

**VISUAL:** Switch to the **Console** tab. It shows `Refused to execute inline event handler because it violates the following Content Security Policy directive`.

**MOTION:** A verification card replaces the console. It shows a benign test string, then the **Elements** tab where that string sits as one `#text` node under its parent, with no extra child elements and no broken attributes.

```text
Canary input: testCanary"'<>
```

**DIALOGUE:** "Five. Check defenses and verify the fix. Watch the Console for Content Security Policy errors. Submit a string with quotes and angle brackets, then confirm Elements shows it as a single text node with no new elements or attributes."

All five checklist numbers are now checked.

**Spoken words:** 208 (about 86 seconds), plus the 6-second countdown. The rest is tab switches and the 2x2 grid build.

## Scene 7: Quiz 4, Audit the Developer's Fix (7:30 to 8:17)

**Goal:** apply everything so far to a patch that looks right and is only half right, and end on the correct URL validation pattern.

**Layout:** a full-frame code-review panel titled `QUIZ 4: IS THIS FIX SAFE?`. The patched code sits on top. Three answer boxes sit below it.

### Beat 7A: Set up the review (7:30 to 7:44)

**VISUAL:** The patched code builds in line by line. The two fixes are labeled with comments.

```js
const params = new URLSearchParams(location.search);
const user = params.get("user");
const next = params.get("next");

// Fix 1
document.getElementById("greeting").textContent = "Welcome, " + user;

// Fix 2
if (next && next.startsWith("http")) {
  window.location.href = next;
}
```

**ON SCREEN (answer boxes appear one at a time):**

- **A.** Both fixes are secure.
- **B.** Fix 1 still allows DOM XSS; Fix 2 is safe.
- **C.** Fix 1 is safe, but Fix 2 still allows a DOM-based open redirect.

**DIALOGUE:** "Final quiz. A developer patched this page. The greeting uses textContent, and the redirect checks that the value starts with http. Is it safe, or did something slip through?"

### Beat 7B: Countdown (7:44 to 7:50)

**MOTION:** A 6-second radial countdown with one tick per second. Silent.

### Beat 7C: Answer and the right fix (7:50 to 8:17)

**MOTION:** Options A and B dim. Option C gets a checkmark. A checkmark also appears beside the `Fix 1` comment.

**MOTION:** Beside Fix 2, the string `https://attacker.example` enters `next.startsWith("http")`. The condition flips to `TRUE`, and the address bar in a small inset leaves the site for `attacker.example`.

**MOTION:** The Fix 2 block slides out. The corrected block slides in, and the three test strings run through it one at a time with results in a small table.

```js
// Safe URL validation
const parsed = new URL(next, location.origin);
if (parsed.origin === location.origin) {
  window.location.href = parsed.href;
}
```

| Input | Parsed origin | Result |
| --- | --- | --- |
| `/account` | same origin | allowed |
| `//attacker.example` | `attacker.example` | blocked |
| `javascript:alert(1)` | `null` | blocked |

**ON SCREEN (under the block):** `or compare parsed.host against an allowlist of trusted hosts`

**DIALOGUE:** "C. Fix one is solid, because textContent never parses HTML. Fix two blocks javascript: URLs, so the XSS is closed. But https colon slash slash attacker dot example starts with http, so the open redirect remains. Parse the value with the URL constructor against your own origin and compare origins, or check the host against an allowlist."

**Answer:** C. **Spoken words:** 86 (about 36 seconds), plus the 6-second countdown. The rest is the slide-out and the test table.

## Scene 8: Closing Mental Model (8:17 to 8:37)

**Goal:** compress the video into one map the viewer can reuse.

**Layout:** a single summary canvas. The four visual modules from earlier scenes sit in one horizontal row, each with a small caption under it.

1. `Live DOM Tree` (why it exists), reused from Scene 2.
2. `Source, Flow, Sink` (how it breaks), reused from Scenes 3 and 4.
3. `Live Elements, Runtime Value, Context` (how to test), reused from Scene 6.
4. `Safe Sinks and Strict Origin Checks` (how to verify the fix), reused from Scene 7.

### Timing of the four light-ups

| Time | Spoken phrase | Module that lights up |
| --- | --- | --- |
| 8:17 to 8:21 | "The DOM lets client-side code change the page directly." | 1 |
| 8:21 to 8:25 | "Every DOM-based vulnerability is untrusted input reaching a dangerous sink." | 2 |
| 8:25 to 8:31 | "Read the live tree, check the exact string at the sink, match the context," | 3 |
| 8:31 to 8:33 | "and validate URLs by origin." | 4 |

**MOTION:** The four modules light up in the order above, each connecting to the one before it by an arrow. After the last word, the arrows lock into a single connected diagram at 8:33.

**DIALOGUE:** "The DOM lets client-side code change the page directly. Every DOM-based vulnerability is untrusted input reaching a dangerous sink. Read the live tree, check the exact string at the sink, match the context, and validate URLs by origin."

Hold the finished diagram for 4 seconds, then cut to black at 8:37.

**Spoken words:** 38 (about 16 seconds).

## Notes: what changed from your example

The structure and quiz style are yours. These are the changes, and why.

- **Runtime math.** Your header said 8:15, the scenes ended at 8:20, and 1,180 words at 145 WPM plus the countdowns comes to about 8:26. I recounted the dialogue (1,002 words) and set every timestamp from it, so the sub-beat times add up.
- **Scene 5 explanation.** The example said browsers encode `location.hash`, then offered an `iframe` / `window.open` bypass that is not a real mechanism. The script now gives the two real routes: the page decodes the value, or the data comes from a source the browser does not encode (`postMessage`, `localStorage`, cookies).
- **Scene 1 and 4A consistency.** A payload typed after the hash would be encoded, so Scene 1 now uses a page that calls `decodeURIComponent`, and Scene 5 points back to it. In Scene 4A, `URLSearchParams.get()` decodes the query string, which is why a query-string payload reaches `innerHTML` as real tags. Without these two details, Scenes 1, 4, and 5 would contradict each other.
- **Quizzes.** There are four instead of three, spread at 2:52, 5:03, 6:44, and 7:44. The new Quiz 3 sits inside Check 4 and tests payload-to-context matching, which the example only listed. The audit quiz is now Quiz 4.
- **Quiz 1, Option C.** It is labeled server-side reflection, not DOM-based, because the bug is in the server's output.
- **Scene 4C.** Added that the attacker page must hold the target in a frame to post to it, and the strict-equality fix.
- **Scene 7.** Added a three-row test table for the corrected URL check (`/account`, `//attacker.example`, `javascript:alert(1)`).
- **Cleanup.** Removed the broken markdown links that were pasted into the example's URLs, and rewrote the dialogue as short direct statements.

**Verify before recording.** I could not run a browser here. The Scene 5 result follows the URL standard's fragment encoding rules, and browsers have differed on fragment encoding by engine and version. Test the exact payload in the Chrome build you screen-record. If it does not encode as shown, change the on-screen console line to what Chrome returns; the spoken answer still holds for browsers that follow the standard.

**Sources**

- [PortSwigger Web Security Academy: DOM-based vulnerabilities](https://portswigger.net/web-security/dom-based) for the source and sink definitions and the sink list.
- [WHATWG URL Standard](https://url.spec.whatwg.org/#fragment-percent-encode-set) for the fragment percent-encode set: space, double quote, `<`, `>`, and backtick.
- Browser differences on fragment encoding, from bug trackers seen in search results and not opened in full: [Mozilla bug 1093611](https://bugzilla.mozilla.org/show_bug.cgi?id=1093611) (Firefox returns the encoded fragment) and the [CVE-2021-1825 write-up](https://www.levelblue.com/blogs/spiderlabs-blog/cve-2021-1825-inadequate-input-encoding-in-webkit/) (a WebKit case where the fragment was not encoded).
