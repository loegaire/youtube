**Title:** IDOR Explained: The Simplest Bug That Breaks the Web

**Target Length:** ~3 minutes 30 seconds

**Visual Style:** Clean 2D motion graphics (dark-mode UI aesthetic, kinetic typography, glowing data packets, and split-screen browser/server diagrams).

---

### Scene 1: The Hook (0:00 – 0:25)

**[VISUAL]**

Minimalist 2D animation of a fancy hotel coat check. A character (Alice) hands over Ticket `#1042` and receives her red jacket.

Cut to a second character (Bob) holding Ticket `#1042`—he casually crosses out the `2` with a marker and writes `3`. He slides `#1043` across the counter. The attendant doesn't look up, grabs a designer briefcase from hook `#1043`, and hands it right to him.

**[AUDIO / VO]**

Imagine walking up to a coat check, scratching out the number on your ticket, writing in someone else's, and the attendant just hands you their bag without asking a single question.

**[VISUAL]**

*Snap transition.* The paper ticket morphs into a browser address bar:

`[https://bankapp.com/invoices/1042](https://bankapp.com/invoices/1042)`

A cursor highlights `1042`, deletes it, types `1043`, and hits **Enter**. The screen flashes green and loads someone else's private invoice.

**[AUDIO / VO]**

In the real world, that’s absurd. On the web, it’s one of the most common—and devastating—security flaws in existence. It’s called **IDOR**: Insecure Direct Object Reference.

---

### Scene 2: The Three Ingredients (0:25 – 1:05)

**[VISUAL]**

Kinetic typography splits the screen into three glowing building blocks that stack together as the narrator speaks:

1. **An Object** (icon of a PDF invoice, user profile, or database row)
2. **A Reference** (a glowing tag reading `id=1042`)
3. **Missing Authorization** (a broken padlock icon flashing red)

**[AUDIO / VO]**

IDOR sits right inside the number-one category of the OWASP Top 10: Broken Access Control. Every IDOR vulnerability is built from just three ingredients:

First, an **object**—like an invoice, a private message, or an account profile.

Second, a **direct reference** to that object—like a database ID or filename.

And third, a **missing authorization check** on the server.

**[VISUAL]**

The three blocks snap together, causing a tiny shockwave that unlocks a vault door labeled `DATABASE`.

---

### Scene 3: Authentication vs. Authorization (1:05 – 1:50)

**[VISUAL]**

A clean architectural diagram appears: **User (Alice, ID: 101)** on the left, **Web Server** in the middle, and **Database** on the right.

Alice sends a glowing blue packet: `GET /api/invoices/1042` + `Session Cookie: Alice`.

At the server, a bouncer icon checks a clipboard labeled **Authentication**. A green checkmark pops up: *"Yep, you're logged in!"*

The server fetches Invoice `#1042` from the database and sends it back.

**[AUDIO / VO]**

Here is where developers get tripped up. They confuse *authentication* with *authorization*.

When Alice logs in and requests her invoice, the server checks her session cookie. *"Are you logged in?"* Yes. Access granted.

**[VISUAL]**

Now, Alice changes the packet in mid-air to `GET /api/invoices/1043`.

The packet hits the server. The **Authentication** bouncer still gives a green checkmark (*"Still logged in!"*).

Right next to the bouncer is an empty podium labeled **Authorization: Does Alice own #1043?** with cobwebs on it. The packet breezes right past it, grabs Bob's invoice from the database, and delivers it straight to Alice.

**[AUDIO / VO]**

When Alice changes `1042` to `1043`, the server checks her cookie again. *"Are you still logged in?"* Yes!

Because the server never asks the second question—*"Does Alice actually own invoice 1043?"*—it obediently hands over Bob's data. And if an attacker scripts this from `1` to `100,000`, they can scrape the entire database in minutes.

---

### Scene 4: Where Else It Hides & The UUID Myth (1:50 – 2:35)

**[VISUAL]**

The browser address bar zooms out and splits into three panels showing different HTTP requests, with the vulnerable parameter pulsing amber in each:

1. **JSON Body:** `POST /api/update-profile` -> `{ "user_id": 1043, "email": "attacker@..." }`
2. **File Path:** `GET /documents?file=report_user2.pdf`
3. **UUID URL:** `GET /invoices/9b1deb4d-3b7d-4bad-9bdd-2b0d7b3dcb6d`

**[AUDIO / VO]**

IDOR doesn't just live in URLs. It hides in JSON request bodies, hidden form fields, and file downloads—allowing attackers not just to *read* data, but to overwrite or delete it.

**[VISUAL]**

Zoom into Panel 3 (the UUID). A shield labeled **"Hard to Guess"** bounces off a few random guesses, then a glowing link leaks out of a "Shared Link / Referrer Header" pipe and unlocks the UUID anyway.

**[AUDIO / VO]**

A common misconception is that swapping sequential numbers for random UUIDs fixes IDOR. It doesn't. UUIDs are great defense-in-depth because they stop attackers from easily guessing IDs, but if a UUID ever leaks—through a shared link, a log, or an API response—a server without an authorization check will still hand over the object.

---

### Scene 5: The Fix (2:35 – 3:15)

**[VISUAL]**

Split-screen code animation (minimalist, high-contrast syntax highlighting).

**Left side (Red tint — Vulnerable):**

```python
invoice = db.get(Invoice, invoice_id)
return invoice

```

**Right side (Green tint — Secure):**

```python
invoice = db.get(Invoice, invoice_id)
if invoice.owner_id != current_user.id:
    return 403 # Forbidden
return invoice

```

The diagram from Scene 3 returns. The cobwebs vanish from the **Authorization** podium. A glowing firewall gate slams down when Alice's packet for `#1043` arrives, bouncing it back with a bright red `403 FORBIDDEN` stamp.

**[AUDIO / VO]**

The real fix is simple, and it must happen on the server.

Never trust an ID coming from the client. Every time your application fetches, edits, or deletes an object, verify that the currently authenticated user actually has permission to touch it. Even better, scope your database queries directly to the logged-in user's ID from their session. If it doesn't match, reject it with a `403 Forbidden`.

---

### Scene 6: Outro (3:15 – 3:30)

**[VISUAL]**

Callback to Scene 1. Bob slides the altered `#1043` coat-check ticket across the counter. This time, the attendant checks Bob's ID badge against the name tag on the briefcase, shakes their head, and stamps the ticket **DENIED**.

Fade to end card: **"Authenticate the User. Authorize the Object."**

**[AUDIO / VO]**

Use random IDs to make guessing harder, sure—but never rely on obscurity. Authenticate the user, authorize the object, and keep your data locked down.

---
