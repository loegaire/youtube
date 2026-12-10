# SQL Injection: When the User Writes the Recipe

**Challenge:** picoCTF 2020 Mini Competition — `Web Gauntlet`
**Teaching rebuild:** `lab/run_lab.py` (local SQLite, filters and payloads exactly as published)
**Target runtime:** ~10:30
**Audience:** Curious beginners who have seen a login form, but never thought about how the
username string travels into a database query.

## Production contract

**Visual language:** dark flat technical-cinematic.
**Background/canvas:** near-black with green undertone `#0A0D0B`.
**Panel fills:** `#111713` (panel), `#17201A` (raised); rule lines `#26332B`.
**Main color:** soft mint green `#8CCB9A` — normal lines, user input bytes, data lane, structure.
**Secondary accent:** muted gray-green `#9EA8A0` — explanatory annotations, callouts, filters.
**Important:** amber `#D8BE73` — the recipe lane: SQL keywords, query text, literal code, function calls, technical tokens.
**Supplementary:** soft mint `#B3D8C2` — terminal output, database rows, results, text glyphs.
**Danger/bug:** coral `#F0786E` — injection moments, blocked words, corrupted state.
**Text:** primary ink `#F1F3EE`, muted `#9EA8A0`.
**Typography:** Google Code Nerd Font / JetBrains Mono Nerd Font for all code, terminals, queries, labels.
**Geometry:** hard rectangular panels, square corners, thin technical borders. No transparency. No glassmorphism. No rounded cards.
**Animation density:** a meaningful visual change every 3-5 seconds; every shot carries at least two simultaneous motion systems (camera + object/data/UI motion).
**Camera vocabulary:** macro push-in, dolly, parallax slide, orbital movement, rack-focus simulation, whip-pan transitions, top-down inspection, extreme close-up, diagonal tracking, pull-back reveal.
**Icons:** Font Awesome / Nerd Font glyphs wherever a symbol can replace prose: `\uf023` lock, `\uf1c0` database, `\uf120` terminal, `\uf188` bug, `\uf002` search, `\uf00c` check, `\uf00d` failure, `\uf3ed` shield, `\uf084` key, `\uf07b` folder. Verify exact glyph mapping in the selected Nerd Font before rendering.

## Series position

Buffer overflow → shellcode → ROP → binary defenses → ret2libc → heap → UAF → format strings
→ **SQL injection**. Third visit to the same deep idea: text is never just text. On the stack,
`A` bytes became a return address. In `printf`, keyboard bytes became a recipe. Today the
bytes never touch machine code at all — they hijack a language one level higher: SQL.

## Lab provenance and honesty contract

Every terminal beat in this video is loaded from `lab/evidence.json`, produced by
`lab/run_lab.py` against a local SQLite database rebuilt from `lab/gauntlet.db.sql`:

```text
LAB > sqli/lab/run_lab.py > evidence.json
DB  > gauntlet.db.sql > users(admin, admin_pass_placeholder)
```

- Round filters and solution payloads are exactly as published by the challenge and public writeups.
- Rounds 3-5 rely on the driver executing only the first statement after `;`. The lab mirrors
  this as documented PDO/SQLite behavior; every such beat carries the label
  `TEACHING REBUILD — FIRST-STATEMENT DRIVER BEHAVIOR` instead of pretending a real PHP stack is shown.
- No live flag is claimed. Any flag-shaped output is labeled `DEMO PLACEHOLDER — LOCAL REBUILD`.
- The fix scene uses the lab's real control run: the same round-1 payload against a
  parameterized query returning zero rows.

---

## 0:00–0:38 — Cold open: a name that is not a name

### Visual

Pure black. A single mint cursor blinks in the center. A `\uf023` lock glyph appears as a
tiny point; the camera performs an extremely slow macro push-in. The lock expands into a
full-screen hard-edged login interface: username field, password field, `ENTER` key, system
clock. No rounded UI.

The cursor enters the username field. A string of characters types itself:

```text
' or 1=1 --
```

