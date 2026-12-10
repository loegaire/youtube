# SSTI Explainer Video Script (8 min)

Dec 2, 2026 · @sadda

## Production notes

- Target runtime: 8:00. Dialogue only (directions/visual cues excluded from runtime): \~1,300 words at \~155–160 wpm.
- Format per scene: Layout → Visual cues → Directions (structural/motion only, no styling or theme notes) → Dialogue.
- Worked CTF example: picoCTF 2025 **SSTI1** and **SSTI2** (author Venax) — a single-input Flask/Jinja2 "announce" app, basic version then a filtered version.
- Quizzes: 3 total, placed at 2:30, 4:50, and 7:35, spaced through the runtime per request.

| Scene | Timestamp | Content |
| --- | --- | --- |
| 1 | 0:00–0:40 | Hook — live {{7\*7}} demo |
| 2 | 0:40–1:40 | Why template engines were invented |
| 3 | 1:40–2:30 | How a template engine actually works |
| 4 | 2:30–3:00 | Quiz 1 |
| 5 | 3:00–4:00 | How engines get broken — object traversal |
| 6 | 4:00–4:50 | Detection methodology (Kettle: Detect/Identify/Exploit) |
| 7 | 4:50–5:10 | Quiz 2 |
| 8 | 5:00–7:00 | picoCTF SSTI1 → SSTI2 walkthrough |
| 9 | 7:00–7:35 | Verification checklist |
| 10 | 7:35–8:00 | Quiz 3 + outro |

## Scene 1 — The hook (0:00–0:40)

**Layout:** Full-screen split. Left half: a plain browser window showing a one-field form, label "What do you want to announce?", a text box, and an Ok button. Right half: a blank terminal, dark background, cursor blinking.

**Visual cues:** Cursor moves into the form's text box. Text appears character by character: `{{7*7}}`. Click on Ok. The page reloads and shows a response line. The text `49` appears large, centered, and alone for a beat before the rest of the layout returns.

**Directions:** Open on a static two-second hold of the empty form, no motion, before anything types. Cut to a close-up push-in on the response line once `49` renders — hold that frame through the next two sentences of dialogue.

**Dialogue:** "This is a web app. One input box. You type a message, it gets announced back to you. Simple. Now watch what happens when I type this instead: curly-brace, curly-brace, seven times seven, curly-brace, curly-brace. I click submit. The page doesn't show me my text back. It shows me forty-nine. The server did math on what I typed. That means the server isn't just displaying my input — it's running it. That's server-side template injection, SSTI, and in the next eight minutes you'll see where it came from, how it gets broken, and how to confirm one properly."

## Scene 2 — Why template engines exist (0:40–1:40)

**Layout:** Two stacked code panels, top labeled "Before", bottom labeled "After". Top panel: a PHP-style file mixing HTML tags and inline logic line by line. Bottom panel: a short application file on one side handing a data object to a separate template file on the other.

**Visual cues:** Top panel fades in first, lines highlighting one at a time to show logic and markup interleaved. It fades down as the bottom panel fades in, with an arrow drawn from the application file to the template file.

**Directions:** Hold each panel on screen for roughly the length of its matching dialogue beat. Highlight moves line by line in the top panel, then the arrow draws once in the bottom panel and stays.

**Dialogue:** "Early web pages were built by printing HTML straight out of the application code. A line of database logic, a line of HTML, another line of logic, over and over in the same file. Change the wording on a button and you're editing a file full of queries and business rules. That's the problem template engines were built to solve: separate what the page looks like from what the server computes. Smarty did this for PHP starting in 2000. Then came Twig, FreeMarker, Velocity for Java, Jinja2 for Python, Handlebars for JavaScript. The idea is always the same — the application hands the template some data, the template has its own small language for inserting that data, looping over lists, and showing conditions, and it produces the final page. Designers edit templates, engineers edit code. That split is the whole point."

## Scene 3 — How a template engine actually works (1:40–2:30)

**Layout:** Horizontal five-stage sequence across the screen: Template source → Parser → Compiled code → Runs with your data → HTML output.

**Visual cues:** Each stage is a labeled box. As dialogue reaches each stage, that box brightens and the previous one dims to the background. The third stage, "Compiled code", gets a brief secondary label underneath it reading the engine's output language (Python, PHP, Java depending on engine named).

**Directions:** Boxes appear left to right, one per dialogue beat, previous box remaining visible but dimmed rather than disappearing, so the full chain is visible by the end of the scene.

