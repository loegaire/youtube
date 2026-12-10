# XXE explainer video script (8+ min)

Dec 3, 2026 · @sadda

## Production notes

- **Runtime target:** 8:00-8:45. Four parts, roughly 2 min each, plus cold open and recap.
- **Visual style:** flat vector diagrams, terminal/code windows for payloads, a recurring split-screen "Client to Parser to Filesystem" diagram built on across the video.
- **On-screen layout zones** referenced in scene blocks below:
  - FULL: full-frame visual, no host-cam.
  - L/R SPLIT: left = narration text/diagram, right = code/terminal.
  - LOWER THIRD: payload or term pinned at bottom while narration continues over the main visual.
  - QUIZ CARD: full-frame multiple-choice card, 5-7 sec hold, then reveal.
- **Recurring diagram asset:** "The Request Pipeline" - Client to XML Parser to DTD/Entity resolver to App logic to Response. Reused and re-highlighted in Parts 2-4 instead of redrawn each time.
- Directions below are structural/motion only (cuts, pans, zooms, element entry/exit) - no color or theme cues; a visual designer owns styling.

## Part 1 - Cold open + what XML entities are for (0:00-2:00)

**\[0:00-0:20\] FULL - Cold open** VISUAL: Terminal window types out a web request in real time: a login form submitting XML. Text on screen: "This one tag can read your server's private keys." DIRECTION: Hard cut in on the terminal, hold, then punch-in zoom on the submitted XML body. DIALOGUE: "This is a login form. Somewhere behind it, a parser is about to read a file it was never supposed to touch. By the end of this video you'll know how, and how to catch it before it ships."

**\[0:20-0:50\] L/R SPLIT - What XML actually is** VISUAL LEFT: Plain XML document building line by line: `<user><name>Thinh</name><role>student</role></user>`. VISUAL RIGHT: The same data as a tree diagram - root node branching into child nodes. DIRECTION: Lines type in on the left in sync with branches drawing in on the right. DIALOGUE: "XML is just structured text. Tags wrap data, data nests inside other data, and almost every enterprise system from banking to healthcare to office software still passes it around under the hood - SOAP APIs, SVG images, DOCX files, SAML logins."

**\[0:50-1:25\] FULL - Entities: copy-paste for XML** VISUAL: A long repeated string ("Hanoi University of Science and Technology") appearing five times in a document, then collapsing into a single short tag `&hust;` that expands back out on hover. DIRECTION: Five long strings slide together and compress into the entity tag; on a beat, the tag expands back to full text like a spring. DIALOGUE: "XML lets you define a shortcut called an entity. Define it once in a DTD - a Document Type Definition - reference it anywhere with an ampersand, and the parser swaps it back in. That's it. That's the whole feature."

**\[1:25-1:55\] L/R SPLIT - The external entity: the feature that goes too far** VISUAL LEFT: Entity definition `<!ENTITY hust "Hanoi University">` with word INTERNAL stamped beside it. VISUAL RIGHT: Entity definition `<!ENTITY xxe SYSTEM "file:///etc/passwd">` with word EXTERNAL stamped beside it, an arrow pointing from SYSTEM out to a filesystem icon. DIRECTION: Left card locks in place; right card's SYSTEM keyword pulses, then an arrow draws from it out to a folder icon off-frame. DIALOGUE: "The spec didn't stop at text shortcuts. An entity can also point SYSTEM at an external resource - a file path, or a URL. When the parser resolves that entity, it fetches whatever's at the other end and drops it straight into the document."

**\[1:55-2:00\] LOWER THIRD - transition** VISUAL: Text card: "That one design decision is XXE." DIRECTION: Hard cut to black, title card holds half a second. DIALOGUE: "That one design decision is the entire vulnerability. Let's see why it was ever allowed."

## Part 2 - Why it exists, and the ways it's exploited (2:00-4:15)

**\[2:00-2:35\] FULL - Where the hole came from** VISUAL: Timeline bar: 1998 "XML 1.0 spec published" -> 2002 "Gregory Steuck publishes XXE advisory on Bugtraq" -> present day "still in OWASP Top 10". DIRECTION: Timeline draws left to right, camera pans with it, 2002 marker gets a hard zoom-in. DIALOGUE: "External entities weren't a mistake, they were a feature - a way to assemble documents out of shared pieces, written into the XML spec in 1998. Nobody thought hard about what happens when the document comes from someone you don't trust. In 2002, researcher Gregory Steuck published the first public write-up naming the attack XXE and showing that popular SOAP and XML-RPC parsers would fetch files or open connections on request."

**\[2:35-3:10\] L/R SPLIT - Classic in-band XXE** VISUAL LEFT: Full payload typing out in a code block:

```
<?xml version="1.0"?>
<!DOCTYPE foo [
<!ENTITY xxe SYSTEM "file:///etc/passwd">
]>
<data><id>&xxe;</id></data>
```

VISUAL RIGHT: Server response rendering with the file contents swapped into the `<id>` field, highlighted. DIRECTION: Payload types top to bottom; on the final line, a line draws from `&xxe;` across to the matching spot in the response. DIALOGUE: "This is the direct version. Define the entity, reference it inside a normal-looking field, and if the app echoes that field back, the file comes with it. This is called in-band, or classic, XXE - you see the data in the response."

**\[3:10-3:40\] QUIZ CARD** VISUAL: "Quick check: which part of this payload tells the parser to go fetch an outside file?" Four options: A) `<?xml version="1.0"?>` B) `<!DOCTYPE foo [` C) `SYSTEM "file:///etc/passwd"` D) `<data><id>` DIRECTION: Card holds 5 sec, then options B and D grey out, C locks with a check mark, brief flash. DIALOGUE: "Pause if you want to think it over... It's C - the SYSTEM keyword is what tells the parser this entity's value lives outside the document."

**\[3:40-4:15\] L/R SPLIT - Blind XXE: when nothing comes back** VISUAL LEFT: Same request pipeline diagram from Part 1, but now the response box is greyed out/empty. VISUAL RIGHT: A second small server icon ("attacker-controlled") receiving an outbound DNS/HTTP ping with the file's content smuggled in the request. DIRECTION: Arrow draws out from the app server to the attacker server on the right, pulses once when it "arrives". DIALOGUE: "Most real targets don't echo the file back - that's blind XXE. The fix is to make the entity call home instead: point it at a server you control over DNS or HTTP, or craft a malicious external DTD that deliberately breaks parsing so the error message leaks the file. Either way, you're exfiltrating out-of-band instead of reading it straight off the page."

## Part 3 - What to check in a real XXE challenge (4:15-6:15)

**\[4:15-4:30\] FULL - Section header** VISUAL: Checklist graphic titled "XXE Verification Checklist" slides in with six empty boxes. DIRECTION: Boxes appear one at a time as narration hits each one; each ticks on completion. DIALOGUE: "When you hit an XXE challenge or a pentest target, don't just throw the classic payload and hope. Work through this list."

**\[4:30-4:50\] L/R SPLIT - Box 1: Does it even parse XML?** VISUAL LEFT: Checkbox 1 highlighted: "Confirm the input is parsed as XML, not just XML-shaped text." VISUAL RIGHT: Browser dev tools showing a request's Content-Type header: `application/xml`, with a SOAP envelope body. DIRECTION: Cursor highlights Content-Type header, then the body. DIALOGUE: "Check the Content-Type header and the request body. SOAP endpoints, file uploads that accept SVG or DOCX, and 'import from XML' features are the classic entry points."

**\[4:50-5:10\] L/R SPLIT - Box 2: DOCTYPE allowed?** VISUAL LEFT: Checkbox 2: "Test whether a DOCTYPE declaration is accepted at all." VISUAL RIGHT: A minimal probe payload: `<!DOCTYPE foo [<!ENTITY test "xxetest">]><foo>&test;</foo>` with response showing "xxetest" echoed back. DIRECTION: Payload sent, response highlights the echoed string. DIALOGUE: "Send a harmless internal entity first. If it resolves, the parser processes DTDs - meaning external entities are worth trying next."

**\[5:10-5:30\] L/R SPLIT - Box 3: in-band or blind?** VISUAL LEFT: Checkbox 3: "Check if entity output appears in the response." VISUAL RIGHT: Side-by-side: one response showing file content directly, another showing a generic success message with nothing leaked. DIRECTION: Split-screen compare, highlight the difference. DIALOGUE: "If nothing comes back, you're not stuck - you're just blind. Move to out-of-band or error-based techniques instead of giving up."

**\[5:30-5:50\] L/R SPLIT - Box 4: what else resolves** VISUAL LEFT: Checkbox 4: "Test XInclude and file-upload vectors, not just DOCTYPE." VISUAL RIGHT: Small diagram: SVG upload icon and XInclude snippet `<xi:include href="file:///etc/passwd" parse="text"/>` side by side. DIRECTION: Both icons pulse in turn. DIALOGUE: "Some parsers strip DOCTYPE declarations but still process XInclude, or accept XML-based files like SVG avatars. If the direct DOCTYPE route is blocked, try those paths before concluding it's safe."

**\[5:50-6:15\] QUIZ CARD** VISUAL: "Quick check: your payload resolves an internal test entity but the external file read returns nothing at all in the response. What should you try next?" A) Give up, it's patched B) Switch to out-of-band exfiltration C) Add more internal entities D) Change the HTTP method DIRECTION: 5 sec hold, then B locks with a check mark. DIALOGUE: "It's B. DTD processing is clearly working - the app is just not showing you the result. That's exactly what blind, out-of-band XXE is for."