The password field stays empty. The camera whips to a `\uf1c0` database glyph in the corner;
the database's activity light turns from idle gray to mint. A welcome banner slides in:

```text
Welcome, admin.
```

Freeze. The username string glows coral and lifts off the field, rotating edge-on.

### Narration

Hello again, hackers.

Here is a login form. I never typed a password. I never typed a real username. The database
still opened its doors and called me admin.

On the stack, we watched bytes become a return address. In the format string video, we
watched keyboard bytes become a `printf` recipe. Today the text never touches machine code
at all — and it still takes control.

The trick is older than most of the machines running it. Let's build the mental model, then
beat five locked doors with it.

---

## 0:38–1:25 — The mental machine: two lanes

### Visual

The frozen login form dissolves into the persistent mental model for the whole video: a
wide horizontal conveyor with two clearly labeled lanes.

Top lane, amber, labeled `RECIPE — CODE`:

```text
SELECT * FROM users WHERE username='___' AND password='___'
```

Bottom lane, mint, labeled `INGREDIENTS — DATA`:

```text
admin   ·   hunter2   ·   123
```

A `\uf1c0` database block sits at the right end of the recipe lane. A blind-chef face is
deliberately not drawn; instead a mechanical eye glyph `\uf002` — the database reads, it does
not see.

Camera dollies along the recipe lane while each SQL keyword tiles snaps into place:
`SELECT`, `*`, `FROM`, `users`, `WHERE`, `username=`, `' '`, `AND`, `password=`, `' '`.

Then an ingredient tile hops up into the empty quoted slot, dimming to amber as it lands:
the data has been poured into a mold the program built. The database eye scans the recipe,
a row of soft-mint result tiles drops out beneath it.

### Narration

Here is the machine we will exploit today. It is not a CPU. It is a language interpreter.

The program writes a recipe in SQL: select rows from users where the username and password
match. Into that recipe it pours ingredients: the values you typed.

The database is a blind chef. It does not know who typed the ingredient or what it was
supposed to mean. It reads the finished recipe, obeys it exactly, and hands back rows.

So far the two lanes never touch. The program owns the recipe. You only own the
ingredients. Keep that picture: today's entire bug — and its entire fix — is about whether
those lanes can cross.

---

## 1:25–2:10 — The crime scene: one concatenation

### Visual

Whip-pan into a themed code editor. The crime scene, exactly as vulnerable apps are written:

```php
$query = "SELECT * FROM users WHERE username='$user' AND password='$pass'";
```

Camera isolates the line and morphs it into an assembly-line animation. Three input hoppers
feed a gluing machine:

```text
"SELECT * FROM users WHERE username='"  +  $user  +  "' AND password='"
```

Amber tiles from the literal string. Mint tiles from the user's input field. They fuse into
a single ribbon of text — one material, one lane. The `RECIPE — CODE` and `INGREDIENTS — DATA`
labels from the mental model briefly overlay the ribbon: after the glue, both labels point
at the same ribbon. The labels flash coral.

A text chip from the challenge's filter page slides in:

```text
LAB > lab/gauntlet.db.sql > users(admin, admin_pass_placeholder)
```

### Narration

Here is the crime scene, and it is almost embarrassingly small.

The program does not send the database a recipe plus separate ingredients. It glues your
input directly into the recipe text, then hands the database one finished string.

The database has no way to know which characters came from the programmer and which came
from you. After the glue, there is no amber lane and mint lane. There is only the recipe.

The fix for this bug is one line — we'll do it at the end, and it will be almost insulting.
First we need to learn the grammar we're about to abuse.

---

## 2:10–2:55 — One character crosses the lane: the quote

### Visual

Extreme macro close-up on a single character tile: `'`. It sits in the ingredients lane,
mint. Camera pushes in until the glyph fills the frame.

The user's input stream flows along the recipe: `admin` — safe, amber. Then the `'` tile
arrives. In slow motion, it closes the string literal the program opened:

```text
username='admin'
              ▲
              the quote you donated
