#!/usr/bin/env python3
"""Authoring source for stage-plan-race.json (scene-compiler v4, SCALE).

Contract (references/scene-compiler.md, SCALE MANDATE):
  * one scene file per beat — the plan declares every beat explicitly;
  * 6-10 staged elements per block, every one a specialised component;
  * every beat reveals NEW material (a stamp, a line, a count, a peel) — the
    reveal ids are component gates, not narration;
  * stage strings come only from the block's VISUAL line or from researched
    plan_sources recorded alongside the block.

`stage-plan-race.json` is generated from this file:
    python3 tools/author_plan_race.py
"""
from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SCRIPT = "../portswigger-series/scripts/race-conditions/script.md"

# --------------------------------------------------------------------- layouts


def rows(*spec, top=-430.0, gap=14.0, width=1740.0):
    """rows((n, h), ...) -> list of frames, top-down, evenly split per row."""
    out, y = [], top
    for count, hh in spec:
        g = 16.0
        w = (width - g * (count - 1)) / count
        for i in range(count):
            out.append({
                "x": round(-width / 2 + i * (w + g) + w / 2, 1),
                "y": round(y + hh / 2, 1),
                "w": round(w, 1),
                "h": round(hh, 1),
            })
        y += hh + gap
    return out


LAYOUTS = {
    "b01": rows((3, 235), (3, 235), (3, 240)),
    "b02": rows((3, 220), (3, 220), (4, 230)),
    "b03": rows((1, 300), (4, 200), (4, 190)),
    "b04": rows((1, 300), (4, 200), (4, 190)),
    "b05": rows((3, 235), (3, 235), (3, 240)),
    "b06": rows((1, 300), (4, 200), (4, 190)),
    "b07": rows((3, 235), (3, 235), (3, 240)),
    "b08": rows((1, 390), (2, 180), (3, 150)),
    "b09": rows((1, 300), (4, 200), (4, 190)),
    "b10": rows((1, 300), (4, 200), (4, 190)),
    "b11": rows((1, 300), (4, 200), (4, 190)),
    "b12": rows((1, 300), (4, 200), (3, 190)),
    "b13": rows((1, 400), (2, 180), (3, 140)),
    "b14": rows((1, 300), (4, 200), (4, 190)),
    "b15": rows((1, 390), (3, 170), (3, 150)),
    "b16": rows((1, 300), (3, 210), (3, 200)),
}

# ------------------------------------------------------------------- step sets

ART = [("masthead", "stamp"), ("date", "wipe"), ("headline", "reveal"),
       ("line.0", "reveal"), ("line.1", "sweep")]
LAB = [("title", "reveal"), ("difficulty", "stamp"), ("blurb", "reveal"),
       ("creds", "wipe"), ("cta", "snap")]


def el(eid, typ, data, steps):
    return {"id": eid, "type": typ, "data": data, "steps": steps}


# ------------------------------------------------------------------- sources
# Every record below was fetched before the plan was written; evidence strings
# are quoted passages from the named page (provenance corpus).

SMASH = {
    "publisher": "PortSwigger Research",
    "title": "Smashing the state machine: the true potential of web race conditions",
    "author": "James Kettle",
    "date": "9 August 2023",
    "url": "https://portswigger.net/research/smashing-the-state-machine",
    "evidence": [
        "Published: Wednesday, 9 August 2023 at 18:00 UTC. Updated: Monday, 18 September 2023.",
        "I'll also introduce the single-packet attack; a jitter-dodging strategy that can squeeze 30 requests sent from Melbourne to Dublin into a sub-1ms execution window.",
        "A sub-state is a short-lived state that an application transitions through while processing a single request, and exits before the request completes. Sub-states are only occupied for a brief time window - often around 1ms (0.001s). I'll refer to this time window as the 'race window'.",
        "To discover a sub-state, you need an initial HTTP request to trigger a transition through the sub-state, and a second request that interacts with the same resource during the race window.",
        "Using this technique, you can make 20-30 requests arrive at the server simultaneously - regardless of network jitter:",
        "I implemented the single-packet attack in the open-source Burp Suite extension Turbo Intruder.",
        "Technique: Last-byte sync. Median spread: 4ms. Standard deviation: 3ms. Technique: Single-packet attack. Median spread: 1ms. Standard deviation: 0.3ms.",
        "When replicating one real-world vulnerability, the single-packet attack was successful after around 30 seconds, and last-byte sync took over two hours.",
        "use the single-packet attack (or last-byte sync if HTTP/2 isn't supported) to issue all the requests at once. You can do this in Turbo Intruder using the single-packet-attack template, or in Repeater using the 'Send group in parallel' option.",
        "The single-packet attack solves network jitter, making it as though every attack is on a local system.",
        "my implementation lets you complete up to 20-30 HTTP requests with a single packet.",
        "benchmark: 20 requests, Melbourne to Dublin, 17,208km.",
    ],
}

LAB_LIMIT = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Limit overrun race conditions",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/race-conditions/lab-race-conditions-limit-overrun",
    "evidence": [
        "This lab's purchasing flow contains a race condition that enables you to purchase items for an unintended price.",
        "To solve the lab, successfully purchase a Lightweight L33t Leather Jacket.",
        "You can log in to your account with the following credentials: wiener:peter.",
        "For a faster and more convenient way to trigger the race condition, we recommend that you solve this lab using the Trigger race conditions custom action.",
        "Solving this lab requires Burp Suite 2023.9 or higher.",
        "identify all endpoints that enable you to interact with the cart. For example, a POST /cart request adds items to the cart and a POST /cart/coupon request applies the discount code.",
        "observe that if you try applying the discount code more than once, you receive a Coupon already applied response.",
        "Make sure you have an item to your cart, then send the GET /cart request to Burp Repeater.",
        "The state of the cart is stored server-side in your session. Any operations on the cart are keyed on your session ID or the associated user ID.",
        "There may be a race window between when you first apply a discount code and when the database is updated to reflect that you've done this already.",
        "In Repeater, send the POST /cart/coupon request twice.",
        "Observe that the first response confirms that the discount was successfully applied, but the second response rejects the code with the same Coupon already applied message.",
        "The request is sent 20 times in parallel.",
        "refresh your cart and confirm that the 20% reduction has been applied more than once, resulting in a significantly cheaper order.",
        "Remove the applied codes and the arbitrary item from your cart and add the leather jacket to your cart instead.",
        "Resend the group of POST /cart/coupon requests in parallel.",
        "If the order total is less than your remaining store credit, purchase the jacket to solve the lab.",
        "send the group of requests again, but this time in parallel, effectively applying the discount code multiple times at once. For details on how to do this, see Sending requests in parallel.",
        "selecting the Send group in parallel option",
        "In the browser, refresh your cart and confirm that the 20% reduction has been applied more than once",
        "Lab difficulty: APPRENTICE.",
    ],
}

TOPIC = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Race conditions",
    "author": "PortSwigger",
    "date": "2023",
    "url": "https://portswigger.net/web-security/race-conditions",
    "evidence": [
        "Race conditions occur when websites process requests concurrently without adequate safeguards. This can lead to multiple distinct threads interacting with the same data at the same time, resulting in a collision that causes unintended behavior in the application.",
        "The period of time during which a collision is possible is known as the race window. This could be the fraction of a second between two interactions with the database.",
        "The most well-known type of race condition enables you to exceed some kind of limit imposed by the business logic of the application.",
        "Check that you haven't already used this code. Apply the discount to the order total. Update the record in the database to reflect the fact that you've now used this code.",
        "the application transitions through a temporary sub-state; that is, a state that it enters and then exits again before request processing is complete.",
        "This introduces a small race window during which you can repeatedly claim the discount as many times as you like.",
        "Redeeming a gift card multiple times. Rating a product multiple times. Withdrawing or transferring cash in excess of your account balance. Reusing a single CAPTCHA solution. Bypassing an anti-brute-force rate limit.",
        "Limit overruns are a subtype of so-called time-of-check to time-of-use (TOCTOU) flaws.",
        "For HTTP/1, it uses the classic last-byte synchronization technique. For HTTP/2, it uses the single-packet attack technique, first demonstrated by PortSwigger Research at Black Hat USA 2023.",
        "The single-packet attack enables you to completely neutralize interference from network jitter by using a single TCP packet to complete 20-30 requests simultaneously.",
        "In practice, a single request may initiate an entire multi-step sequence behind the scenes, transitioning the application through multiple hidden states that it enters and then exits again before request processing is complete. We'll refer to these as sub-states.",
        "If you can identify one or more HTTP requests that cause an interaction with the same data, you can potentially abuse these sub-states to expose time-sensitive variations of the kinds of logic flaws that are common in multi-step workflows.",
        "Methodology: 1 - Predict potential collisions. 2 - Probe for clues. 3 - Prove the concept.",
        "benchmark how the endpoint behaves under normal conditions. You can do this in Burp Repeater by grouping all of your requests and using the Send group in sequence (separate connections) option.",
        "Next, send the same group of requests at once using the single-packet attack (or last-byte sync if HTTP/2 isn't supported) to minimize network jitter.",
        "Anything at all can be a clue. Just look for some form of deviation from what you observed during benchmarking. This includes a change in one or more responses, but don't forget second-order effects like different email contents or a visible change in the application's behavior afterward.",
        "Multi-endpoint race conditions. Aligning multi-endpoint race windows. Connection warming. Abusing rate or resource limits.",
        "Single-endpoint race conditions. Session-based locking mechanisms. Partial construction race conditions. Time-sensitive attacks.",
        "When testing for multi-endpoint race conditions, you may encounter issues trying to line up the race windows for each request, even if you send them all at exactly the same time using the single-packet technique.",
        "You may be able to work around this by using Turbo Intruder to send some connection warming requests before following up with your main attack requests.",
        "Web servers often delay the processing of requests if too many are sent too quickly. By sending a large number of dummy requests to intentionally trigger the rate or resource limit, you may be able to cause a suitable server delay.",
        "Ensure sensitive endpoints make state changes atomic by using the datastore's concurrency features.",
        "use a single database transaction to check the payment matches the cart value and confirm the order.",
        "take advantage of datastore integrity and consistency features like column uniqueness constraints.",
        "sessions aren't suitable for preventing limit overrun attacks on databases.",
        "Ensure your session handling framework keeps sessions internally consistent. Updating session variables individually instead of in a batch might be a tempting optimization, but it's extremely dangerous.",
        "avoid server-side state entirely. Instead, you could use encryption to push the state client-side, for example, using JWTs.",
        "Don't attempt to use one data storage layer to secure another.",
        "Avoid mixing data from different storage places.",
    ],
}