**Dialogue:** "Here's the part most explanations skip. A template isn't just a string with blanks to fill in. The engine parses the template text and compiles it down to real, executable code in whatever language the engine itself is written in — Python for Jinja2, PHP for Twig and Smarty, Java for FreeMarker and Velocity. Then it runs that generated code with your variables plugged in. So when a template says show the user's name, what actually executes is a small program that fetches that variable and writes it to the output. The engine is a mini programming language sitting inside your application. And a mini programming language that runs real expressions is exactly where things go wrong, if an attacker gets to write part of that template instead of just filling in a blank."

## Scene 4 — Quiz 1 (2:30–3:00)

**Layout:** Full-screen quiz card: question text at top, four lettered options listed below.

**Visual cues:** Question appears first, alone, for a couple of seconds. Then the four options drop in together. After a pause, the correct option gets a checkmark and the other three dim.

**Directions:** Hold on the bare question for a beat before the options appear, long enough for a viewer to actually think, not just read.

**Dialogue:** "Quick check before we go further. An app takes your name and renders 'Hello, {{name}}'. You submit {{7\*7}} as your name and the page shows 'Hello, 49'. What does that tell you? A: the app has a typo. B: the app is vulnerable to SQL injection. C: your input is being evaluated as template code, not just inserted as text. D: the app crashed. Pause it if you want to think. The answer is C."

## Scene 5 — How they get broken: object traversal (3:00–4:00)

**Layout:** Dark terminal-style screen. A single expression builds up left to right, one attribute appended per line, each new line below the last.

**Visual cues:** Line 1: `''` with a small label "an empty string". Line 2: `''.__class__` with label "→ its type". Line 3: `''.__class__.__mro__` with label "→ its inheritance chain". Line 4: the chain's base entry highlighted, label "→ the base object class". Line 5: `.subclasses()` appended, label "→ every loaded class".

**Directions:** Type-on effect, one attribute segment per line. Each completed line stays on screen and shifts upward as the next line types in below it, so the full chain is visible stacked by the end of the scene.

**Dialogue:** "If the engine lets you reach outside its sandbox, this is usually how. Take Jinja2. Every Python object has a class attribute that points to its type. An empty string's class is the string type. From a type you can reach its method resolution order — the full chain of classes it inherits from. Somewhere in that chain sits the base object class. And every class ever defined inherits from it, which means you can ask that base class for its subclasses and get a list of basically every class loaded in the running program. Scroll through that list far enough and you'll find things like subprocess launchers or file handlers. Pick the right one, call it with a command, and you're no longer formatting text. You're executing code on the server, with whatever permissions that server process has."

## Scene 6 — How to detect it properly (4:00–4:50)

**Layout:** Numbered three-step list filling the screen: 1. Detect, 2. Identify, 3. Exploit. Small citation line beneath the title: "Methodology: James Kettle, PortSwigger, 2015".

**Visual cues:** Step 1 appears with an example polyglot payload beside it. Step 2 appears with a short side-by-side of two engines' syntax that look similar but aren't interchangeable. Step 3 appears with a generic "engine-specific chain" placeholder.

**Directions:** Steps reveal top to bottom, one per dialogue beat; the prior step dims but stays visible so the three-step shape is on screen together by the end.

**Dialogue:** "There's an actual methodology for this, published by James Kettle at PortSwigger back in 2015, and it's still the one people use. Step one, detect: throw in a short polyglot payload that means something in several template languages at once — something like curly-brace curly-brace seven times seven curly-brace curly-brace, dollar-sign curly-brace seven times seven curly-brace. If any part gets evaluated instead of reflected, you likely have injection. Step two, identify: figure out which engine you're talking to, because Jinja2 syntax doesn't work on Twig, and Twig payloads don't work on FreeMarker. Different engines, different attack surface entirely. Step three, exploit: once you know the engine, you look up or build the specific chain of objects or functions that engine exposes to get code execution."

## Scene 7 — Quiz 2 (4:50–5:10)

**Layout:** Same quiz card style as Scene 4, question then three options.

**Visual cues:** Question holds alone briefly, then options appear together, then correct one highlights.

**Directions:** Same pacing as Quiz 1 — pause before revealing options.

**Dialogue:** "Second check. You confirm injection with {{7\*7}} returning 49. Before writing an exploit payload, what should you do next? A: immediately try to read /etc/passwd. B: figure out which template engine is running, since Jinja2 and Twig payloads aren't interchangeable. C: give up, it's probably patched. The answer is B — identify before you exploit."

## Scene 8 — Real CTF walkthrough: picoCTF SSTI1 → SSTI2 (5:00–7:00)