```

Everything you type after this moment is no longer inside a string. It is recipe text.
The mint tiles following the quote recolor to amber as they cross, one by one, each with a
small coral tick mark. A label appears: `TEXT LEAVES THE DATA LANE`.

Beneath, the grammar card:

```text
' ... '   a string literal in SQL
--        comment until end of line
```

### Narration

Every language in this series had one character that mattered more than the rest.

For SQL, it is the single quote. The program opens a string literal for you: quote, your
name, quote. If your name contains a quote of its own, you just closed that literal early.

Everything you type after it is no longer data. The database will parse it as part of the
recipe. You didn't break anything — you asked politely to write recipe text, and the
machine said yes.

Remember `printf`: one wrong argument made it an interpreter. Here, one quote makes you a
recipe co-author.

---

## 2:55–3:50 — The textbook tautology: `' or 1=1 --`

### Visual

The login form returns. Type, character by character:

```text
' or 1=1 --
```

Split-screen: above, the finished query assembles tile by tile; below, the two-lane model
with each token colored as it crosses.

```text
SELECT * FROM users WHERE username='' or 1=1 --' AND password=''
```

Camera highlights three zones in sequence:

1. `username=''` — first condition: false. The coral `FALSE` stamp.
2. `or 1=1` — one equals one, always true. A boolean `OR` arm reaches over the failed
   first condition and closes the circuit. Mint `TRUE` pulse.
3. `--' AND password=''` — the comment glyph `\uf188`-styled scissors amputates the rest.
   The password check tiles turn dark gray, inactive.

Terminal panel, loaded from evidence:

```text
LAB > run_lab.py > evidence.json > round 0 > solution
query: SELECT * FROM users WHERE username='' or 1=1 --' AND password=''
rows : [admin, admin_pass_placeholder]
login: SUCCESS
```

The result tiles drop from the database: the admin row. The app checks `rows are non-empty`
and the welcome banner slides back in.

### Narration

The classic payload is three moves, and each one is grammar, not magic.

A quote closes the username string, leaving it empty. The word `or` gives the database a
second chance: first condition false, or one equals one. One always equals one, so the
whole `WHERE` clause is true — for every row in the table.

Then two dashes start a comment. Everything the program was about to say — including the
entire password check — is amputated before the database ever reads it.

The query returns every row. The app only asks "did we get rows?" The answer is yes. Login
granted.

We didn't read the password. We didn't break the lock. We made the machine's own decision
flip, using its grammar, in its language. That is the whole game — now let's play it for
real, against a challenge that knows every one of these tricks.

---

## 3:50–4:20 — The gauntlet: five honest doors

### Visual

Pull-back reveal: the login form shrinks into the first of five tall door panels in a row,
each with a `\uf023` glyph and a filter readout. A sixth door at the end holds the flag
glyph. The camera tracks laterally across the doors.

The challenge's filter page appears as a control panel, labeled honestly:

```text
LAB > run_lab.py > ROUND_FILTERS — as published by filter.php
```

Round 1's filter card lights up:

```text
ROUND 1 — filtered: or
```

The word `or` tiles slam into a coral `BLOCKED` slot. Everything else in our tautology
payload — the `=`, the `--` — still glows mint, available.

### Narration

Our series anchor is picoCTF's Web Gauntlet. Five rounds. Log in as `admin` in each one,
and the gauntlet opens.

The delightful twist: the challenge plays fair. A filter page shows you exactly which
words and symbols are banned in each round. No guessing, no blind spraying.

Round one bans `or` — the engine of our tautology. And a substring ban, so `admin` is fine,
but anything containing `or` dies at the door.

This is not an obstacle. This is a puzzle about the SQL language: each round removes verbs
from our vocabulary, and we have to login using only what remains. Watch how each payload
is forced to become stranger.

---

## 4:20–5:05 — Round 1: no `or` — just don't check the password

### Visual

Round 1 door. Input fields type:

```text
username: admin' --
password: 123
```

The query assembles tile by tile. Camera racks focus between payload and result:

```text
SELECT * FROM users WHERE username='admin' --' AND password='123'
```