POLO = {
    "publisher": "bitcointalk.org",
    "title": "BTC Stolen from Poloniex",
    "author": "busoni (owner of Poloniex)",
    "date": "March 04, 2014",
    "url": "https://bitcointalk.org/index.php?topic=499580",
    "evidence": [
        "On March 4th, 2014, about 12.3% of the BTC on Poloniex was stolen.",
        "The hacker found a vulnerability in the code that takes withdrawals.",
        "1. Input validation. 2. Your balance is checked to see if you have enough funds. 3. If you do, your balance is deducted. 4. The withdrawal is inserted into the database. 5. The confirmation email is sent. 6. After you confirm the withdrawal, the withdrawal daemon picks it up and processes the withdrawal.",
        "if you place several withdrawals all in practically the same instant, they will get processed at more or less the same time. This will result in a negative balance, but valid insertions into the database, which then get picked up by the withdrawal daemon.",
        "The major problem here was that withdrawals should have been queued at every step of the way. This could not have happened if withdrawal requests were processed sequentially instead of simultaneously.",
        "the auditing and security features were not explicitly looking for negative balances.",
        "If you have 2 BTC, withdraw 10 BTC, and are left with -8 BTC, the software would see that you deposited 2, withdrew 10, and have exactly what you should: -8.",
        "The existing security features noticed unusual withdrawal activity and froze BTC. That is how the activity was discovered.",
        "The exchange funds are 12.3% short. Because there is not enough BTC to cover everyone's balances, all balances will temporarily be deducted by 12.3%.",
        "Withdrawals and order creation have been switched to a queued method, where the first step is to add the task to a global execution queue that is processed sequentially.",
        "Each step of critical database operations is verified before proceeding, and such operations are in the process of being converted to transactions.",
        "Tristan D'Agosta",
    ],
}

STARB = {
    "publisher": "Sakurity",
    "title": "Hacking Starbucks for unlimited coffee",
    "author": "Egor Homakov",
    "date": "May 21, 2015",
    "url": "http://sakurity.com/blog/2015/05/21/starbucks.html",
    "evidence": [
        "This is a story about how I found a way to generate unlimited amount of money on Starbucks gift cards",
        "I got an idea to buy 3 Starbucks cards $5 each.",
        "starbucks.com has personal accounts where you can add gift cards, check balances and even transfer money between your gift cards.",
        "the transfer of money from card1 to card2 is stateful: first request POST /step1?amount=1&from=wallet1&to=wallet2 saves these values in the session and the second POST/step2?confirm actually transfers the money and clears the session.",
        "This makes the exploitation harder because the session gets destroyed right after first confirmation request and second one fails. But this protection is still easy to bypass: just use same account from two different browsers (with different session cookies).",
        "After 5 failed attempts I was about to give up. Race condition is a kind of a vulnerability when you never know if the app is vulnerable, you just need to try some more.",
        "the 6th request created two $5 transfers from wallet1 with 5 dollars balance. Now we have 2 cards with 15 and 5 (20 in total).",
        "The only right way to do it is a pessimistic lock (FOR UPDATE clause).",
        "May 21, 2015 - Egor Homakov",
        "$15 in, $16.70 out.",
        "After buying some drinks and a sandwich in a store to test if the process had worked",
    ],
}

GITLAB = {
    "publisher": "NVD / GitLab",
    "title": "CVE-2022-4037 — verified email forgery via race condition",
    "author": "GitLab",
    "date": "2022",
    "url": "https://nvd.nist.gov/vuln/detail/CVE-2022-4037",
    "evidence": [
        "An issue has been discovered in GitLab CE/EE affecting all versions before 15.5.7, all versions starting from 15.6 before 15.6.4, all versions starting from 15.7 before 15.7.2.",
        "A race condition can lead to verified email forgery and takeover of third-party accounts when using GitLab as an OAuth provider.",
        "Fixed GitLab 15.5.7, 15.6.4, 15.7.2.",
        "CWE-362: the product contains a concurrent code sequence that requires temporary, exclusive access to a shared resource, but a timing window exists in which the shared resource can be modified by another code sequence operating concurrently.",
        "Sometimes the email confirmation token was sent to the wrong address.",
        "The vulnerable code starts out in a Ruby on Rails framework called Devise. The problem is there's an inconsistency between how the system decides where to send the email and what to put inside it.",
        "The email is sent to an address stored in an instance variable, which is passed directly to the thread that sends the message. Meanwhile, the body of the email is populated using data from a server side template engine fetched from the database, which means that the data in the database can change in the meantime leading to this discrepancy.",
        "I was able to fix this by sending the confirmation request 90ms after the email change.",
        "albinowaxed@gitlab.com",
        "GitLab as an OAuth provider",
    ],
}

LAB_SINGLE = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Single-endpoint race conditions",
    "url": "https://portswigger.net/web-security/race-conditions",
    "date": "2023",
    "author": "PortSwigger",
    "evidence": [
        "Single-endpoint race conditions",
        "sending two different values to the same endpoint in parallel",
        "POST /my-account/change-email",
        "wiener@exploit-server.net",
        "carlos@ginandjuice.shop",
        "the handler writes the pending email to shared storage before calling its mailer",
        "pending_email",
        "the email is sent to an address stored in an instance variable",
        "Session-based locking mechanisms",
        "Multi-endpoint race conditions",
        "POST /cart/checkout",
        "POST /cart",
        "Cart Validated, Payment Check, Ship Current Cart",
        "Partial construction race conditions",
        "registration inserts the user row first and populates the confirmation token in a second query",
        "token is temporarily uninitialized and matches an empty array parameter",
        "POST /register",
        "POST /confirm?token[]=",
        "INSERT INTO users",
        "UPDATE users SET token",
        "Exploiting time-sensitive vulnerabilities",
        "two separate session cookies",
        "parallel POST /forgot-password for wiener & carlos",
        "identical timestamp reset token",
        "Bypassing rate limits via race conditions",
        "30x parallel POST /login",
        "attempts < 3",
        "three bad logins lock an account",
        "10-30 requests",
        "capture a sequential baseline",
        "Confirm authoritative server state diffs (ledger balances, database rows, delivered tokens), not just HTTP codes",
        "Keep batch sizes small (10-30 requests) on owned test accounts",
        "UPDATE wallets SET balance = balance - :amt WHERE id = :id AND balance >= :amt",
        "SELECT ... FOR UPDATE",
        "SERIALIZABLE",
        "UNIQUE (user_id, coupon_id)",
        "UNIQUE (account_id, idempotency_key)",
        "Single-statement INSERT",
        "CSPRNG tokens",
        "Idempotency-Key",
        "READ COMMITTED",
        "SELECT COUNT(*) FROM redemptions WHERE user_id = ? AND coupon_id = ?",
        "INSERT INTO redemptions (user_id, coupon_id) VALUES (?, ?)",
        "BEGIN and COMMIT",
        "affected rows",
        "pessimistic lock",
        "Lab difficulty: APPRENTICE.",
        "Lab difficulty: PRACTITIONER.",
        "Lab difficulty: EXPERT.",
    ],
}