## Part 4 - picoCTF demo, fixing it, final quiz, recap (6:15-8:30)

**\[6:15-6:35\] FULL - Challenge intro** VISUAL: Browser showing picoCTF's "SOAP" challenge page (points value and prompt visible): "The web project was rushed and no security assessment was done. Can you read the /etc/passwd file?" DIRECTION: Slow push-in on the prompt text. DIALOGUE: "Let's pull all of this together on a real challenge - picoCTF's 'SOAP'. The brief is blunt: the site is rushed, and the goal is to read /etc/passwd."

**\[6:35-7:05\] L/R SPLIT - Finding the entry point** VISUAL LEFT: Site with a list of items and a "Details" button being clicked. VISUAL RIGHT: Dev tools network tab showing the outgoing request - an XML body being POSTed, Content-Type set to XML/SOAP. DIRECTION: Click on Details triggers a highlight transition straight to the matching network request. DIALOGUE: "Clicking 'Details' fires an XML request behind the scenes - that's checklist item one satisfied: XML is genuinely being parsed here."

**\[7:05-7:40\] L/R SPLIT - The payload** VISUAL LEFT: The crafted request body typing out:

```
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE foo [
<!ENTITY xxe SYSTEM "file:///etc/passwd">
]>
<data><ID>&xxe;</ID></data>
```

VISUAL RIGHT: Request sent, response panel filling in with password-file-style lines, last line highlighted. DIRECTION: Payload types in left pane; on send, response streams in on the right, camera holds on the final highlighted line. DIALOGUE: "Same structure as before: declare the entity pointing at the file, reference it inside a field the app already echoes back. The response comes straight back in-band - no need for blind techniques on this one - and the flag sits in the last line, under a user named for the challenge itself."

**\[7:40-8:00\] L/R SPLIT - The fix** VISUAL LEFT: Checklist: "Disable DTD processing" / "Use a non-validating, entity-free parser config" / "Never hand-parse untrusted XML with defaults". VISUAL RIGHT: Code diff - before: default XML parser config; after: a single flag/option disabling external entity and DOCTYPE processing. DIRECTION: Diff lines highlight red (removed) and green (added) as narration names them. DIALOGUE: "The fix is almost always the same one line: turn off DTD and external entity resolution in the parser configuration. Nearly every XML library has this switch - most just don't turn it on by default, which is exactly how this bug keeps showing up twenty-plus years after it was first reported."

**\[8:00-8:15\] QUIZ CARD** VISUAL: "Quick check: what's the single most effective fix for XXE?" A) Validate the response before sending it B) Disable DTD/external entity processing in the parser C) Block the word 'SYSTEM' in user input D) Use HTTPS instead of HTTP DIRECTION: 5 sec hold, B locks with check mark, C flashes red with "easily bypassed" label. DIALOGUE: "B. Filtering keywords like C gets bypassed constantly - the real fix happens at the parser configuration, not in a blocklist."

**\[8:15-8:30\] FULL - Recap + sign-off** VISUAL: The Request Pipeline diagram from Part 1, now with a red X stamped over the DTD/Entity resolver stage. DIRECTION: Slow zoom out from the X to the full pipeline, hold on final frame. DIALOGUE: "XXE in one line: XML let documents point outside themselves, nobody disabled that by default, and twenty years later it's still one of the fastest ways into a server that trusts its input. Test for it, disable it, and move on."

## Sources

- [PortSwigger - XML external entity (XXE) injection](https://portswigger.net/web-security/xxe) - attack types, payload patterns
- [PortSwigger - Finding and exploiting blind XXE](https://portswigger.net/web-security/xxe/blind) - out-of-band and error-based techniques
- [Gregory Steuck, XXE security advisory #1, 2002 (Bugtraq/seclists archive)](https://seclists.org/webappsec/2002/q4/52) - origin of the XXE name and first public advisory
- [picoCTF 2023 "SOAP" challenge writeup (siunam321)](https://siunam321.github.io/ctf/picoCTF-2023/Web-Exploitation/SOAP) - demo payload and flow
- [picoCTF 2023 "SOAP" writeup showing full /etc/passwd response](https://github-users.yhajoa.workers.dev/speechgenius/picoCTF-writeups/blob/main/picoCTF_2023/Web_Exploitation/SOAP.md)

**Pre-recording checks**

- Confirm current picoCTF challenge availability/wording before filming (challenge sets rotate) - verify at play.picoctf.org.
- Record voiceover against the timestamps above in order; if any VO segment runs long, trim narration rather than the visual holds, so sync stays intact.
- Re-time the two quiz cards after a VO pass - 5 sec hold assumes average reading speed and may need +/-1-2 sec once real audio is laid in.