The `--` scissors amputate `' AND password='123'`. The final query the database actually
obeys shrinks to:

```text
SELECT * FROM users WHERE username='admin'
```

Evidence panel:

```text
LAB > run_lab.py > evidence.json > round 1 > solution
query: SELECT * FROM users WHERE username='admin' --' AND password='123'
rows : [admin, admin_pass_placeholder]
login: SUCCESS
```

Door 1 slides open. `\uf00c`.

### Narration

Round one bans `or`, and the fix is to simply not need it.

Close the username string after a perfectly honest `admin`. Then comment out everything
else. The password check still exists in the program — it just gets amputated before the
database reads it. `WHERE username='admin'` matches the admin row on its own.

Note what the filter never could block: the quote and the dashes are grammar, not
keywords. Banning `or` is like banning the word "or" in English — people can still stop
talking mid-sentence.

---

## 5:05–5:55 — Round 2: no `or`, `and`, `=`, `like`, `--` — union

### Visual

Round 2 door. Filter card:

```text
ROUND 2 — filtered: or  and  =  like  --
```

Each ban tiles into coral slots, with a brief flash of our round-1 payload shattering:
the `--` is now contraband.

New payload types itself:

```text
username: admin' union select * from users where '1
password: 123
```

Query assembly, camera tracking the quote-trick:

```text
SELECT * FROM users WHERE username='admin' union select * from users where '1' AND password='123'
```

Two query arms now branch from one trunk. The first arm, mint: `username='admin'` —
already true. The second arm is the union's second select; the final `'` from the program
plus our `'1` form a harmless string literal `'1'`, and the program's trailing
`AND password='123'` becomes that second select's condition. The trunk's output is the
first arm's rows.

Evidence panel:

```text
LAB > run_lab.py > evidence.json > round 2 > solution
query: SELECT * FROM users WHERE username='admin' union select * from users where '1' AND password='123'
rows : [admin, admin_pass_placeholder]
login: SUCCESS
```

Door 2 opens. `\uf00c`.

### Narration

Round two bans the comment — so we can't amputate the password check anymore. It also
bans `and`, `equals`, and `or`. Four weapons gone.

New weapon: `union`. It staples a second query onto the first, and its results get merged
into what the app sees. We only need that second query to be grammatically valid — the
admin row already comes from the first arm, which is just `username='admin'`.

The elegant part is the trailing quote. The program appends `' AND password='123'` to
whatever we type. Our payload ends with a lone quote, so the program's own opening quote
closes our string `'1'`. We used the program's glue against itself: its fixed text became
part of our recipe's grammar.

The banned words never appear. The grammar does all the work.

---

## 5:55–6:50 — Round 3: the semicolon and the honest engine

### Visual

Round 3 door. Filter card adds `>` and `<`:

```text
ROUND 3 — filtered: or  and  =  like  >  <  --
```

Payload:

```text
username: admin';
password: 123
```

The assembled string:

```text
SELECT * FROM users WHERE username='admin';' AND password='123'
```

Camera slams in on the `;`. The ribbon splits into two fragments:

```text
SELECT * FROM users WHERE username='admin'     |     ' AND password='123'
                     ▲ statement 1                        ▲ trailing text
```

The database engine block runs statement 1 and emits the admin row tiles. The trailing
fragment is never executed — the driver has already returned. An honest overlay label:

```text
TEACHING REBUILD — FIRST-STATEMENT DRIVER BEHAVIOR
driver ran only the first statement; trailing text ignored after ';'
(documented PDO/SQLite behavior)
```

A real sqlite3 CLI panel supports it, loaded from the actual local run — the CLI prints
the admin row, then reports the trailing-syntax error. Both shown, not hidden.

Evidence panel:

```text
LAB > run_lab.py > evidence.json > round 3 > solution
query: SELECT * FROM users WHERE username='admin';' AND password='123'
rows : [admin, admin_pass_placeholder]
login: SUCCESS — first statement only
```

Door 3 opens. `\uf00c`.