**Layout:** Browser + terminal split, recreated generically (a plain form labeled "What do you want to announce?" with a text box and response area below it — not a literal screen capture, a built recreation of the challenge's page).

**Visual cues:**

- Part A: type `{{7*7}}` into the box, submit, response shows `49`.
- Part B: payload line builds on screen piece by piece: `config` → `.__class__` → `.__init__` → `.__globals__['os']` → `.popen('cat flag')` → `.read()`. Submit. Response area shows a flag-shaped string.
- Part C: cut to a near-identical form, but the challenge text above it now reads: "I read about input sanitization, so now I remove any kind of characters that could be a problem." Resubmit the exact same payload — response comes back broken/empty, with the stripped characters visually struck through in the payload line.
- Part D: payload rebuilt using `|attr(...)` instead of bracket access and split string pieces that rejoin inside the template, shown as fragments sliding together into one line.

**Directions:** Linear walkthrough, no cuts away from the split screen within the scene. Hold each submit/response pair for a full beat before moving to the next part.

**Dialogue:** "Let's use a real one. picoCTF has a pair of challenges called SSTI1 and SSTI2, both built around a tiny Flask app that says it lets you announce whatever you want. One input box, your text gets echoed back. First move, same test as before: curly-brace curly-brace seven times seven curly-brace curly-brace. It comes back as 49. Confirmed — and since it's Flask, the engine is almost certainly Jinja2. Now we escalate. Flask apps expose a built-in object called config inside Jinja2 templates. So we walk the chain: config, then class, then init, then globals — that last one hands you the entire global namespace the application is running in, as a dictionary. Inside that dictionary sits the os module, because somewhere, something imported it. So the payload reads: config, class, init, globals, then os in brackets, then popen, cat flag, then read. Submit that, and the page prints the flag file's contents, right there in the response. That's SSTI1 solved. SSTI2 is the same app, but now it strips certain characters before rendering — the challenge description literally says it removes anything that could be a problem. Send the exact same payload and it comes back broken, because part of it got stripped. This is where filter bypass starts: swap bracket access for the attr filter, split blacklisted words into pieces that get concatenated back together inside the template, or encode the blocked characters so the filter doesn't recognize them. Same vulnerability, same target, just a sanitizer standing in the way."

## Scene 9 — Verification checklist (7:00–7:35)

**Layout:** Four-item checklist filling the screen, one line each, checkmark boxes to the left of each line (unticked at first).

**Visual cues:** Each item's checkbox ticks in as its dialogue line finishes, in sequence top to bottom.

**Directions:** Items appear one at a time, tied to the dialogue beat; prior items stay visible and ticked, nothing scrolls off.

**Dialogue:** "So what do you actually verify, every time, in an SSTI challenge or a real assessment? One: confirm execution, not just reflection — a math payload proves code is running, not just that your string shows up unescaped. Two: identify the exact engine, and its version, before you pick a payload, since a chain like globals doesn't exist the same way in every engine. Three: check if there's a sandbox or a filter in front of it, and work out what it blocks by testing one character class at a time. Four: once you get execution, confirm it quietly — read a harmless file first, don't blow up the server."

## Scene 10 — Quiz 3 + outro (7:35–8:00)

**Layout:** Quiz card first (true/false, two options), then a hard cut to a plain closing card with the one-sentence recap as the only text on screen.

**Visual cues:** Quiz question holds alone, then True/False options appear, correct one highlights. Cut to black, then the closing sentence fades in centered, word by word or as a whole line.

**Directions:** Clean cut between the quiz card and the closing card — no transition effect beyond the cut itself. Closing line holds on screen through the final words of dialogue, then holds a beat after the dialogue ends before cutting to black.

**Dialogue:** "Last one. True or false: if a template engine escapes HTML automatically, that means it's safe from SSTI. False — HTML escaping stops cross-site scripting, it does nothing to stop your input from being parsed as template code in the first place. Those are two separate problems. So, in one sentence: SSTI happens when user input gets treated as template source instead of template data, and it was always possible the moment template engines became powerful enough to run real expressions, not just fill in blanks."

## Sources

- [PortSwigger — Server-Side Template Injection (Kettle, 2015)](https://portswigger.net/research/server-side-template-injection)
- [PortSwigger Web Security Academy — SSTI methodology](https://portswigger.net/web-security/server-side-template-injection)
- [picoCTF SSTI1 writeup (Venax, 2025)](https://mh4ck3r0n3.github.io/posts/2025/03/17/stti1)
- [picoCTF SSTI2 writeup — filter bypass](https://mh4ck3r0n3.github.io/posts/2025/03/17/stti2)
- [picoCTF SSTI2 walkthrough](https://infosecwriteups.com/picoctf-ssti2-walkthrough-23ff172ece5d)
- [Smarty (template engine) — background](<https://en.wikipedia.org/wiki/Smarty_(template_engine)>)