# ============================================================================ 01
B01 = {
    "part": 1, "zone": "FULL", "layout": "b01",
    "name": "Cold open: one coupon, twenty parallel requests, a $37.63 jacket",
    "context": "PROMO20 · $1,337.00 to $37.63 · 200 OK",
    "elements": [
        el("cart", "CartStore", {
            "store": "Online storefront",
            "credit": "$50.00",
            "item": "Lightweight l33t leather jacket",
            "price": "$1,337.00",
            "coupon": "PROMO20",
            "seq": {"req": "POST /cart/coupon", "status": "Coupon already applied"},
            "tabs": ["200 OK", "200 OK", "200 OK", "200 OK", "200 OK", "200 OK",
                     "200 OK", "200 OK", "200 OK", "200 OK", "200 OK", "200 OK"],
            "totals": ["$1,337.00", "$1,069.60", "$37.63"],
            "order": "Order confirmed!",
        }, [("credit", "reveal"), ("item", "reveal"), ("total", "count"), ("coupon", "wipe"),
            ("seq", "stamp"), ("tabs", "pulse"), ("drop", "stamp"), ("order", "snap")]),
        el("page", "BrowserPage", {
            "url": "POST /cart/coupon",
            "title": "Lightweight l33t leather jacket",
            "lines": ["Store credit: $50.00", "$1,337.00"],
            "status": "200 OK",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("repeater", "RepeaterTabs", {
            "url": "20x POST /cart/coupon (parallel)",
            "tabs": [
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
            ],
            "button": "Send group in parallel",
            "note": "fires simultaneously",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "reveal"), ("tab.2", "reveal"),
            ("tab.3", "reveal"), ("tab.4", "reveal"), ("send", "snap")]),
        el("lab", "LabCard", {
            "title": "Limit overrun race conditions",
            "difficulty": "APPRENTICE",
            "blurb": "This lab's purchasing flow contains a race condition that enables you to purchase items for an unintended price.",
            "creds": "wiener:peter",
            "cta": "LAB SOLVED",
            "publisher": "PortSwigger",
        }, LAB),
        el("hist", "HttpHistory", {
            "caption": "PROXY · HTTP HISTORY",
            "rows": [
                {"method": "POST", "path": "/cart/coupon", "status": "200", "note": "applied"},
                {"method": "POST", "path": "/cart/coupon", "status": "400", "note": "Coupon already applied"},
                {"method": "GET", "path": "/cart", "status": "200", "note": "total"},
                {"method": "POST", "path": "/cart/checkout", "status": "200", "note": "Order confirmed"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal"), ("row.3", "snap")]),
        el("exch", "BrowserExchange", {
            "url": "POST /cart/coupon",
            "method": "POST",
            "path": "/cart/coupon",
            "request": ["coupon=PROMO20"],
            "status": "200 OK",
            "response": ["$37.63"],
        }, [("url", "wipe"), ("request.0", "reveal"), ("status", "stamp"), ("response.0", "count")]),
        el("meter", "ImpactMeter", {
            "title": "CART TOTAL",
            "bars": [
                {"label": "price", "value": 100, "display": "$1,337.00"},
                {"label": "PROMO20", "value": 80, "display": "$1,069.60"},
                {"label": "20 tabs", "value": 3, "display": "$37.63"},
            ],
        }, [("bar.0", "reveal"), ("bar.1", "count"), ("bar.2", "stamp")]),
        el("count", "CounterBoard", {
            "title": "PARALLEL RUN",
            "stats": [
                {"label": "tabs", "from": 1, "to": 20},
                {"label": "200 OK", "from": 0, "to": 16},
                {"label": "cart total", "from": 1337, "to": 37},
            ],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("actors", "ActorGraph", {
            "title": "WHO TOUCHES THE CART",
            "actors": [
                {"id": "you", "label": "storefront"},
                {"id": "cart", "label": "cart"},
                {"id": "rep", "label": "Burp Repeater"},
            ],
            "edges": [
                {"from": "you", "to": "cart", "label": "PROMO20"},
                {"from": "rep", "to": "cart", "label": "20x POST /cart/coupon", "flag": True},
            ],
        }, [("actor.0", "reveal"), ("actor.1", "reveal"), ("actor.2", "slide"),
            ("edge.0", "reveal"), ("edge.1", "stamp")]),
    ],
    "flow": [("cart", 8), ("repeater", 5), ("lab", 2), ("hist", 2), ("count", 2), ("page", 1), ("exch", 2), ("meter", 1), ("actors", 2)],
    "plan_sources": [LAB_LIMIT, TOPIC, SMASH],
}

# ============================================================================ 02
B02 = {
    "part": 1, "zone": "FULL", "layout": "b02",
    "name": "Real-world impact: Poloniex, Starbucks, and GitLab",
    "context": "Smashing the State Machine · James Kettle · Poloniex · Starbucks · GitLab",
    "elements": [
        el("tl", "TimelineBand", {
            "caption": "DISCLOSURE TIMELINE",
            "events": [
                {"date": "March 2014", "label": "Poloniex Exchange", "sub": "negative balances & 12.3% of total Bitcoin reserves lost"},
                {"date": "May 2015", "label": "Egor Homakov | Starbucks Gift Cards", "sub": "Parallel $5 card-to-card transfers duplicating live store balance before debit"},
                {"date": "August 2023", "label": "James Kettle, PortSwigger", "sub": "HTTP/2 single-packet sync -> misrouted email confirmation tokens (patched in GitLab 15.7.2)"},
            ],
        }, [("card.0", "reveal"), ("card.1", "reveal"), ("card.2", "reveal")]),
        el("polo", "ArticleCard", {
            "source": "bitcointalk.org",
            "date": "March 04, 2014",
            "kicker": "POLONIEX",
            "headline": "BTC Stolen from Poloniex",
            "lines": [
                "about 12.3% of the BTC on Poloniex was stolen",
                "several withdrawals all in practically the same instant",
            ],
        }, ART),
        el("starb", "ArticleCard", {
            "source": "Sakurity",
            "date": "May 21, 2015",
            "kicker": "Egor Homakov",
            "headline": "Hacking Starbucks for unlimited coffee",
            "lines": [
                "two $5 transfers from wallet1 with 5 dollars balance",
                "pessimistic lock (FOR UPDATE clause)",
            ],
        }, ART),
        el("kettle", "ArticleCard", {
            "source": "PortSwigger Research",
            "date": "9 August 2023",
            "kicker": "James Kettle",
            "headline": "Smashing the state machine",
            "lines": [
                "the true potential of web race conditions",
                "single-packet attack, a jitter-dodging strategy",
            ],
        }, ART),
        el("ledger", "LedgerBoard", {
            "acct": "Poloniex Exchange",
            "rows": [
                {"label": "Withdrawals", "value": "Concurrent BTC withdrawals"},
                {"label": "Balance", "value": "negative balances", "tone": "coral"},
                {"label": "Reserves", "value": "12.3% of total Bitcoin reserves lost", "tone": "coral"},
                {"label": "Check", "value": "before debit"},
            ],
            "meter": {"label": "reserves", "pct": "12.3"},
            "callout": "12.3% of total Bitcoin reserves lost",
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "stamp"), ("row.3", "reveal"), ("meter", "count"), ("callout", "wipe")]),
        el("cve", "VendorNotice", {
            "vendor": "GitLab",
            "title": "CVE-2022-4037",
            "date": "patched in GitLab 15.7.2",
            "lines": [
                "misrouted email confirmation tokens",
            ],
        }, [("title", "reveal"), ("date", "stamp"), ("line.0", "reveal")]),
        el("quote", "ResearchQuote", {
            "kicker": "SMASHING THE STATE MACHINE",
            "quote": "a jitter-dodging strategy that can squeeze 30 requests sent from Melbourne to Dublin into a sub-1ms execution window",
            "attribution": "James Kettle",
            "source": "PortSwigger Research",
        }, [("quote", "type"), ("attribution", "reveal")]),
        el("src", "SourceRail", {
            "title": "SOURCES",
            "sources": [
                {"name": "bitcointalk.org", "date": "March 04, 2014", "tag": "poloniex"},
                {"name": "sakurity.com", "date": "May 21, 2015", "tag": "homakov"},
                {"name": "PortSwigger Research", "date": "9 August 2023", "tag": "kettle"},
                {"name": "NVD CVE-2022-4037", "date": "2022", "tag": "gitlab"},
            ],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "reveal"), ("src.3", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "INCIDENTS",
            "rows": [
                {"observed": "Concurrent BTC withdrawals", "means": "negative balances", "tone": "bad"},
                {"observed": "Parallel $5 transfers", "means": "duplicating live store balance", "tone": "bad"},
                {"observed": "HTTP/2 single-packet sync", "means": "misrouted email confirmation tokens", "tone": "warn"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("impact", "ImpactMeter", {
            "title": "DAMAGE",
            "bars": [
                {"label": "Poloniex", "value": 12.3, "display": "12.3%", "note": "reserves"},
                {"label": "Starbucks", "value": 25, "display": "$5", "note": "twice"},
                {"label": "GitLab", "value": 1, "display": "1 ms", "note": "spread"},
            ],
        }, [("bar.0", "count"), ("bar.1", "count"), ("bar.2", "stamp")]),
    ],
    "flow": [("tl", 2), ("polo", 2), ("starb", 2), ("kettle", 2), ("ledger", 4), ("cve", 2), ("quote", 2), ("ev", 2), ("impact", 1)],
    "plan_sources": [POLO, STARB, SMASH, GITLAB, TOPIC],
}

# ============================================================================ 03
B03 = {
    "part": 1, "zone": "L/R SPLIT", "layout": "b03",
    "name": "Building the Dual-Lane State Box: interleaving and TOCTOU",
    "context": "TOCTOU · time-of-check to time-of-use · Seat 12A",
    "elements": [
        el("dual", "DualLane", {
            "title": "The Dual-Lane State Box",
            "laneA": {"label": "Request A", "sub": "both read Seat 12A: Available"},
            "laneB": {"label": "Request B", "sub": "printing two boarding passes for Seat 12A"},
            "read": {"label": "1. Read State", "sub": "Seat 12A: Available at t = 0 ms"},
            "gap": {"label": "Interleaving Gap", "sub": "both requests resident"},
            "write": {"label": "2. Write State", "sub": "Seat 12A: Occupied"},
            "sub": "TOCTOU window",
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"),
            ("write", "reveal"), ("overlap", "pulse"), ("sub", "stamp")]),
        el("kiosk", "KioskPair", {
            "kioskA": "airport check-in kiosks",
            "kioskB": "airport check-in kiosks",
            "seat": "Seat 12A: Available",
            "passA": "boarding passes for Seat 12A",
            "passB": "boarding passes for Seat 12A",
            "stamp": "two boarding passes for Seat 12A",
        }, [("kioskA", "reveal"), ("kioskB", "slide"), ("seat", "pulse"), ("passA", "stamp"), ("passB", "stamp"), ("stamp", "snap")]),
        el("rule", "RuleBanner", {
            "text": "time-of-check to time-of-use (TOCTOU)",
            "tag": "THE WINDOW",
            "icon": "\uf017",
            "color": "#D8BE73",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("steps", "StepLadder", {
            "title": "INTERLEAVING",
            "steps": [
                {"n": "1", "label": "both read Seat 12A: Available", "sub": "at t = 0 ms"},
                {"n": "2", "label": "overlapping inside Interleaving Gap", "sub": "before either reaches 2. Write State", "flag": True},
                {"n": "3", "label": "printing two boarding passes for Seat 12A", "sub": "for Seat 12A"},
            ],
        }, [("step.0", "reveal"), ("step.1", "stamp"), ("step.2", "reveal")]),
        el("gate", "GateSimulator", {
            "title": "SEAT LOCK",
            "gate": "Seat 12A",
            "lanes": [
                {"name": "Request A", "detail": "Seat 12A: Available", "verdict": "ALLOW"},
                {"name": "Request B", "detail": "Seat 12A: Available", "verdict": "ALLOW", "note": "at t = 0 ms"},
            ],
        }, [("lane.0", "reveal"), ("lane.1", "stamp")]),
        el("annot", "AnnotationLayer", {
            "title": "CHECK AND WRITE",
            "anchor": "Seat 12A: Available",
            "notes": [
                {"key": "a", "text": "both read Seat 12A: Available"},
                {"key": "b", "text": "printing two boarding passes for Seat 12A"},
                {"key": "g", "text": "overlapping inside Interleaving Gap", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "stamp")]),
        el("count", "CounterBoard", {
            "title": "WHAT THE KIOSKS SEE",
            "stats": [
                {"label": "kiosks", "from": 1, "to": 2},
                {"label": "boarding passes", "from": 0, "to": 2},
                {"label": "seats", "from": 0, "to": 1},
            ],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("status", "StatusTable", {
            "caption": "SEAT MAP",
            "rows": [
                {"method": "Request A", "path": "Seat 12A", "status": "Available", "note": "t = 0 ms"},
                {"method": "Request B", "path": "Seat 12A", "status": "Available", "note": "t = 0 ms"},
                {"method": "Request A", "path": "Seat 12A", "status": "Occupied", "note": "2. Write State"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("peel", "PeelCard", {
            "title": "ONE SEAT",
            "surface": "Seat 12A: Available",
            "under": "two boarding passes for Seat 12A",
            "underLabel": "2. Write State",
        }, [("surface", "reveal"), ("under", "peel")]),
    ],
    "flow": [("dual", 6), ("kiosk", 4), ("steps", 2), ("annot", 2), ("status", 1), ("peel", 1), ("count", 1), ("gate", 1), ("rule", 1)],
    "plan_sources": [TOPIC, SMASH],
}

# ============================================================================ 04
B04 = {
    "part": 1, "zone": "LOWER THIRD", "layout": "b04",
    "name": "Why sequential testing sees perfectly working rules",
    "context": "PortSwigger · Race conditions · clean rejection gate",
    "elements": [
        el("dual", "DualLane", {
            "title": "SEQUENTIAL TRAFFIC",
            "laneA": {"label": "Request A", "sub": "from start to 2. Write State"},
            "laneB": {"label": "Request B", "sub": "enters 1. Read State after"},
            "read": {"label": "1. Read State", "sub": "rule holds"},
            "gap": {"label": "no overlap", "sub": "Request A already committed"},
            "write": {"label": "2. Write State", "sub": "clean rejection gate"},
        }, [("laneA", "reveal"), ("read", "reveal"), ("write", "reveal"), ("gap", "wipe"), ("laneB", "slide")]),
        el("steps", "StepLadder", {
            "title": "SEQUENTIAL SCANNER",
            "steps": [
                {"n": "1", "label": "Request A from start"},
                {"n": "2", "label": "Request A to 2. Write State"},
                {"n": "3", "label": "Request B enters 1. Read State"},
                {"n": "4", "label": "clean rejection gate"},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "sweep")]),
        el("gate", "GateSimulator", {
            "title": "REJECTION GATE",
            "gate": "2. Write State",
            "lanes": [
                {"name": "Request A", "detail": "from start", "verdict": "ALLOW"},
                {"name": "Request B", "detail": "enters 1. Read State", "verdict": "DENY", "note": "clean rejection gate"},
            ],
        }, [("lane.0", "reveal"), ("lane.1", "stamp")]),
        el("lab", "LabCard", {
            "title": "Race conditions",
            "difficulty": "Race conditions",
            "blurb": "Sequential traffic tests rules one at a time; parallel traffic tests what happens inside the gap.",
            "cta": "clean rejection gate",
        }, LAB),
        el("probe", "ProbeTable", {
            "title": "SEQUENTIAL RUN",
            "probes": [
                {"probe": "Request A", "code": "200", "note": "2. Write State"},
                {"probe": "Request B", "code": "200", "note": "1. Read State"},
                {"probe": "gap", "code": "200", "note": "no overlap"},
            ],
        }, [("probe.0", "reveal"), ("probe.1", "reveal"), ("probe.2", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "Sequential traffic tests rules one at a time; parallel traffic tests what happens inside the gap",
            "tag": "LOWER THIRD",
            "icon": "\uf0e7",
            "color": "#D8BE73",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("hist", "HttpHistory", {
            "caption": "PROXY · SEQUENTIAL",
            "rows": [
                {"method": "Request A", "path": "2. Write State", "status": "200", "note": "committed"},
                {"method": "Request B", "path": "1. Read State", "status": "400", "note": "clean rejection gate"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("status", "StatusTable", {
            "caption": "WHAT THE SCANNER SEES",
            "rows": [
                {"method": "Request A", "path": "2. Write State", "status": "200"},
                {"method": "Request B", "path": "1. Read State", "status": "400"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("check", "Checklist", {
            "title": "SEQUENTIAL TRAFFIC",
            "rows": [
                {"text": "Sequential traffic tests rules one at a time"},
                {"text": "parallel traffic tests what happens inside the gap"},
                {"text": "causing Request B to hit a clean rejection gate"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
    ],
    "flow": [("dual", 4), ("steps", 2), ("gate", 1), ("probe", 1), ("status", 1), ("check", 1), ("hist", 1), ("lab", 1), ("rule", 1)],
    "plan_sources": [TOPIC, LAB_LIMIT, SMASH],
}

# ============================================================================ 05
B05 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b05",
    "name": "Classic limit overruns: gift cards, votes, promo codes, rate limits",
    "context": "PortSwigger · redeemed = false · attempts < 3",
    "elements": [
        el("dual", "DualLane", {
            "title": "LIMIT OVERRUN",
            "laneA": {"label": "Request A", "sub": "redeemed = false"},
            "laneB": {"label": "Request B", "sub": "failed_attempts = 2"},
            "read": {"label": "1. Read State", "sub": "reading simultaneously"},
            "gap": {"label": "Interleaving Gap", "sub": "before 2. Write State increments"},
            "write": {"label": "2. Write State", "sub": "increments the value"},
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "pulse"), ("write", "reveal"), ("overlap", "pulse")]),
        el("gift", "LedgerBoard", {
            "acct": "$10 card credited 5x",
            "rows": [
                {"label": "redemption", "value": "redeemed = false", "tone": "valid"},
                {"label": "redemption", "value": "$10 card credited 5x", "tone": "valid"},
                {"label": "votes", "value": "1 account casting 15 votes", "tone": "coral"},
                {"label": "login", "value": "attempts < 3", "tone": "coral"},
            ],
            "meter": {"label": "credited", "pct": "50"},
            "callout": "$10 card credited 5x",
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal"), ("row.3", "reveal"), ("meter", "count"), ("callout", "wipe")]),
        el("vote", "CounterBoard", {
            "title": "POLL / UPVOTE LIMIT",
            "stats": [
                {"label": "account", "from": 1, "to": 1},
                {"label": "upvote limit", "from": 1, "to": 1},
                {"label": "votes cast", "from": 0, "to": 15},
            ],
        }, [("count.0", "reveal"), ("count.1", "reveal"), ("count.2", "count")]),
        el("promo", "EvidenceTable", {
            "title": "SINGLE-USE PROMO CODE",
            "rows": [
                {"observed": "Single-use promo code", "means": "stacked discounts", "tone": "ok"},
                {"observed": "redeemed = false", "means": "reading simultaneously", "tone": "warn"},
                {"observed": "2. Write State", "means": "increments the value", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "count"), ("row.2", "stamp")]),
        el("rate", "RepeaterTabs", {
            "url": "30x parallel POST /login",
            "tabs": [
                {"name": "POST /login", "body": "different candidate passwords", "status": "200 OK"},
                {"name": "POST /login", "body": "different candidate passwords", "status": "200 OK"},
                {"name": "POST /login", "body": "different candidate passwords", "status": "200 OK"},
                {"name": "POST /login", "body": "different candidate passwords", "status": "200 OK"},
            ],
            "button": "Send group in parallel",
            "note": "30x parallel POST /login",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "reveal"), ("tab.2", "reveal"), ("send", "snap")]),
        el("req", "RequestEditor", {
            "title": "POST /login",
            "method": "POST",
            "path": "/login",
            "lines": ["different candidate passwords"],
            "edit": {"at": 0, "label": "candidate"},
            "footer": "attempts < 3",
        }, [("line.0", "type"), ("edit", "snap"), ("footer", "wipe")]),
        el("resp", "ResponsePanel", {
            "title": "HTTP/1.1",
            "status": "200 OK",
            "headers": ["lockout flag"],
            "lines": ["attempts < 3"],
            "footer": "lockout flag commits",
        }, [("status", "stamp"), ("header.0", "reveal"), ("line.0", "reveal")]),
        el("card", "AttackCard", {
            "name": "Bypassing rate limits via race conditions",
            "severity": "medium",
            "precondition": "attempts < 3",
            "impact": "lockout flag commits",
        }, [("name", "reveal"), ("severity", "stamp"), ("precondition", "reveal"), ("impact", "reveal")]),
        el("annot", "AnnotationLayer", {
            "title": "SIMULTANEOUSLY",
            "anchor": "The Dual-Lane State Box",
            "notes": [
                {"key": "a", "text": "redeemed = false"},
                {"key": "b", "text": "failed_attempts = 2"},
                {"key": "c", "text": "2. Write State increments the value", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "stamp")]),
    ],
    "flow": [("dual", 5), ("gift", 3), ("vote", 2), ("promo", 2), ("rate", 3), ("req", 1), ("resp", 1), ("card", 1), ("annot", 2)],
    "plan_sources": [TOPIC, SMASH, STARB, LAB_LIMIT],
}

# ============================================================================ 06
B06 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b06",
    "name": "Beating network jitter: last-byte sync and the single packet",
    "context": "James Kettle · single-packet attack · HTTP/2 · 1 ms",
    "elements": [
        el("packets", "PacketRace", {
            "jitter": "Network Jitter (+/- 15 to 80 ms)",
            "packets": ["20 packets", "20 packets", "20 packets", "20 packets",
                        "20 packets", "20 packets", "20 packets", "20 packets"],
            "window": "1 ms race window",
            "streams": ["20 pre-loaded HTTP/2 streams", "20 pre-loaded HTTP/2 streams",
                        "20 pre-loaded HTTP/2 streams", "20 pre-loaded HTTP/2 streams",
                        "20 pre-loaded HTTP/2 streams"],
            "packet": "Single TCP Packet carrying all 20 final bytes",
            "spread": "< 1 ms server execution spread",
        }, [("jitter", "wipe"), ("pkt.0", "reveal"), ("pkt.1", "reveal"), ("pkt.2", "reveal"),
            ("pkt.3", "reveal"), ("window", "pulse"), ("conn", "reveal"), ("stream.0", "reveal"),
            ("stream.1", "reveal"), ("packet", "snap"), ("spread", "stamp")]),
        el("frames", "HeaderInspector", {
            "title": "HTTP/2 STREAM",
            "pairs": [
                {"k": "HTTP/2", "v": "20 pre-loaded streams"},
                {"k": "99% sent", "v": "final DATA frame withheld"},
                {"k": "Single TCP Packet", "v": "all 20 final bytes simultaneously"},
            ],
            "footer": "99% sent, final DATA frame withheld",
        }, [("pair.0", "reveal"), ("pair.1", "stamp"), ("pair.2", "reveal")]),
        el("turbo", "TerminalPanel", {
            "title": "TURBO INTRUDER",
            "prompt": "!",
            "command": "single-packet-attack template",
            "output": [
                "one TLS connection",
                "20 pre-loaded HTTP/2 streams",
                "Single TCP Packet",
            ],
        }, [("cmd", "type"), ("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "stamp")]),
        el("bench", "EvidenceTable", {
            "title": "MELBOURNE TO DUBLIN",
            "rows": [
                {"observed": "Last-byte sync", "means": "4ms", "tone": "warn"},
                {"observed": "Single-packet attack", "means": "1ms", "tone": "ok"},
                {"observed": "real-world vulnerability", "means": "30 seconds", "tone": "ok"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "count")]),
        el("rule", "RuleBanner", {
            "text": "one TLS connection holding 20 pre-loaded HTTP/2 streams",
            "tag": "SINGLE PACKET",
            "icon": "\uf0e7",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("quote", "ResearchQuote", {
            "kicker": "SMASHING THE STATE MACHINE",
            "quote": "I'll also introduce the single-packet attack; a jitter-dodging strategy",
            "attribution": "James Kettle",
            "source": "PortSwigger Research",
        }, [("quote", "type"), ("attribution", "reveal")]),
        el("lanes", "FlowLanes", {
            "left": {"title": "STANDARD PARALLEL", "tone": "amber", "lines": ["20 packets", "Network Jitter (+/- 15 to 80 ms)"]},
            "right": {"title": "SINGLE-PACKET ATTACK", "tone": "mint", "lines": ["Single TCP Packet", "all 20 final bytes simultaneously"]},
        }, [("left.0", "reveal"), ("left.1", "reveal"), ("right.0", "reveal"), ("right.1", "stamp")]),
        el("timeline", "ProxyTimeline", {
            "caption": "PROXY · PARALLEL",
            "events": [
                {"t": "0", "method": "POST", "path": "20 packets", "status": "1 ms"},
                {"t": "1", "method": "POST", "path": "Single TCP Packet", "status": "1 ms", "flag": "single"},
            ],
        }, [("event.0", "reveal"), ("event.1", "stamp")]),
        el("annot", "AnnotationLayer", {
            "title": "LAST-BYTE SYNC",
            "anchor": "final DATA frame withheld",
            "notes": [
                {"key": "a", "text": "99% sent"},
                {"key": "b", "text": "final DATA frame withheld"},
                {"key": "c", "text": "all 20 final bytes simultaneously", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "stamp")]),
    ],
    "flow": [("packets", 7), ("frames", 3), ("turbo", 2), ("bench", 2), ("lanes", 2), ("annot", 2), ("timeline", 1), ("quote", 1), ("rule", 1)],
    "plan_sources": [SMASH, TOPIC],
}

# ============================================================================ 07
B07 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b07",
    "name": "Walkthrough: solving the Limit overrun race conditions lab",
    "context": "PortSwigger · Burp Repeater · POST /cart/coupon · LAB SOLVED",
    "elements": [
        el("dual", "DualLane", {
            "title": "20 LANES · SHARED CART STATE",
            "laneA": {"label": "tab group", "sub": "20x POST /cart/coupon"},
            "laneB": {"label": "one session", "sub": "Shared Cart State"},
            "read": {"label": "Check coupon_applied", "sub": "false in all 20"},
            "gap": {"label": "Send group in parallel", "sub": "Apply 20%"},
            "write": {"label": "Append PROMO20", "sub": "stack 0.8^n"},
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"), ("write", "reveal"), ("overlap", "pulse")]),
        el("repeater", "RepeaterTabs", {
            "url": "Duplicate POST /cart/coupon x20",
            "tabs": [
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
                {"name": "POST /cart/coupon", "body": "coupon=PROMO20", "status": "200 OK"},
            ],
            "button": "Send group in parallel",
            "note": "Repeater tab group",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "reveal"), ("tab.2", "reveal"),
            ("tab.3", "reveal"), ("tab.4", "reveal"), ("tab.5", "reveal"), ("send", "snap")]),
        el("steps", "StepLadder", {
            "title": "THE LAB",
            "steps": [
                {"n": "1", "label": "Sign in wiener:peter", "sub": "$50 credit"},
                {"n": "2", "label": "add $1,337 jacket", "sub": "Lightweight L33t Leather Jacket"},
                {"n": "3", "label": "Test POST /cart/coupon", "sub": "coupon=PROMO20, then remove coupon"},
                {"n": "4", "label": "Send group in parallel", "sub": "POST /cart/checkout", "flag": True},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "stamp")]),
        el("cart", "CartStore", {
            "store": "PortSwigger",
            "credit": "$50.00",
            "item": "Lightweight L33t Leather Jacket",
            "price": "$1,337.00",
            "coupon": "PROMO20",
            "seq": {"req": "POST /cart/coupon", "status": "Coupon already applied"},
            "tabs": ["200 OK", "200 OK", "200 OK", "200 OK", "200 OK", "200 OK"],
            "totals": ["$1,337.00", "$50.00", "200 OK"],
            "order": "LAB SOLVED",
        }, [("credit", "reveal"), ("item", "reveal"), ("coupon", "wipe"), ("tabs", "pulse"), ("drop", "count"), ("order", "snap")]),
        el("hist", "HttpHistory", {
            "caption": "PROXY · CART",
            "rows": [
                {"method": "POST", "path": "/cart", "status": "200", "note": "$1,337 jacket"},
                {"method": "POST", "path": "/cart/coupon", "status": "200", "note": "coupon=PROMO20"},
                {"method": "POST", "path": "/cart/coupon", "status": "400", "note": "Coupon already applied"},
                {"method": "GET", "path": "/cart", "status": "200", "note": "below $50.00"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp"), ("row.3", "snap")]),
        el("lab", "LabCard", {
            "title": "Limit overrun race conditions",
            "difficulty": "APPRENTICE",
            "blurb": "successfully purchase a Lightweight L33t Leather Jacket",
            "creds": "wiener:peter",
            "cta": "LAB SOLVED",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("blurb", "reveal"), ("creds", "wipe"), ("cta", "snap")]),
        el("stamp", "StampCard", {"stamp": "LAB SOLVED", "sub": "200 OK", "color": "#8CCB9A"},
            [("stamp", "stamp"), ("card", "pulse")]),
        el("rule", "RuleBanner", {
            "text": "multiple 200 OK responses stacking 0.8^n off $1,337.00",
            "tag": "WALKTHROUGH",
            "icon": "\uf00c",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("chain", "KillChain", {
            "title": "LAB CHAIN",
            "steps": [
                {"label": "Sign in wiener:peter", "sub": "$50 credit"},
                {"label": "add $1,337 jacket", "sub": "cart"},
                {"label": "Duplicate POST /cart/coupon x20", "sub": "Repeater tab group"},
                {"label": "POST /cart/checkout", "sub": "LAB SOLVED", "flag": True},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "stamp"), ("step.3", "snap")]),
    ],
    "flow": [("dual", 5), ("repeater", 5), ("steps", 2), ("cart", 3), ("hist", 2), ("lab", 2), ("chain", 2), ("stamp", 1), ("rule", 1)],
    "plan_sources": [LAB_LIMIT, TOPIC],
}

# ============================================================================ 08
B08 = {
    "part": 2, "zone": "QUIZ CARD", "layout": "b08",
    "name": "Quiz 1: why single-packet delivery beats a local async loop",
    "context": "HTTP/2 · 25 requests · one TCP packet",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · 1 OF 2",
            "question": "A remote server has a 2-millisecond race window over HTTP/2. Firing 25 requests from a standard async loop fails every time, while HTTP/2 single-packet synchronization succeeds immediately. Why?",
            "options": [
                "1) Single-packet synchronization disables database transactions on the server",
                "2) Pre-sending 25 streams and packing all 25 final frames into one TCP packet eliminates network jitter between requests",
                "3) HTTP/2 encrypts headers twice so rate limiters skip validation",
            ],
            "answer": 1,
            "timer": 6,
        }, [("question", "type"), ("option.0", "reveal"), ("option.1", "reveal"), ("option.2", "reveal"),
            ("timer", "count"), ("answer", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "TWO DELIVERY MODES",
            "rows": [
                {"observed": "Firing 25 requests", "means": "standard async loop fails every time", "tone": "bad"},
                {"observed": "packing all 25 final frames", "means": "one TCP packet", "tone": "ok"},
                {"observed": "HTTP/2 single-packet synchronization", "means": "succeeds immediately", "tone": "ok"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("code", "CodePanel", {
            "title": "HTTP/2 FRAMES",
            "language": "text",
            "lines": [
                "20 pre-loaded HTTP/2 streams",
                "99% sent, final DATA frame withheld",
                "all 25 final frames",
                "one TCP packet",
            ],
        }, [("line.0", "type"), ("line.1", "reveal"), ("line.2", "reveal"), ("line.3", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "packing all 25 final frames into one TCP packet eliminates network jitter",
            "tag": "OPTION 2",
            "icon": "\uf00c",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("count", "CounterBoard", {
            "title": "THE NUMBERS",
            "stats": [
                {"label": "streams", "from": 1, "to": 25},
                {"label": "race window", "from": 0, "to": 2, "suffix": " ms"},
                {"label": "TCP packets", "from": 25, "to": 1},
            ],
        }, [("count.0", "count"), ("count.1", "reveal"), ("count.2", "count")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 2",
            "reason": "Pre-sending 25 streams and packing all 25 final frames into one TCP packet eliminates network jitter between requests.",
            "ok": True,
            "detail": "HTTP/2 single-packet synchronization succeeds immediately",
        }, [("verdict", "stamp"), ("reason", "type"), ("detail", "reveal")]),
    ],
    "flow": [("quiz", 6), ("ev", 1), ("code", 1), ("rule", 1), ("count", 1), ("verdict", 1)],
    "plan_sources": [SMASH, TOPIC],
}

# ============================================================================ 09
B09 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b09",
    "name": "Substates and single-endpoint races: crossing wires in one handler",
    "context": "PortSwigger · SINGLE-ENDPOINT race conditions · pending_email",
    "elements": [
        el("dual", "DualLane", {
            "title": "ONE ENDPOINT, TWO VALUES",
            "laneA": {"label": "Request A", "sub": "email=wiener@exploit-server.net"},
            "laneB": {"label": "Request B", "sub": "email=carlos@ginandjuice.shop"},
            "read": {"label": "Req A sets pending_email", "sub": "wiener@exploit-server.net"},
            "gap": {"label": "Substate", "sub": "overwritten mid-handler"},
            "write": {"label": "Req A's mail routine", "sub": "dispatches token"},
            "sub": "pending_email",
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"),
            ("sub", "stamp"), ("write", "reveal"), ("overlap", "pulse")]),
        el("timeline", "SubstateTimeline", {
            "title": "POST /my-account/change-email",
            "steps": [
                {"label": "Req A sets pending_email", "sub": "wiener@exploit-server.net"},
                {"label": "Req B overwrites pending_email", "sub": "carlos@ginandjuice.shop", "tone": "coral"},
                {"label": "Req A's mail routine", "sub": "dispatches token"},
                {"label": "token for carlos@ginandjuice.shop", "sub": "to wiener's address", "tone": "coral"},
            ],
            "slot": {"name": "session.pending_email", "value": "wiener@exploit-server.net"},
            "swap": "carlos@ginandjuice.shop",
            "mail": "dispatches token for carlos@ginandjuice.shop to wiener's address",
        }, [("slot", "reveal"), ("step.0", "reveal"), ("step.1", "stamp"), ("swap", "stamp"),
            ("step.2", "reveal"), ("step.3", "reveal"), ("mail", "wipe")]),
        el("rep", "RepeaterTabs", {
            "url": "POST /my-account/change-email",
            "tabs": [
                {"name": "Request A", "body": "email=wiener@exploit-server.net", "status": "200 OK"},
                {"name": "Request B", "body": "email=carlos@ginandjuice.shop", "status": "200 OK"},
            ],
            "button": "Send group in parallel",
            "note": "2-tab parallel group",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "reveal"), ("send", "snap")]),
        el("lab", "LabCard", {
            "title": "Single-endpoint race conditions",
            "difficulty": "PRACTITIONER",
            "blurb": "two different values hit POST /my-account/change-email in parallel",
            "creds": "wiener:peter",
            "cta": "2-tab parallel group",
        }, LAB),
        el("ev", "EvidenceTable", {
            "title": "WHAT ARRIVES",
            "rows": [
                {"observed": "Req A sets pending_email", "means": "wiener@exploit-server.net", "tone": "ok"},
                {"observed": "Req B overwrites pending_email", "means": "carlos@ginandjuice.shop", "tone": "bad"},
                {"observed": "Req A's mail routine", "means": "to wiener's address", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "expanding the middle section into a pulsing box: session.pending_email overwritten mid-handler",
            "tag": "SUBSTATE",
            "icon": "\uf0e0",
            "color": "#F0786E",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("annot", "AnnotationLayer", {
            "title": "SUBSTATE",
            "anchor": "session.pending_email",
            "notes": [
                {"key": "a", "text": "Req A sets pending_email = wiener@..."},
                {"key": "b", "text": "Req B overwrites pending_email = carlos@ginandjuice.shop"},
                {"key": "c", "text": "Req A's mail routine dispatches token", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "stamp")]),
        el("count", "CounterBoard", {
            "title": "TWO ADDRESSES",
            "stats": [
                {"label": "requests", "from": 1, "to": 2},
                {"label": "pending_email slots", "from": 0, "to": 1},
                {"label": "tokens", "from": 0, "to": 1},
            ],
        }, [("count.0", "reveal"), ("count.1", "reveal"), ("count.2", "stamp")]),
        el("actors", "ActorGraph", {
            "title": "WHO SENDS THE MAIL",
            "actors": [
                {"id": "a", "label": "Request A"},
                {"id": "b", "label": "Request B"},
                {"id": "pending_email", "label": "pending_email"},
            ],
            "edges": [
                {"from": "a", "to": "pending_email", "label": "wiener@exploit-server.net"},
                {"from": "b", "to": "pending_email", "label": "overwrites pending_email", "flag": True},
            ],
        }, [("actor.0", "reveal"), ("actor.1", "reveal"), ("actor.2", "slide"), ("edge.0", "reveal"), ("edge.1", "stamp")]),
    ],
    "flow": [("dual", 5), ("timeline", 6), ("rep", 2), ("ev", 2), ("annot", 2), ("actors", 1), ("rule", 1), ("count", 1), ("lab", 1)],
    "plan_sources": [GITLAB, LAB_SINGLE, SMASH],
}

# ============================================================================ 10
B10 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b10",
    "name": "Multi-endpoint races and connection warming",
    "context": "PortSwigger · MULTI-ENDPOINT race conditions · POST /cart/checkout",
    "elements": [
        el("dual", "DualLane", {
            "title": "TWO LANES · SHARED CART STATE",
            "laneA": {"label": "Lane A: POST /cart/checkout", "sub": "validates a cheap cart"},
            "laneB": {"label": "Lane B: POST /cart", "sub": "adds a $1,337 jacket"},
            "read": {"label": "Cart Validated", "sub": "credit covers $10 gift card"},
            "gap": {"label": "Payment Check", "sub": "payment-processing substate"},
            "write": {"label": "Ship Current Cart", "sub": "whatever sits in the cart"},
            "sub": "payment-processing substate",
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"), ("sub", "stamp"), ("write", "reveal")]),
        el("peel", "PeelCard", {
            "title": "THE CASHIER",
            "surface": "cashier counting payment for a $10 gift card",
            "under": "drops a $1,337 jacket into the open checkout bag",
            "underLabel": "Ship Current Cart",
        }, [("surface", "reveal"), ("under", "peel")]),
        el("rep", "RepeaterTabs", {
            "url": "POST /cart/checkout   ·   POST /cart",
            "tabs": [
                {"name": "Tab 1", "body": "GET / (connection warm-up)", "status": "200 OK"},
                {"name": "Tab 2", "body": "POST /cart/checkout", "status": "200 OK"},
                {"name": "Tab 3", "body": "POST /cart", "status": "200 OK"},
            ],
            "button": "Send group in parallel",
            "note": "connection warm-up",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "reveal"), ("tab.2", "reveal"), ("send", "snap")]),
        el("steps", "StepLadder", {
            "title": "PAYMENT-PROCESSING SUBSTATE",
            "steps": [
                {"n": "1", "label": "Cart Validated", "sub": "credit covers a cheap cart"},
                {"n": "2", "label": "Payment Check", "sub": "pauses during payment processing", "flag": True},
                {"n": "3", "label": "Ship Current Cart", "sub": "$1,337 jacket"},
            ],
        }, [("step.0", "reveal"), ("step.1", "stamp"), ("step.2", "reveal")]),
        el("lab", "LabCard", {
            "title": "Multi-endpoint race conditions",
            "difficulty": "PRACTITIONER",
            "blurb": "Cart Validated, Payment Check, Ship Current Cart",
            "cta": "$1,337 jacket",
        }, LAB),
        el("code", "CodePanel", {
            "title": "CHECKOUT",
            "language": "text",
            "lines": [
                "Cart Validated",
                "Payment Check",
                "Ship Current Cart",
                "payment-processing substate",
            ],
        }, [("line.0", "reveal"), ("line.1", "type"), ("line.2", "reveal"), ("line.3", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "Tab 1: GET / (connection warm-up)",
            "tag": "CONNECTION WARMING",
            "icon": "\uf021",
            "color": "#D8BE73",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("annot", "AnnotationLayer", {
            "title": "ALIGN THE WINDOWS",
            "anchor": "payment-processing substate",
            "notes": [
                {"key": "a", "text": "landing inside the payment-processing substate"},
                {"key": "b", "text": "POST /cart in parallel"},
                {"key": "c", "text": "GET / (connection warm-up)", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "stamp")]),
        el("route", "RouteScene", {
            "passes": [
                {"n": "1", "title": "Cart Validated", "sub": "credit covers a cheap cart"},
                {"n": "2", "title": "Payment Check", "sub": "pauses"},
                {"n": "3", "title": "Ship Current Cart", "sub": "$1,337 jacket"},
            ],
            "checkpoints": [
                {"label": "POST /cart/checkout"},
                {"label": "payment-processing substate"},
                {"label": "POST /cart"},
            ],
        }, [("pass.0", "reveal"), ("check.0", "reveal"), ("pass.1", "reveal"), ("check.1", "stamp"), ("pass.2", "reveal"), ("check.2", "reveal")]),
    ],
    "flow": [("dual", 6), ("rep", 3), ("steps", 2), ("peel", 2), ("code", 2), ("annot", 2), ("route", 2), ("lab", 1), ("rule", 1)],
    "plan_sources": [TOPIC, LAB_SINGLE, SMASH],
}

# ============================================================================ 11
B11 = {
    "part": 3, "zone": "LOWER THIRD", "layout": "b11",
    "name": "Partial construction and timestamp token collisions",
    "context": "PortSwigger · Partial construction · token = NULL",
    "elements": [
        el("dual", "DualLane", {
            "title": "TWO-STEP OBJECT CREATION",
            "laneA": {"label": "Lane A: POST /register", "sub": "user row created, token = NULL"},
            "laneB": {"label": "Lane B: POST /confirm?token[]=", "sub": "reads token"},
            "read": {"label": "user row created", "sub": "token = NULL"},
            "gap": {"label": "Substate", "sub": "token"},
            "write": {"label": "Step 2 writes the random hash", "sub": "token"},
            "sub": "token = NULL",
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"), ("sub", "stamp"), ("write", "reveal")]),
        el("sql", "SqlTrace", {
            "statements": [
                {"sql": "user row created, token = NULL", "state": "token = NULL", "tone": "coral"},
                {"sql": "UPDATE users SET token", "state": "random hash", "tone": "valid"},
                {"sql": "POST /confirm?token[]=", "state": "token", "tone": "coral"},
            ],
            "peek": "reads token before Step 2 writes the random hash",
        }, [("stmt.0", "reveal"), ("state.0", "stamp"), ("stmt.1", "reveal"), ("state.1", "reveal"), ("stmt.2", "reveal"), ("peek", "pulse")]),
        el("tok", "TokenCard", {
            "title": "RESET TOKEN",
            "token": "identical timestamp reset token",
            "chips": [
                {"k": "wiener", "v": "one token"},
                {"k": "carlos", "v": "identical timestamp reset token"},
            ],
            "note": "parallel POST /forgot-password",
        }, [("token", "reveal"), ("chip.0", "stamp"), ("chip.1", "reveal")]),
        el("sess", "SessionTable", {
            "title": "TWO SEPARATE SESSIONS",
            "rows": [
                {"sid": "2 separate session cookies", "user": "wiener", "note": "own browser"},
                {"sid": "2 separate session cookies", "user": "carlos", "note": "second cookie"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("lab1", "LabCard", {
            "title": "Partial construction race conditions",
            "difficulty": "EXPERT",
            "blurb": "registration inserts the user row first and populates the confirmation token in a second query",
            "cta": "token = NULL",
        }, LAB),
        el("lab2", "LabCard", {
            "title": "Exploiting time-sensitive vulnerabilities",
            "difficulty": "EXPERT",
            "blurb": "parallel POST /forgot-password for wiener & carlos",
            "cta": "identical timestamp reset token",
        }, LAB),
        el("rule", "RuleBanner", {
            "text": "Two-step object creation exposes uninitialized substates; same-tick requests collide deterministic clocks",
            "tag": "LOWER THIRD",
            "icon": "\uf017",
            "color": "#F0786E",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("ev", "EvidenceTable", {
            "title": "TWO COLLISIONS",
            "rows": [
                {"observed": "user row created, token = NULL", "means": "POST /confirm?token[]=", "tone": "bad"},
                {"observed": "parallel POST /forgot-password", "means": "identical timestamp reset token", "tone": "bad"},
                {"observed": "Step 2 writes the random hash", "means": "token", "tone": "ok"},
            ],
        }, [("row.0", "stamp"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("journey", "TokenJourney", {
            "title": "TIMESTAMP TOKEN",
            "stops": [
                {"label": "wiener", "sub": "2 separate session cookies"},
                {"label": "parallel POST /forgot-password", "sub": "same clock tick"},
                {"label": "identical timestamp reset token", "sub": "both inboxes", "tone": "coral"},
            ],
            "note": "same-tick requests",
        }, [("stop.0", "reveal"), ("stop.1", "reveal"), ("stop.2", "stamp")]),
    ],
    "flow": [("dual", 5), ("sql", 5), ("tok", 2), ("sess", 1), ("ev", 2), ("lab1", 1), ("lab2", 1), ("journey", 1), ("rule", 1)],
    "plan_sources": [LAB_SINGLE, TOPIC, GITLAB],
}

# ============================================================================ 12
B12 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b12",
    "name": "Detection intuition: Predict, Probe, Prove",
    "context": "PortSwigger · Burp Repeater · Predict · Probe · Prove",
    "elements": [
        el("steps", "StepLadder", {
            "title": "PortSwigger: Predict · Probe · Prove",
            "steps": [
                {"n": "1", "label": "Predict", "sub": "map endpoints touching shared balances, tokens, carts, or invites"},
                {"n": "2", "label": "Probe", "sub": "send 20-30 parallel requests via single-packet sync", "flag": True},
                {"n": "3", "label": "Prove", "sub": "diff status codes, response times, headers, and side effects against sequential baseline"},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "stamp")]),
        el("dual", "DualLane", {
            "title": "COLLISION MAP",
            "laneA": {"label": "1 session", "sub": "one cookie"},
            "laneB": {"label": "multiple sessions", "sub": "separate session cookies"},
            "read": {"label": "Predict", "sub": "shared balances, tokens, carts, or invites"},
            "gap": {"label": "Probe", "sub": "20-30 parallel requests"},
            "write": {"label": "Prove", "sub": "sequential baseline"},
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"), ("write", "reveal")]),
        el("turn", "Turnstile", {
            "single": {"label": "1 session", "queue": "queues two requests sharing one cookie"},
            "multi": {"label": "multiple sessions", "sub": "two separate session cookies enter side by side"},
            "lock": "Session Lock Turnstile",
        }, [("lock", "stamp"), ("single", "reveal"), ("queue", "pulse"), ("multi", "snap")]),
        el("probe", "ProbeTable", {
            "title": "Burp Repeater",
            "probes": [
                {"probe": "20-30 parallel requests", "code": "200", "note": "single-packet sync"},
                {"probe": "1 session", "code": "200", "note": "Session Lock Turnstile"},
                {"probe": "multiple sessions", "code": "200", "note": "separate session cookies"},
            ],
        }, [("probe.0", "reveal"), ("probe.1", "stamp"), ("probe.2", "reveal")]),
        el("diff", "DiffPanel", {
            "title": "PROVE",
            "left": {"label": "sequential baseline", "lines": ["status codes", "response times"]},
            "right": {"label": "parallel", "lines": ["headers", "side effects"]},
        }, [("l.0", "reveal"), ("l.1", "reveal"), ("r.0", "reveal"), ("r.1", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "diff status codes, response times, headers, and side effects against sequential baseline",
            "tag": "METHODOLOGY",
            "icon": "\uf14e",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("jar", "CookieJar", {
            "title": "SESSION COOKIES",
            "cookies": [
                {"name": "shared-session", "value": "one cookie", "flags": "queues two requests"},
                {"name": "separate-session", "value": "multiple sessions", "flags": "enter side by side"},
            ],
        }, [("cookie.0", "reveal"), ("cookie.1", "stamp")]),
        el("count", "CounterBoard", {
            "title": "PROBE SIZE",
            "stats": [
                {"label": "baseline", "from": 0, "to": 1},
                {"label": "parallel requests", "from": 0, "to": 30},
                {"label": "sessions", "from": 1, "to": 2},
            ],
        }, [("count.0", "reveal"), ("count.1", "count"), ("count.2", "reveal")]),
    ],
    "flow": [("steps", 3), ("dual", 4), ("turn", 3), ("probe", 2), ("diff", 2), ("jar", 1), ("count", 1), ("rule", 1)],
    "plan_sources": [TOPIC, SMASH, LAB_SINGLE],
}

# ============================================================================ 13
B13 = {
    "part": 4, "zone": "FULL", "layout": "b13",
    "name": "Race condition verification checklist",
    "context": "Race Condition Verification Checklist",
    "elements": [
        el("check", "Checklist", {
            "title": "Race Condition Verification Checklist",
            "rows": [
                {"text": "Capture a sequential baseline first to prove the limit holds under normal single-threaded use", "note": "baseline"},
                {"text": "Test both shared-session and separate-session request groups to bypass session-cookie serialization", "note": "sessions"},
                {"text": "Confirm authoritative server state diffs (ledger balances, database rows, delivered tokens), not just HTTP codes", "note": "state"},
                {"text": "Keep batch sizes small (10-30 requests) on owned test accounts so testing never degrades service or live data", "note": "scope"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp"), ("row.3", "reveal")]),
        el("stamp", "StampCard", {"stamp": "Race Condition Verification Checklist", "sub": "HTTP codes", "color": "#8CCB9A"},
            [("stamp", "stamp"), ("card", "pulse")]),
        el("rule", "RuleBanner", {
            "text": "Capture a sequential baseline first to prove the limit holds under normal single-threaded use",
            "tag": "REPORT",
            "icon": "\uf0ae",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("ev", "EvidenceTable", {
            "title": "STATE DIFFS",
            "rows": [
                {"observed": "ledger balances", "means": "authoritative server state", "tone": "bad"},
                {"observed": "database rows", "means": "not just HTTP codes", "tone": "bad"},
                {"observed": "delivered tokens", "means": "Confirm", "tone": "warn"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("annot", "AnnotationLayer", {
            "title": "OWNED TEST ACCOUNTS",
            "anchor": "Keep batch sizes small (10-30 requests)",
            "notes": [
                {"key": "a", "text": "owned test accounts"},
                {"key": "b", "text": "testing never degrades service or live data"},
                {"key": "c", "text": "shared-session and separate-session request groups", "flag": False},
            ],
        }, [("anchor", "reveal"), ("note.0", "reveal"), ("note.1", "reveal"), ("note.2", "reveal")]),
        el("board", "SignoffBoard", {
            "title": "RACE CONDITION VERIFICATION CHECKLIST",
            "rows": [
                {"n": "1", "text": "Capture a sequential baseline first to prove the limit holds under normal single-threaded use"},
                {"n": "2", "text": "Test both shared-session and separate-session request groups to bypass session-cookie serialization"},
                {"n": "3", "text": "Confirm authoritative server state diffs (ledger balances, database rows, delivered tokens), not just HTTP codes"},
                {"n": "4", "text": "Keep batch sizes small (10-30 requests) on owned test accounts"},
            ],
            "stamp": "Race Condition Verification Checklist",
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"), ("stamp", "stamp")]),
    ],
    "flow": [("check", 4), ("ev", 2), ("annot", 2), ("board", 2), ("stamp", 1), ("rule", 1)],
    "plan_sources": [TOPIC, SMASH, LAB_SINGLE],
}

# ============================================================================ 14
B14 = {
    "part": 5, "zone": "L/R SPLIT", "layout": "b14",
    "name": "Fixing the root: atomic operations, row locks, uniqueness, idempotency",
    "context": "Atomic State Transition · WHERE balance >= :amt · UNIQUE (user_id, coupon_id)",
    "elements": [
        el("dual", "DualLane", {
            "title": "ATOMIC STATE TRANSITION",
            "laneA": {"label": "Request A", "sub": "commits"},
            "laneB": {"label": "Request B", "sub": "queues cleanly outside"},
            "read": {"label": "1. Read", "sub": "inside the locked block"},
            "gap": {"label": "Substate", "sub": "fused"},
            "write": {"label": "2. Write", "sub": "until Request A commits"},
            "atom": "Atomic State Transition",
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"), ("write", "reveal"), ("atom", "stamp")]),
        el("bench", "AtomicBench", {
            "gap": {"label": "1. Read to 2. Write", "ms": "fused"},
            "cards": [
                {"title": "1. Atomic Conditional Update", "code": ["UPDATE wallets SET balance = balance - :amt", "WHERE id = :id AND balance >= :amt"], "tone": "valid"},
                {"title": "2. Pessimistic Row Lock", "code": ["SELECT ... FOR UPDATE", "SERIALIZABLE"], "tone": "valid"},
                {"title": "3. Schema Invariant", "code": ["UNIQUE (user_id, coupon_id)"], "tone": "amber"},
                {"title": "Idempotency-Key", "code": ["UNIQUE (account_id, idempotency_key)"], "tone": "mint"},
            ],
        }, [("gap", "wipe"), ("card.0", "stamp"), ("card.1", "reveal"), ("card.2", "reveal"), ("card.3", "reveal")]),
        el("sql", "SqlTrace", {
            "statements": [
                {"sql": "Single-statement INSERT", "state": "eliminating null-token substates", "tone": "valid"},
                {"sql": "CSPRNG tokens", "state": "no clock-tick collisions", "tone": "valid"},
                {"sql": "Idempotency-Key", "state": "UNIQUE (account_id, idempotency_key)", "tone": "amber"},
            ],
            "peek": "Single-statement INSERT eliminating null-token substates",
        }, [("stmt.0", "reveal"), ("stmt.1", "stamp"), ("stmt.2", "reveal"), ("peek", "wipe")]),
        el("code", "CodePanel", {
            "title": "ATOMIC CONDITIONAL UPDATE",
            "language": "sql",
            "lines": [
                "UPDATE wallets SET balance = balance - :amt",
                "WHERE id = :id AND balance >= :amt",
                "SELECT ... FOR UPDATE",
                "SERIALIZABLE",
            ],
        }, [("line.0", "type"), ("line.1", "reveal"), ("line.2", "reveal"), ("line.3", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "fused into a single locked block: Atomic State Transition",
            "tag": "THE FIX",
            "icon": "\uf023",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("steps", "StepLadder", {
            "title": "DATABASE DEFENSES",
            "steps": [
                {"n": "1", "label": "1. Atomic Conditional Update", "sub": "UPDATE wallets SET balance = balance - :amt"},
                {"n": "2", "label": "2. Pessimistic Row Lock", "sub": "SELECT ... FOR UPDATE"},
                {"n": "3", "label": "3. Schema Invariant", "sub": "UNIQUE (user_id, coupon_id)"},
                {"n": "4", "label": "Idempotency-Key", "sub": "UNIQUE (account_id, idempotency_key)"},
            ],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "stamp"), ("step.3", "reveal")]),
        el("bench2", "LockBench", {
            "joints": [
                {"label": "Atomic Conditional Update", "sub": "balance >= :amt"},
                {"label": "Pessimistic Row Lock", "sub": "SELECT ... FOR UPDATE"},
                {"label": "Schema Invariant", "sub": "UNIQUE (user_id, coupon_id)"},
            ],
            "transport": ["SELECT ... FOR UPDATE", "SERIALIZABLE"],
            "identity": ["UNIQUE (user_id, coupon_id)", "UNIQUE (account_id, idempotency_key)"],
        }, [("joint.0", "reveal"), ("joint.1", "reveal"), ("joint.2", "stamp"), ("transport.0", "reveal"), ("identity.0", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "BEFORE / AFTER",
            "rows": [
                {"observed": "1. Read", "means": "Substate", "tone": "bad"},
                {"observed": "2. Write", "means": "Atomic State Transition", "tone": "ok"},
                {"observed": "UNIQUE (user_id, coupon_id)", "means": "Schema Invariant", "tone": "ok"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("count", "CounterBoard", {
            "title": "THE GAP",
            "stats": [
                {"label": "1. Read", "from": 1, "to": 1},
                {"label": "2. Write", "from": 1, "to": 1},
                {"label": "Atomic State Transition", "from": 2, "to": 1},
            ],
        }, [("count.0", "reveal"), ("count.1", "reveal"), ("count.2", "stamp")]),
    ],
    "flow": [("dual", 5), ("bench", 4), ("sql", 3), ("code", 2), ("steps", 2), ("bench2", 2), ("ev", 2), ("count", 1), ("rule", 1)],
    "plan_sources": [TOPIC, LAB_SINGLE, SMASH, STARB],
}

# ============================================================================ 15
B15 = {
    "part": 5, "zone": "QUIZ CARD", "layout": "b15",
    "name": "Quiz 2: auditing a 'transactional' coupon patch",
    "context": "READ COMMITTED · UNIQUE (user_id, coupon_id)",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · 2 OF 2",
            "question": "To patch duplicate coupon redemptions, a developer wraps two queries in a default READ COMMITTED database transaction: (1) SELECT COUNT(*) FROM redemptions WHERE user_id = ? AND coupon_id = ?; if 0, (2) INSERT INTO redemptions (user_id, coupon_id) VALUES (?, ?). There is no UNIQUE constraint and no FOR UPDATE lock. Does this stop a single-packet race?",
            "options": [
                "1) Yes, BEGIN and COMMIT automatically serialize every concurrent query",
                "2) No, under READ COMMITTED two parallel transactions still read COUNT = 0 simultaneously before either commits; add UNIQUE (user_id, coupon_id) or row locking",
                "3) Yes, HTTP/2 processes database transactions one stream at a time",
            ],
            "answer": 1,
            "timer": 6,
        }, [("question", "type"), ("option.0", "reveal"), ("option.1", "reveal"), ("option.2", "reveal"),
            ("timer", "count"), ("answer", "stamp")]),
        el("sql", "SqlTrace", {
            "statements": [
                {"sql": "SELECT COUNT(*) FROM redemptions WHERE user_id = ? AND coupon_id = ?", "state": "COUNT = 0", "tone": "coral"},
                {"sql": "INSERT INTO redemptions (user_id, coupon_id) VALUES (?, ?)", "state": "two parallel transactions", "tone": "coral"},
                {"sql": "add UNIQUE (user_id, coupon_id) or row locking", "state": "COUNT = 0", "tone": "valid"},
            ],
            "peek": "under READ COMMITTED two parallel transactions still read COUNT = 0",
        }, [("stmt.0", "reveal"), ("stmt.1", "stamp"), ("stmt.2", "reveal"), ("peek", "pulse")]),
        el("ev", "EvidenceTable", {
            "title": "OPTION 2",
            "rows": [
                {"observed": "BEGIN and COMMIT", "means": "no UNIQUE constraint", "tone": "bad"},
                {"observed": "READ COMMITTED", "means": "COUNT = 0 simultaneously", "tone": "bad"},
                {"observed": "UNIQUE (user_id, coupon_id)", "means": "or row locking", "tone": "ok"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "under READ COMMITTED two parallel transactions still read COUNT = 0 simultaneously before either commits",
            "tag": "OPTION 2",
            "icon": "\uf00c",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("count", "CounterBoard", {
            "title": "TRANSACTIONS",
            "stats": [
                {"label": "two parallel transactions", "from": 0, "to": 2},
                {"label": "COUNT = 0", "from": 0, "to": 0},
                {"label": "committed", "from": 0, "to": 2},
            ],
        }, [("count.0", "count"), ("count.1", "reveal"), ("count.2", "count")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 2",
            "reason": "under READ COMMITTED two parallel transactions still read COUNT = 0 simultaneously before either commits; add UNIQUE (user_id, coupon_id) or row locking",
            "ok": True,
            "detail": "no UNIQUE constraint and no FOR UPDATE lock",
        }, [("verdict", "stamp"), ("reason", "type"), ("detail", "reveal")]),
        el("card", "AttackCard", {
            "name": "duplicate coupon redemptions",
            "severity": "high",
            "precondition": "no UNIQUE constraint and no FOR UPDATE lock",
            "impact": "two parallel transactions",
        }, [("name", "reveal"), ("severity", "stamp"), ("precondition", "reveal"), ("impact", "reveal")]),
    ],
    "flow": [("quiz", 6), ("sql", 1), ("ev", 1), ("rule", 1), ("count", 1), ("verdict", 1), ("card", 1)],
    "plan_sources": [TOPIC, LAB_SINGLE],
}

# ============================================================================ 16
B16 = {
    "part": 6, "zone": "FULL", "layout": "b16",
    "name": "Recap: collapse the gap in the Dual-Lane State Box",
    "context": "The Dual-Lane State Box · Atomic State Transition · TOCTOU",
    "elements": [
        el("dual", "DualLane", {
            "title": "The Dual-Lane State Box",
            "laneA": {"label": "Request A", "sub": "POST /cart/coupon"},
            "laneB": {"label": "Request B", "sub": "POST /cart"},
            "read": {"label": "1. Read", "sub": "check"},
            "gap": {"label": "no gap", "sub": "fused"},
            "write": {"label": "2. Write", "sub": "commit"},
            "atom": "Atomic State Transition",
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"),
            ("write", "reveal"), ("atom", "stamp")]),
        el("board", "SignoffBoard", {
            "title": "CLOSE THE GAP",
            "rows": [
                {"n": "1", "text": "Separate check and write steps create TOCTOU limit overruns"},
                {"n": "2", "text": "HTTP/2 single-packet sync removes network jitter across 20-30 streams"},
                {"n": "3", "text": "Audit hidden substates across single, multi-endpoint & two-step creation flows"},
                {"n": "4", "text": "Fuse reads and writes with atomic SQL, row locks, UNIQUE constraints & idempotency keys"},
            ],
            "stamp": "Atomic State Transition",
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"), ("stamp", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "The Dual-Lane State Box with Atomic State Transition locked at center",
            "tag": "RECAP",
            "icon": "\uf0e7",
            "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("article", "ArticleCard", {
            "source": "PortSwigger Research",
            "date": "9 August 2023",
            "kicker": "James Kettle",
            "headline": "Smashing the state machine",
            "lines": [
                "HTTP/2 single-packet sync removes network jitter across 20-30 streams",
            ],
        }, ART),
        el("src", "SourceRail", {
            "title": "SOURCES",
            "sources": [
                {"name": "PortSwigger Research", "date": "9 August 2023", "tag": "kettle"},
                {"name": "PortSwigger Academy", "date": "2023", "tag": "labs"},
                {"name": "bitcointalk.org", "date": "March 04, 2014", "tag": "poloniex"},
                {"name": "Sakurity", "date": "May 21, 2015", "tag": "homakov"},
            ],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "reveal"), ("src.3", "reveal")]),
        el("stampc", "StampCard", {"stamp": "TOCTOU limit overruns", "sub": "1. Read 2. Write", "color": "#8CCB9A"},
            [("stamp", "stamp"), ("card", "pulse")]),
        el("count", "CounterBoard", {
            "title": "RECAP",
            "stats": [
                {"label": "labs", "from": 0, "to": 6},
                {"label": "streams", "from": 0, "to": 30},
                {"label": "gap", "from": 1, "to": 0},
            ],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
    ],
    "flow": [("dual", 6), ("board", 5), ("article", 2), ("src", 1), ("rule", 1), ("stampc", 1), ("count", 1)],
    "plan_sources": [SMASH, TOPIC, POLO, STARB, LAB_LIMIT],
}


BLOCKS = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10,
          B11, B12, B13, B14, B15, B16]

# ------------------------------------------------------------------ beat counts


def beat_counts() -> list[int]:
    """Beats per block from the shipped captions (2.02 s target, min 2)."""
    import sys
    from difflib import SequenceMatcher
    sys.path.insert(0, str(HERE / "tools"))
    from stage_plan import parse_script, parse_srt, norm

    parts, blocks = parse_script((HERE / SCRIPT))
    cues = parse_srt(HERE / "captions.srt")
    words = []
    for c in cues:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            words.append((norm(w), w, c["start"] + (i + 0.5) * span / len(ws)))
    dlg, spans, pos = [], [], 0
    for b in blocks:
        dw = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((pos, pos + len(dw), b))
        dlg += dw
        pos += len(dw)
    sm = SequenceMatcher(None, [norm(w) for w in dlg], [w[0] for w in words], autojunk=False)
    d2c = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = bb + off
    out = []
    for d0, d1, _b in spans:
        idx = [d2c[i] for i in range(d0, d1) if i in d2c]
        dur = words[max(idx)][2] + 0.3 - (words[min(idx)][2] - 0.2)
        out.append(max(2, round(dur / 2.02)))
    # quiz blocks carry a 6 s countdown hold: cap their beat count so the
    # verdict/rule run at ~2 s per beat instead of a rapid 0.8 s stutter
    for i, b in enumerate(blocks):
        if any(e["type"] == "QuizCard" for e in BLOCKS[i]["elements"]):
            out[i] = min(out[i], 11)
    return out


SHOT_CYCLE = ["wide", "push-l", "push-r", "top", "drift", "bottom", "push-l", "wide"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep", "count": "pulse"}


def allocate(block: dict, n: int):
    """Reserve one reveal per element, then feed beats in flow order.

    Every staged element must be revealed at least once (the audit gate), and a
    priority element (the quiz card) must keep its full reveal sequence — a
    plain "trim the biggest pool" allocator stripped the quiz's timer/answer
    steps. This one reserves one step per element, then fills the remaining
    beats in flow order up to each element's declared count.
    """
    els = block["elements"]
    steps = {e["id"]: list(e["steps"]) for e in els}
    order = [eid for eid, _ in block["flow"]]
    for e in els:
        if e["id"] not in order:
            order.append(e["id"])
    if n < len(order):
        raise SystemExit(f"{block['name']}: {n} beats for {len(order)} elements")
    flow = dict(block["flow"])
    counts = {eid: max(1, min(flow.get(eid, len(steps[eid])), len(steps[eid]))) for eid in order}
    total = sum(counts.values())
    while total > n:
        cands = [eid for eid in reversed(order) if counts[eid] > 1]
        if not cands:
            raise SystemExit(f"{block['name']}: cannot trim to {n} beats")
        cands[0] and counts.__setitem__(cands[0], counts[cands[0]] - 1)
        total -= 1
    guard = 0
    while total < n:
        moved = False
        for eid in order:
            if total < n and counts[eid] < len(steps[eid]):
                counts[eid] += 1
                total += 1
                moved = True
        guard += 1
        if not moved or guard > 500:
            raise SystemExit(f"{block['name']}: not enough steps for {n} beats")
    seq = []
    for eid in order:
        for st in steps[eid][: counts[eid]]:
            seq.append((eid, st[0], st[1]))
    assert len(seq) == n, (block["name"], len(seq), n)
    return seq


def build_beats(block: dict, n: int) -> list[dict]:
    seq = allocate(block, n)
    all_ids = [e["id"] for e in block["elements"]]
    beats = []
    prev_el = None
    for i, (eid, reveal, kind) in enumerate(seq):
        shot = SHOT_CYCLE[i % len(SHOT_CYCLE)]
        visible = None
        if shot == "macro":
            j = all_ids.index(eid)
            nb = all_ids[(j + 1) % len(all_ids)]
            visible = [eid] if nb == eid else [eid, nb]
        trans = KIND_TRANS.get(kind, "glide")
        if prev_el is not None and eid != prev_el and trans != "sweep":
            trans = "push"
        prev_el = eid
        beats.append({
            "el": eid, "reveal": reveal, "focus": reveal,
            "kind": kind, "shot": shot, "trans": trans,
            **( {"visible": visible} if visible else {}),
        })
    return beats


def main():
    counts = beat_counts()
    plan_blocks = []
    for i, (b, n) in enumerate(zip(BLOCKS, counts)):
        frames = LAYOUTS[b["layout"]]
        if len(frames) != len(b["elements"]):
            raise SystemExit(f"{b['name']}: {len(b['elements'])} elements vs {len(frames)} frames")
        elements = []
        for e, f in zip(b["elements"], frames):
            elements.append({"id": e["id"], "type": e["type"], "frame": f, "data": e["data"]})
        beats = build_beats(b, n)
        seen = set()
        dup = 0
        for bt in beats:
            key = (bt["el"], bt["reveal"])
            if key in seen:
                dup += 1
            seen.add(key)
        if dup:
            raise SystemExit(f"{b['name']}: {dup} duplicate reveals")
        plan_blocks.append({
            "part": b["part"], "zone": b["zone"], "name": b["name"], "layout": b["layout"],
            "context": b.get("context", ""),
            "elements": elements, "beats": beats,
            **( {"plan_sources": b["plan_sources"]} if b.get("plan_sources") else {}),
        })

    plan = {
        "script": SCRIPT,
        "captions": "captions.srt",
        "series": "RACE CONDITIONS EXPLAINED",
        "version": 4,
        "standard": (
            "SCALE: one scene file per beat; 6-10 specialised components staged per block; "
            "every beat reveals NEW material. Stage strings come only from the VISUAL line or "
            "recorded plan_sources."
        ),
        "blocks": plan_blocks,
    }
    out = HERE / "stage-plan-race.json"
    out.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    total_beats = sum(len(b["beats"]) for b in plan_blocks)
    print(f"wrote {out}")
    print(f"blocks={len(plan_blocks)} elements={sum(len(b['elements']) for b in plan_blocks)} beats={total_beats}")
    for i, b in enumerate(plan_blocks, 1):
        types = {e["type"] for e in b["elements"]}
        print(f"  {i:02d} el={len(b['elements'])} beats={len(b['beats']):2d} types={len(types):2d}  {b['name'][:54]}")


if __name__ == "__main__":
    main()