### Narration

Round three bans the comparison operators too, and we answer with the bluntest payload of
the series: one quote and a semicolon.

The semicolon ends a statement. Everything after it — the program's own password check —
is now trailing text the driver never executes. In the challenge's PHP and SQLite stack, the
first statement's rows are already in the app's hands before the trailing garbage is
rejected. Our local rebuild mirrors exactly that, and the real sqlite3 command line shows
the same behavior: it prints the admin row, then complains about what it never ran.

Two honest notes for the record: this is a driver behavior, not a SQL standard promise —
do not build real software this way. And the point of the payload is not elegance. It is
this: when the filter banned our words, we stopped arguing with the grammar and started
ending the conversation early.

---

## 6:50–7:45 — Rounds 4 and 5: `admin` is now contraband — concatenate

### Visual

Round 4 door. Filter card gains a surprising word:

```text
ROUND 4 — filtered: or  and  =  like  >  <  --  admin
```

The word `admin` itself slams into a coral slot. Our previous payloads flash and shatter.

New payload types itself:

```text
username: ad'||'min';
password: 123
```

Camera macro-tracks the pipe pair. The ribbon assembles:

```text
SELECT * FROM users WHERE username='ad'||'min';' AND password='123'
```

Statement 1 splits out: `username='ad'||'min'`. The `||` operator visually welds two
string tiles — `ad` + `min` — into `admin` inside the engine, after the filter is long
gone. The engine's comparison tile lights mint `TRUE`.

```text
LAB > run_lab.py > evidence.json > round 4 > solution
query: SELECT * FROM users WHERE username='ad'||'min';' AND password='123'
rows : [admin, admin_pass_placeholder]
login: SUCCESS — first statement only
```

Round 5 door. Filter card adds the last word:

```text
ROUND 5 — filtered: or  and  =  like  >  <  --  union  admin
```

The same `ad'||'min';` payload walks through untouched. No new animation needed — the
payload from round 4 simply passes. Both doors open together. `\uf00c` `\uf00c`.

### Narration

Round four bans the word `admin` itself. Now even the honest username is contraband.

SQL has a concatenate operator: two pipes glue strings together. We ship the name in two
halves — `ad`, pipes, `min` — and the filter never sees the word it was paid to guard.
The database reassembles `admin` on its side of the wall, where the filter has no
jurisdiction.

Round five also bans `union`. We don't need it. The same payload walks through untouched.

Stop and look at what the challenge just proved for us. Five rounds of banning words, and
the winning payload contained none of the banned ones. The language is too big, the
grammar too deep, the data lane too close to the code lane. This is why blocklists lose.

---

## 7:45–8:20 — Why blocklists lose

### Visual

A vertical wall of coral `BLOCKED` tiles accumulates everything banned across rounds. As
the camera pulls back, mint tiles spill around the wall from all directions — comments
splitting keywords (`uni/**/on`-style tricks ghost in and fade), case variants, hex
encodings, concatenations — an ever-growing surround. The wall stays the same size; the
language grows around it.

Label over the wall: `WHAT THE FILTER SEES`. Label over the surround:
`WHAT THE DATABASE SPEAKS`.

The surround contracts into a single clean two-lane diagram: recipe lane amber,
ingredients lane mint — separated by a solid wall. A `\uf3ed` shield glyph embeds in the wall.

### Narration

Every blocklist is a bet that the attacker's vocabulary is smaller than the language. It
never is. There is always another way to spell the word, split the word, comment inside
the word, or skip the word entirely — we just used a string-gluing operator as a smuggler.

The filter guards what crosses the door. The vulnerability is upstream, where the program
glues your bytes into its recipe. Banning scary words fights the symptom. The disease is
the lane crossing — and there is a real cure.

---

## 8:20–9:00 — The fix: separate the lanes again

### Visual

Back to the code editor. The crime-scene line dims to gray. The fixed line slides in
beneath it, amber keywords, mint placeholders:

```php
$query = "SELECT * FROM users WHERE username=? AND password=?";
$db->execute($query, [$user, $pass]);
```

The two-lane model returns, now with the wall restored: the recipe travels on top with
two empty `?` slots; the ingredients ride below in their own lane; at the database, the
engine pours each ingredient into its slot as data. The mint tiles attempt to recolor
amber as they cross — and cannot. The `?` slots accept them as pure values.

The control run, loaded from evidence:

```text
LAB > run_lab.py > evidence.json > control (parameterized fix)
query : SELECT * FROM users WHERE username=? AND password=?
payload: admin' --   /   123
rows  : []
login : FAILURE
```

The round-1 payload tile hits the slot wall and shatters into inert mint dust. The lock
stays locked. `\uf023` steady, no shake.

### Narration

And the fix — almost insulting, as usual.

Parameterized queries. The recipe keeps its two empty slots. Your input travels in a
separate lane and is poured into those slots as pure data by the database itself. The
quote you donate closes nothing. The dashes comment out nothing. There is no grammar for
your bytes to hijack, because your bytes are never parsed as grammar.

We replayed the exact round-one payload against the parameterized version, for real, in
the lab. Zero rows. Login refused. Same payload, same database, same grammar — one lane
wall.

One caveat, honestly: parameterization protects the query's structure. Each app still owns
its other rules — authorization, validation, stored procedures. But for this entire bug
class, the lanes-stay-separated pattern is the cure.

---

## 9:00–9:40 — Moral: the database followed the recipe

### Visual

The five gauntlet doors shrink and line up as museum pedestals. Above them, the payloads
arrange into a ladder, each rung labeled with the grammar move it used:

```text
' or 1=1 --        tautology
admin' --          comment
' union ...        merge
admin';            end early
ad'||'min';        concatenate
```

The ladder collapses into the series' recurring triangle, three nodes lighting in
sequence: `TEXT` → `RECIPE` → `CONTROL`. A final overlay:

```text
The database was never hacked.
It followed the recipe it was given.
The bug was letting the user write the recipe.
```

### Narration

The database did not get hacked. It followed the recipe it was given, exactly and
obediently, every single round.

The bug was letting the user write the recipe. Same sentence as the format string video,
and it will still be true for the next machine we attack.

Data became output. Unsafe glue let data become recipe, recipe become grammar, and grammar
become a decision the program never made: let this person in as admin.

Stack, heap, `printf`, and now a query language — every one of them the same blind chef.
And every fix the same shape: keep the code lane and the data lane separated, all the
way down.

---

## 9:40–10:20 — Boring checklist for the next SQLi door

### Visual

A terminal-style checklist panel assembles line by line, each with a `\uf00c` glyph, no
flourish — the boring-steps motif from the format string video.

```text
1  find the call site     look for glue: quotes around interpolated input
2  probe with one quote   '  → error, weird result, or literal print
3  observe the failure    error messages and diffs are a map, not noise
4  read the filter        if there is one, it usually tells you honestly
5  pick the bypass verb   comment / union / semicolon / concat — whatever survived
6  verify with the app    the app's own success signal is your oracle
7  close the lane         ship the parameterized query, then test payload 1 again
```

### Narration

Before we leave, replay it as a checklist you can run on the next door.

Find the call site: any place a string gets glued into a query. Probe with a single quote
and watch what breaks — errors and strange results are maps, not noise. If there is a
filter, read it; half the time it tells you exactly what it fears. Choose the bypass your
surviving grammar allows: comment, union, semicolon, or concatenation. Let the app's own
success signal be your oracle. And when you fix it, fix the lane, not the word — then
replay your first payload as the test.

Recipes, lanes, quotes, grammar, decisions. That is SQL injection, all the way down.

---

## 10:20–10:30 — Outro

### Visual

The two-lane model folds shut like a terminal window. The mint cursor returns to the
center of black, blinks twice, and the `\uf1c0` glyph beside it dims to idle.

Top-right, small mint text:

```text
SQL INJECTION — WHEN THE USER WRITES THE RECIPE
```

### Narration

See you in the next one, hackers.
