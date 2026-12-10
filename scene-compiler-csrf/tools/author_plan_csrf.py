#!/usr/bin/env python3
"""Authoring source for stage-plan-csrf.json (scene-compiler v4, SCALE).

Contract (references/scene-compiler.md): one scene file per beat, 6-10 staged
elements per block, every beat reveals NEW material, and every stage string
traces to the block's VISUAL line or to a researched plan_sources record
(facsimiles only — no invented prose, payloads or dates).

    python3 tools/author_plan_csrf.py
"""
from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SCRIPT = "../portswigger-series/scripts/csrf/script.md"

# --------------------------------------------------------------------- layouts


def rows(*spec, top=-430.0, gap=14.0, width=1740.0):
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
    "b01": rows((2, 240), (3, 200), (3, 190)),
    "b02": rows((1, 150), (3, 230), (3, 200), (3, 140)),
    "b03": rows((1, 230), (2, 195), (3, 180)),
    "b04": rows((1, 225), (2, 190), (2, 165), (2, 130)),
    "b05": rows((1, 300), (3, 190), (3, 170)),
    "b06": rows((2, 205), (2, 195), (2, 175), (2, 140), top=-412.0),
    "b07": rows((1, 250), (2, 210), (3, 180)),
    "b08": rows((2, 240), (2, 220), (2, 190)),
    "b09": rows((2, 225), (2, 215), (3, 180)),
    "b10": rows((1, 240), (3, 200), (2, 180)),
    "b11": rows((1, 250), (2, 210), (3, 180)),
    "b12": rows((2, 225), (2, 205), (3, 180)),
    "b13": rows((3, 215), (2, 200), (3, 175)),
    "b14": rows((1, 290), (2, 200), (3, 170)),
    "b15": rows((1, 390), (3, 145), (3, 130)),
    "b16": rows((1, 290), (3, 180), (4, 160)),
    "b17": rows((1, 290), (3, 195), (3, 165)),
}

# ------------------------------------------------------------------- step sets

ART = [("masthead", "stamp"), ("date", "wipe"), ("headline", "reveal"),
       ("line.0", "reveal"), ("line.1", "sweep")]
LAB = [("title", "reveal"), ("difficulty", "stamp"), ("blurb", "reveal"),
       ("creds", "wipe"), ("cta", "snap")]


def el(eid, typ, data, steps):
    return {"id": eid, "type": typ, "data": data, "steps": steps}


# --------------------------------------------------------------------- sources
# All fetched 2026-12-08 (research pass); evidence strings are quoted passages.

ACADEMY = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "What is CSRF (Cross-site request forgery)? Tutorial & Examples",
    "url": "https://portswigger.net/web-security/csrf",
    "date": "fetched 2026-12-08",
    "evidence": [
        "For a CSRF attack to be possible, three key conditions must be in place: A relevant action. Cookie-based session handling. No unpredictable request parameters.",
        "This might be a privileged action (such as modifying permissions for other users) or any action on user-specific data (such as changing the user's own password).",
        "the application relies solely on session cookies to identify the user who has made the requests",
        "Cross-site request forgery (also known as CSRF) is a web security vulnerability that allows an attacker to induce users to perform actions that they do not intend to perform.",
        "For example, this might be to change the email address on their account, to change their password, or to make a funds transfer.",
    ],
}

DJANGO = {
    "publisher": "Django Software Foundation",
    "title": "How to use Django's CSRF protection",
    "url": "https://docs.djangoproject.com/en/5.2/ref/csrf/",
    "date": "fetched 2026-12-08",
    "evidence": [
        "A CSRF cookie that is a random secret value, which other sites will not have access to.",
        "CsrfViewMiddleware sends this cookie with the response whenever django.middleware.csrf.get_token() is called.",
        "For security reasons, the value of the secret is changed each time a user logs in.",
        "A hidden form field with the name csrfmiddlewaretoken, present in all outgoing POST forms.",
        "The CSRF protection is based on the following things",
    ],
}

SAMESITE = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Bypassing SameSite cookie restrictions",
    "url": "https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions",
    "date": "fetched 2026-12-08",
    "evidence": [
        "Since 2021, Chrome applies Lax SameSite restrictions by default if the website that issues the cookie doesn't explicitly set its own restriction level.",
        "In the context of SameSite cookie restrictions, a site is defined as the top-level domain (TLD), usually something like .com or .net, plus one additional level of the domain name. This is often referred to as the TLD+1.",
        "When determining whether a request is same-site or not, the URL scheme is also taken into consideration.",
        "Two URLs are considered to have the same origin if they share the exact same scheme, domain name, and port.",
        "a site encompasses multiple domain names, whereas an origin only includes one",
        "a cross-origin request can still be same-site, but not the other way around",
        "You may come across the term effective top-level domain (eTLD)",
        "Lax: the cookie is sent in cross-site requests that involve a top-level navigation, provided the request uses the GET method",
    ],
}

LAB_NO = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: CSRF vulnerability with no defenses",
    "url": "https://portswigger.net/web-security/csrf/lab-no-defenses",
    "date": "fetched 2026-12-08",
    "evidence": [
        "This lab's email change functionality is vulnerable to CSRF.",
        "To solve the lab, craft some HTML that uses a CSRF attack to change the viewer's email address and upload it to your exploit server.",
        "You can log in to your own account using the following credentials: wiener:peter",
        "Submit the \"Update email\" form, and find the resulting request in your Proxy history.",
        "Generate CSRF PoC. Enable the option to include an auto-submit script",
    ],
}

LAB_METHOD = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: CSRF where token validation depends on request method",
    "url": "https://portswigger.net/web-security/csrf/bypassing-token-validation/lab-token-validation-depends-on-request-method",
    "date": "fetched 2026-12-08",
    "evidence": [
        "It attempts to block CSRF attacks, but only applies defenses to certain types of requests.",
        "Send the request to Burp Repeater and observe that if you change the value of the csrf parameter then the request is rejected",
        "You can log in to your own account using the following credentials: wiener:peter",
    ],
}

LAB_PRESENT = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: CSRF where token validation depends on token being present",
    "url": "https://portswigger.net/web-security/csrf/bypassing-token-validation/lab-token-validation-depends-on-token-being-present",
    "date": "fetched 2026-12-08",
    "evidence": [
        "This lab's email change functionality is vulnerable to CSRF.",
        "Delete the csrf parameter entirely and observe that the request is now accepted",
        "You can log in to your own account using the following credentials: wiener:peter",
    ],
}

LAB_UNBOUND = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: CSRF where token is not tied to user session",
    "url": "https://portswigger.net/web-security/csrf/bypassing-token-validation/lab-token-not-tied-to-user-session",
    "date": "fetched 2026-12-08",
    "evidence": [
        "It uses tokens to try to prevent CSRF attacks, but they aren't integrated into the site's session handling system.",
        "You have two accounts on the application that you can use to help design your attack.",
        "wiener:peter",
        "carlos:montoya",
    ],
}

LAB_CSRFKEY = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: CSRF where token is tied to non-session cookie",
    "url": "https://portswigger.net/web-security/csrf/bypassing-token-validation/lab-token-tied-to-non-session-cookie",
    "date": "fetched 2026-12-08",
    "evidence": [
        "It uses tokens to try to prevent CSRF attacks, but they aren't fully integrated into the site's session handling system.",
        "wiener:peter",
        "carlos:montoya",
    ],
}

LAB_DOUBLE = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: CSRF where token is duplicated in cookie",
    "url": "https://portswigger.net/web-security/csrf/bypassing-token-validation/lab-token-duplicated-in-cookie",
    "date": "fetched 2026-12-08",
    "evidence": [
        "It attempts to use the insecure \"double submit\" CSRF prevention technique.",
        "You can log in to your own account using the following credentials: wiener:peter",
    ],
}

LAB_LAX = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: SameSite Lax bypass via method override",
    "url": "https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions/lab-samesite-lax-bypass-via-method-override",
    "date": "fetched 2026-12-08",
    "evidence": [
        "This lab's change email function is vulnerable to CSRF.",
        "The default SameSite restrictions differ between browsers. As the victim uses Chrome, we recommend also using Chrome",
        "You can log in to your own account using the following credentials: wiener:peter",
    ],
}

LAB_REDIR = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: SameSite Strict bypass via client-side redirect",
    "url": "https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions/lab-samesite-strict-bypass-via-client-side-redirect",
    "date": "fetched 2026-12-08",
    "evidence": [
        "This lab's change email function is vulnerable to CSRF.",
        "You can log in to your own account using the following credentials: wiener:peter",
    ],
}

LAB_SIBLING = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: SameSite Strict bypass via sibling domain",
    "url": "https://portswigger.net/web-security/csrf/bypassing-samesite-restrictions/lab-samesite-strict-bypass-via-sibling-domain",
    "date": "fetched 2026-12-08",
    "evidence": [
        "This lab's live chat feature is vulnerable to cross-site WebSocket hijacking (CSWSH).",
        "use the provided exploit server to perform a CSWSH attack that exfiltrates the victim's chat history to the default Burp Collaborator server",
        "The chat history contains the login credentials in plain text.",
    ],
}

LAB_REFERER = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: CSRF where Referer validation depends on header being present",
    "url": "https://portswigger.net/web-security/csrf/bypassing-referer-based-defenses/lab-referer-validation-depends-on-header-being-present",
    "date": "fetched 2026-12-08",
    "evidence": [
        "It attempts to block cross domain requests but has an insecure fallback.",
        "You can log in to your own account using the following credentials: wiener:peter",
    ],
}

SYMANTEC = {
    "publisher": "Symantec Security Response",
    "title": "Symantec Warns Consumers to Protect Home Broadband Networks from New Attack",
    "author": "Oliver Friedrichs, director, Symantec Security Response",
    "date": "February 15, 2007",
    "url": "https://symantec.com/about/newsroom/press-releases/2007/symantec_0215_01",
    "evidence": [
        "Symantec Security Response in conjunction with the Indiana University School of Informatics has uncovered a significant new security threat.",
        "In this attack, dubbed \"Drive-by Pharming\", consumers may fall victim to pharming by having their home broadband routers reconfigured by a malicious web site.",
        "According to a separate informal study conducted by Indiana University, up to 50 percent of home broadband users are susceptible to this attack.",
        "Drive-by pharming involves the use of JavaScript to change the settings of a user's home broadband router.",
        "malicious JavaScript code is used to change the DNS settings on the user's router",
        "This gives the attacker complete discretion over which web sites the victim visits on the Internet.",
        "most routers come with a well-known default password that a user never changes",
    ],
}

H1_DOD = {
    "publisher": "HackerOne",
    "title": "Report #410099 - Account takeover due to CSRF in \"Account details\" option",
    "author": "mik317",
    "date": "September 15, 2018",
    "url": "https://hackerone.com/reports/410099",
    "evidence": [
        "U.S. Dept Of Defense",
        "The CSRF issue allows me to modify the datas of every victim that is targeted using the CSRF file, and leading to account takeover simply setting my email as email of the victim",
        "Recheck the infos: now the email is different",
        "Go on the login, and request the Forgot password option, inserting the email used for replace the one of the victim",
        "You obtain a link for reset the password",
        "Suggested Mitigation/Remediation Actions Use captchas and CSRF-tokens",
    ],
}

H1_TIKTOK = {
    "publisher": "HackerOne",
    "title": "Report #1253462 - CSRF Account Takeover",
    "author": "s3c",
    "date": "July 29, 2021",
    "url": "https://hackerone.com/reports/1253462",
    "evidence": [
        "TikTok",
        "A Cross-Site Request Forgery (CSRF) vulnerability was found on a TikTok endpoint which could have resulted in a full account takeover.",
        "We thank @s3c for reporting this to our team and confirming its resolution.",
        "medium (6.8)",
        "This report has been disclosed.",
    ],
}

CORGEA = {
    "publisher": "Corgea Research",
    "title": "Idunno.AntiCsrf deserialization flaw exploited, no patch coming",
    "author": "Corgea Research",
    "date": "November 24, 2026",
    "url": "https://corgea.com/research/cve-2026-131914-idunno-anticsrf-objectstateformatter-deserialization-exploited-november-2026",
    "evidence": [
        "Idunno.AntiCsrf, a 2008 CodePlex HTTP module that adds double-submit CSRF protection to ASP.NET WebForms, deserializes its CSRF form field with an unkeyed ObjectStateFormatter before it checks anything.",
        "Mandiant found it while responding to an intrusion, says it has seen exploitation in the wild, and published CVE-2026-131914 (CVSS 4.0 9.3) on 18 November 2026.",
        "The project has been dead since December 2008, so there will be no fix: remove the module and rotate the secrets in Web.config.",
        "CISA added CVE-2026-131914 to the Known Exploited Vulnerabilities catalog on 24 November",
        "CWE-502",
    ],
}

# ms-python style alias used by later blocks
CORG = CORGEA

# ============================================================================ 01
B01 = {
    "part": 1, "zone": "FULL", "layout": "b01",
    "name": "Cold open: changing wiener's email from an attacker's page",
    "context": "PortSwigger · CSRF vulnerability with no defenses · wiener · attacker@evil.net",
    "elements": [
        el("lab", "LabCard", {
            "title": "CSRF vulnerability with no defenses",
            "difficulty": "APPRENTICE",
            "blurb": "This lab's email change functionality is vulnerable to CSRF.",
            "creds": "wiener:peter",
            "cta": "Update email",
            "publisher": "PortSwigger",
        }, LAB),
        el("acct", "BrowserPage", {
            "url": "https://LAB-ID.web-security-academy.net/my-account",
            "title": "My Account",
            "lines": ["Signed in as: wiener"],
            "status": "APPRENTICE",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal")]),
        el("explo", "CodePanel", {
            "title": "exploit",
            "language": "HTML",
            "lines": [
                '<form method="POST" action="https://LAB-ID.web-security-academy.net/my-account/change-email">',
                '<input type="hidden" name="email" value="attacker@evil.net">',
                '<script>document.forms[0].submit();</script>',
            ],
            "footer": "https://EXPLOIT-SERVER.net/exploit",
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("code", "reveal")]),
        el("fire", "CsrfFrame", {
            "title": "AUTO SUBMIT",
            "target": "https://LAB-ID.web-security-academy.net/my-account/change-email",
            "iframe": "https://EXPLOIT-SERVER.net/exploit",
            "state": "document.forms[0].submit()",
            "result": "Your email has been changed to attacker@evil.net",
        }, [("target", "reveal"), ("iframe", "reveal"), ("state", "stamp"), ("result", "wipe")]),
        el("hist", "HttpHistory", {
            "caption": "PROXY · HTTP HISTORY",
            "rows": [
                {"method": "POST", "path": "/my-account/change-email", "status": "302", "note": "session cookie"},
                {"method": "GET", "path": "/my-account", "status": "200", "note": "Signed in as: wiener"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("reset", "BrowserPage", {
            "url": "https://LAB-ID.web-security-academy.net",
            "title": "Forgot password",
            "lines": ["Email sent"],
            "status": "200",
        }, [("title", "reveal"), ("line.0", "reveal"), ("url", "wipe")]),
        el("stamp", "StampCard", {
            "stamp": "EMAIL CHANGED",
            "sub": "attacker@evil.net",
        }, [("stamp", "stamp"), ("card", "snap")]),
        el("actors", "ActorGraph", {
            "title": "WHO ASKS",
            "actors": [
                {"id": "wiener", "label": "wiener", "tone": "mint"},
                {"id": "page", "label": "attacker page", "tone": "coral"},
                {"id": "blog", "label": "My Account", "tone": "amber"},
            ],
            "edges": [
                {"from": "wiener", "to": "blog", "label": "Signed in as: wiener"},
                {"from": "page", "to": "blog", "label": "POST /my-account/change-email", "flag": True},
            ],
        }, [("actor.0", "reveal"), ("actor.1", "reveal"), ("actor.2", "slide"),
            ("edge.0", "reveal"), ("edge.1", "stamp")]),
    ],
    "flow": [("lab", 3), ("acct", 3), ("explo", 4), ("fire", 4), ("hist", 2), ("stamp", 2), ("reset", 2), ("actors", 3)],
    "plan_sources": [LAB_NO, ACADEMY],
}

# ============================================================================ 02
B02 = {
    "part": 1, "zone": "FULL", "layout": "b02",
    "name": "Real-world impact: drive-by pharming, a DoD report, and an anti-CSRF library",
    "context": "Symantec · February 15, 2007 · HackerOne #410099 · #1253462 · CVE-2026-131914 · CISA KEV",
    "elements": [
        el("tl", "TimelineBand", {
            "caption": "DISCLOSURE TIMELINE",
            "events": [
                {"date": "February 15, 2007", "label": "Symantec Security Response", "sub": "Drive-by Pharming"},
                {"date": "September 15, 2018", "label": "HackerOne #410099", "sub": "U.S. Dept Of Defense"},
                {"date": "November 24, 2026", "label": "CVE-2026-131914", "sub": "CISA KEV"},
            ],
        }, [("card.0", "reveal"), ("card.1", "reveal"), ("card.2", "reveal")]),
        el("sym", "ArticleCard", {
            "source": "Symantec Security Response",
            "date": "February 15, 2007",
            "kicker": "Drive-by Pharming",
            "headline": "Symantec Warns Consumers to Protect Home Broadband Networks from New Attack",
            "lines": [
                "malicious JavaScript code is used to change the DNS settings on the user's router",
                "up to 50 percent of home broadband users are susceptible",
            ],
        }, ART),
        el("pharm", "PharmChain", {
            "title": "DRIVE-BY PHARMING",
            "hops": [
                {"label": "malicious page"},
                {"label": "router admin panel", "sub": "DNS settings"},
                {"label": "attacker DNS"},
            ],
            "quote": "malicious JavaScript code is used to change the DNS settings on the user's router",
            "quoteBy": "Symantec Security Response · Indiana University",
        }, [("hop.0", "reveal"), ("hop.1", "slide"), ("hop.2", "stamp"), ("quote", "wipe"), ("by", "reveal")]),
        el("dod", "ArticleCard", {
            "source": "U.S. Dept Of Defense",
            "date": "September 15, 2018",
            "kicker": "HackerOne #410099",
            "headline": "Account takeover due to CSRF in \"Account details\"",
            "lines": ["mik317", "the email is different"],
        }, ART),
        el("tik", "ArticleCard", {
            "source": "HackerOne",
            "date": "July 29, 2021",
            "kicker": "#1253462 · s3c",
            "headline": "CSRF Account Takeover",
            "lines": [
                "A Cross-Site Request Forgery (CSRF) vulnerability was found on a TikTok endpoint",
                "could have resulted in a full account takeover",
            ],
        }, ART),
        el("kev", "VendorNotice", {
            "vendor": "Corgea Research",
            "title": "CVE-2026-131914",
            "date": "November 24, 2026",
            "lines": [
                "Idunno.AntiCsrf",
                "CVSS 4.0 9.3",
                "CISA KEV",
                "new ObjectStateFormatter().Deserialize()",
                "project dead since December 2008",
            ],
        }, [("title", "reveal"), ("date", "wipe"), ("line.0", "reveal"), ("line.1", "stamp"),
            ("line.2", "snap"), ("line.3", "type"), ("line.4", "reveal")]),
        el("fix", "AttackCard", {
            "name": "Idunno.AntiCsrf",
            "severity": "critical",
            "precondition": "CISA KEV",
            "impact": "new ObjectStateFormatter().Deserialize()",
        }, [("name", "reveal"), ("severity", "stamp"), ("precondition", "snap"), ("impact", "type")]),
        el("src", "SourceRail", {
            "title": "SOURCES",
            "sources": [
                {"name": "Symantec Security Response", "date": "February 15, 2007", "tag": "2007"},
                {"name": "HackerOne #410099", "date": "September 15, 2018", "tag": "2018"},
                {"name": "Corgea Research", "date": "November 24, 2026", "tag": "2026"},
            ],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "reveal")]),
        el("quote", "ResearchQuote", {
            "kicker": "Indiana University study",
            "quote": "up to 50 percent of home broadband users are susceptible to this attack",
            "attribution": "Symantec Security Response · February 15, 2007",
            "source": "Drive-by Pharming",
        }, [("quote", "wipe"), ("attribution", "reveal")]),
        el("meter", "ImpactMeter", {
            "title": "EXPOSURE",
            "bars": [
                {"label": "home broadband users", "value": 50, "display": "50%", "note": "susceptible"},
                {"label": "CISA KEV", "value": 100, "display": "1 CVE", "note": "exploited"},
            ],
        }, [("bar.0", "count"), ("bar.1", "stamp")]),
    ],
    "flow": [("tl", 3), ("sym", 5), ("pharm", 5), ("dod", 4), ("tik", 4), ("kev", 5), ("fix", 4), ("quote", 2), ("meter", 2), ("src", 3)],
    "plan_sources": [SYMANTEC, H1_DOD, H1_TIKTOK, CORGEA],
}

# ============================================================================ 03
B03 = {
    "part": 1, "zone": "L/R SPLIT", "layout": "b03",
    "name": "Building The Ambient Authority Loop and the mail clerk",
    "context": "The Ambient Authority Loop · wax seal · POST /my-account/change-email",
    "elements": [
        el("loop", "AmbientLoop", {
            "title": "THE AMBIENT AUTHORITY LOOP",
            "nodes": [
                "Victim session cookie", "Attacker page", "Auto-submitted request",
                "Browser attaches cookie", "Server trusts it", "State change",
            ],
        }, [("node.0", "reveal"), ("node.1", "reveal"), ("node.2", "reveal"),
            ("node.3", "reveal"), ("node.4", "reveal"), ("node.5", "reveal"), ("band", "sweep")]),
        el("clerk", "SealClerk", {
            "title": "THE MAIL CLERK",
            "seal": "wax seal",
            "caption": "seal travels, author does not",
            "notes": ["a clerk stamping a wax seal", "on every outgoing envelope"],
        }, [("envelope", "reveal"), ("seal", "stamp"), ("note.0", "type"), ("note.1", "type"), ("caption", "wipe")]),
        el("log", "ProxyTimeline", {
            "caption": "TARGET LOG",
            "events": [
                {"t": "1", "method": "POST", "path": "/my-account/change-email", "status": "302", "flag": "Cookie: ***"},
                {"t": "2", "method": "POST", "path": "/my-account", "status": "200", "flag": "email=attacker@evil.net"},
            ],
        }, [("event.0", "reveal"), ("event.1", "reveal")]),
        el("cond", "StepLadder", {
            "title": "THREE INGREDIENTS",
            "steps": [
                {"n": "1", "label": "A relevant action", "sub": "changing an email"},
                {"n": "2", "label": "Cookie-based session handling", "sub": "Cookie: ***"},
                {"n": "3", "label": "No unpredictable request parameters", "sub": "no value the attacker cannot guess"},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "slide")]),
        el("rule", "RuleBanner", {
            "text": "cookie the browser attaches",
            "tag": "ambient authority",
            "source": "PortSwigger",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("exch", "BrowserExchange", {
            "url": "POST /my-account/change-email",
            "method": "POST",
            "path": "/my-account/change-email",
            "request": ["email=attacker@evil.net"],
            "status": "302",
            "response": ["Cookie: ***"],
        }, [("url", "wipe"), ("request.0", "reveal"), ("response.0", "stamp")]),
    ],
    "flow": [("loop", 6), ("clerk", 5), ("log", 2), ("cond", 3), ("exch", 4), ("rule", 2)],
    "plan_sources": [SAMESITE, ACADEMY],
}

# ============================================================================ 04
B04 = {
    "part": 1, "zone": "LOWER THIRD", "layout": "b04",
    "name": "The three conditions, in order",
    "context": "1. A relevant action · 2. Cookie-based session handling · 3. No unpredictable request parameters",
    "elements": [
        el("loop", "AmbientLoop", {
            "title": "THE AMBIENT AUTHORITY LOOP",
            "nodes": [
                "Victim session cookie", "Attacker page", "Auto-submitted request",
                "Browser attaches cookie", "Server trusts it", "State change",
            ],
            "highlight": 3,
        }, [("node.3", "pulse"), ("band", "sweep")]),
        el("cond", "StepLadder", {
            "title": "IN ORDER",
            "steps": [
                {"n": "1", "label": "A relevant action"},
                {"n": "2", "label": "Cookie-based session handling"},
                {"n": "3", "label": "No unpredictable request parameters"},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "stamp")]),
        el("count", "CounterBoard", {
            "title": "CONDITIONS",
            "stats": [{"label": "conditions", "from": 0, "to": 3, "note": "all three"}],
        }, [("count.0", "count")]),
        el("gate", "GateSimulator", {
            "title": "UNPREDICTABLE PARAMETER",
            "gate": "note and seal",
            "lanes": [
                {"name": "a relevant action", "detail": "changing an email", "verdict": "ALLOW"},
                {"name": "cookie session handling", "detail": "Cookie: ***", "verdict": "ALLOW"},
                {"name": "no unpredictable parameters", "detail": "a value the attacker cannot guess", "verdict": "DENY"},
            ],
        }, [("lane.0", "reveal"), ("lane.1", "reveal"), ("lane.2", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "Ambient authority: the browser sends the cookie, not the user",
            "tag": "lower third",
            "source": "PortSwigger",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("seal", "SealClerk", {
            "title": "THE NOTE AND THE SEAL",
            "seal": "wax seal",
            "caption": "seal travels, author does not",
            "notes": ["the browser sends the cookie", "not the user"],
        }, [("seal", "stamp"), ("note.0", "type"), ("note.1", "type"), ("caption", "wipe")]),
        el("meter", "ImpactMeter", {
            "title": "THREE CONDITIONS",
            "bars": [
                {"label": "A relevant action", "value": 100, "display": "1"},
                {"label": "Cookie-based session handling", "value": 100, "display": "2"},
                {"label": "No unpredictable request parameters", "value": 34, "display": "3"},
            ],
        }, [("bar.0", "reveal"), ("bar.1", "reveal"), ("bar.2", "count")]),
    ],
    "flow": [("loop", 2), ("cond", 3), ("count", 1), ("meter", 3), ("gate", 3), ("seal", 4), ("rule", 2)],
    "plan_sources": [ACADEMY],
}

# ============================================================================ 05
B05 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b05",
    "name": "Same-site is not same-origin",
    "context": "site = TLD + 1 · example.com · app.example.com · intranet.example.com",
    "elements": [
        el("scope", "SiteScope", {
            "title": "SAME-SITE IS NOT SAME-ORIGIN",
            "rows": [
                {"pair": "https://example.com -> https://example.com", "site": "yes", "origin": "yes"},
                {"pair": "https://app.example.com -> https://intranet.example.com", "site": "yes", "origin": "no"},
                {"pair": "https://example.com -> https://example.com:8080", "site": "yes", "origin": "no"},
                {"pair": "https://example.com -> http://example.com", "site": "no", "origin": "no"},
                {"pair": "https://example.com -> https://example.co.uk", "site": "no", "origin": "eTLD mismatch"},
            ],
            "note": "site = TLD + 1",
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"),
            ("row.4", "stamp"), ("note", "wipe")]),
        el("loop", "AmbientLoop", {
            "title": "THE AMBIENT AUTHORITY LOOP",
            "nodes": [
                "Victim session cookie", "Attacker page", "Auto-submitted request",
                "Browser attaches cookie", "Server trusts it", "State change",
            ],
            "highlight": 3,
        }, [("node.1", "reveal"), ("node.3", "pulse")]),
        el("jar", "CookieJar", {
            "title": "COOKIE JAR",
            "cookies": [{"name": "session", "value": "Set-Cookie: ***", "flags": "same-site: yes"}],
        }, [("cookie.0", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "a sibling subdomain",
            "tag": "same site",
            "source": "PortSwigger",
        }, [("text", "wipe")]),
        el("insp", "UrlInspector", {
            "title": "THE SITE",
            "url": "https://intranet.example.com",
            "parts": [
                {"label": "scheme", "value": "https"},
                {"label": "site", "value": "example.com", "flag": True},
                {"label": "subdomain", "value": "intranet"},
            ],
        }, [("url", "wipe"), ("part.0", "reveal"), ("part.1", "stamp"), ("part.2", "reveal")]),
        el("tbl", "StatusTable", {
            "caption": "ORIGIN BREAKS",
            "rows": [
                {"method": "PORT", "path": "https://example.com:8080", "status": "origin no", "note": "site yes"},
                {"method": "SCHEME", "path": "http://example.com", "status": "origin no", "note": "site no"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("cmp", "DiffPanel", {
            "title": "SCOPE",
            "left": {"label": "site", "lines": ["example.com", "multiple domain names"]},
            "right": {"label": "origin", "lines": ["intranet.example.com", "scheme + port"]},
        }, [("l.0", "reveal"), ("r.0", "reveal"), ("l.1", "reveal"), ("r.1", "reveal")]),
    ],
    "flow": [("scope", 6), ("loop", 2), ("jar", 1), ("insp", 4), ("tbl", 2), ("cmp", 4), ("rule", 1)],
    "plan_sources": [SAMESITE],
}

# ============================================================================ 06
B06 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b06",
    "name": "Walkthrough: CSRF vulnerability with no defenses",
    "context": "Lab: CSRF vulnerability with no defenses · wiener:peter · LAB SOLVED",
    "elements": [
        el("lab", "LabCard", {
            "title": "CSRF vulnerability with no defenses",
            "difficulty": "APPRENTICE",
            "blurb": "This lab's email change functionality is vulnerable to CSRF.",
            "creds": "wiener:peter",
            "cta": "LAB SOLVED",
            "publisher": "PortSwigger",
        }, LAB),
        el("hist", "HttpHistory", {
            "caption": "PROXY · HTTP HISTORY",
            "rows": [
                {"method": "POST", "path": "/my-account/change-email", "status": "302", "note": "session cookie, one body field"},
                {"method": "GET", "path": "/my-account", "status": "200", "note": "Signed in as: wiener"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("req", "RequestEditor", {
            "title": "CHANGE EMAIL",
            "method": "POST",
            "path": "/my-account/change-email",
            "lines": ["Cookie: ***", "Content-Type: application/x-www-form-urlencoded", "email=wiener@normal-user.net"],
            "edit": {"at": 2, "label": "email=attacker@evil.net"},
            "footer": "one body field",
        }, [("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "reveal"), ("edit", "stamp")]),
        el("exploit", "CodePanel", {
            "title": "exploit server",
            "language": "HTML",
            "lines": [
                '<form method="POST" action="/my-account/change-email">',
                '<input type="hidden" name="email" value="attacker@evil.net">',
                '<script>document.forms[0].submit();</script>',
            ],
            "footer": "auto-submitting form",
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("frame", "CsrfFrame", {
            "title": "DELIVER TO VICTIM",
            "target": "/my-account/change-email",
            "iframe": "exploit server",
            "state": "the cookie rides along",
            "result": "LAB SOLVED",
        }, [("target", "reveal"), ("iframe", "reveal"), ("state", "type"), ("result", "stamp")]),
        el("stamp", "StampCard", {
            "stamp": "LAB SOLVED",
            "sub": "email=attacker@evil.net",
        }, [("stamp", "stamp"), ("card", "snap")]),
        el("probes", "ProbeTable", {
            "title": "TWO REQUESTS",
            "probes": [
                {"probe": "/my-account/change-email", "code": "POST", "note": "session cookie, one body field"},
                {"probe": "/my-account", "code": "GET", "note": "Signed in as: wiener"},
            ],
            "footer": "LAB SOLVED",
        }, [("probe.0", "sweep"), ("probe.1", "sweep")]),
        el("payload", "PayloadEditor", {
            "title": "THE EXPLOIT",
            "variants": [
                {"text": '<script>document.forms[0].submit();</script>', "note": "auto-submitting form", "flag": True},
                {"text": "email=attacker@evil.net", "note": "one body field"},
            ],
        }, [("variant.0", "stamp"), ("variant.1", "reveal")]),
    ],
    "flow": [("lab", 5), ("hist", 2), ("req", 4), ("exploit", 3), ("frame", 4), ("stamp", 2), ("payload", 2), ("probes", 2)],
    "plan_sources": [LAB_NO],
}

# ============================================================================ 07  QUIZ 1
B07 = {
    "part": 2, "zone": "QUIZ CARD", "layout": "b07",
    "name": "Quiz 1: method-dependent token, Lax default",
    "context": "per-session CSRF token · POST only · SameSite Lax · GET navigation",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · METHOD DEPENDENT TOKEN",
            "question": "An app verifies a per-session CSRF token, but only when the request method is POST. Its session cookie has no SameSite attribute, so Chrome applies its default. Which change lets an attacker forge the request?",
            "options": [
                "1) Switch to a cross-site top-level GET navigation, where the token check never runs",
                "2) Delete the csrf parameter and hope validation is skipped",
                "3) Forge a random token that looks like the real one",
            ],
            "answer": 0,
            "timer": 6,
        }, [("question", "type"), ("option.0", "reveal"), ("option.1", "reveal"),
            ("option.2", "reveal"), ("timer", "count"), ("answer", "snap")]),
        el("rule", "RuleBanner", {
            "text": "Lax still sends the cookie on a top-level GET navigation",
            "tag": "the default",
            "source": "PortSwigger",
        }, [("text", "wipe")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 1",
            "reason": "the token check never runs on a GET",
            "ok": True,
            "detail": "Lax still sends the cookie",
        }, [("verdict", "stamp"), ("reason", "reveal"), ("detail", "reveal")]),
        el("gate", "GateSimulator", {
            "title": "WHICH ROUTE",
            "gate": "token check",
            "lanes": [
                {"name": "POST", "detail": "csrf=TOKEN", "verdict": "DENY"},
                {"name": "top-level GET", "detail": "no token", "verdict": "ALLOW"},
            ],
        }, [("lane.0", "reveal"), ("lane.1", "stamp")]),
        el("jar", "CookieJar", {
            "title": "COOKIE",
            "cookies": [{"name": "session", "value": "Set-Cookie: ***", "flags": "Lax by default"}],
        }, [("cookie.0", "reveal")]),
        el("bind", "BindCheck", {
            "title": "WHAT THE APP CHECKS",
            "code": ["token check on POST", "no SameSite attribute", "Chrome applies Lax"],
            "unbound": "a top-level GET navigation",
            "bound": "the token check never runs",
        }, [("code.0", "type"), ("code.1", "type"), ("code.2", "type"), ("bound", "stamp")]),
    ],
    "flow": [("quiz", 6), ("rule", 1), ("verdict", 3), ("gate", 2), ("jar", 1), ("bind", 4)],
    "plan_sources": [SAMESITE, ACADEMY],
}

# ============================================================================ 08
B08 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b08",
    "name": "Conditional validation: method and presence",
    "context": "token validation depends on request method · on token being present · request accepted",
    "elements": [
        el("lcard", "LabCard", {
            "title": "CSRF where token validation depends on request method",
            "difficulty": "PRACTITIONER",
            "blurb": "only applies defenses to certain types of requests",
            "creds": "wiener:peter",
            "cta": "request accepted",
            "publisher": "PortSwigger",
        }, LAB),
        el("rcard", "LabCard", {
            "title": "CSRF where token validation depends on token being present",
            "difficulty": "PRACTITIONER",
            "blurb": "This lab's email change functionality is vulnerable to CSRF.",
            "creds": "wiener:peter",
            "cta": "request accepted",
            "publisher": "PortSwigger",
        }, LAB),
        el("req", "RequestEditor", {
            "title": "METHOD SWAP",
            "method": "POST",
            "path": "/my-account/change-email",
            "lines": ["csrf=TOKEN", "email=attacker@evil.net"],
            "edit": {"at": 0, "label": "GET /my-account/change-email?email=attacker@evil.net"},
            "footer": "Change request method",
        }, [("line.0", "reveal"), ("line.1", "reveal"), ("edit", "stamp")]),
        el("diff", "DiffPanel", {
            "title": "TWO SHAPES",
            "left": {"label": "method", "lines": ["POST /my-account/change-email", "csrf=TOKEN"]},
            "right": {"label": "present", "lines": ["email=attacker@evil.net", "csrf parameter struck out"]},
        }, [("l.0", "reveal"), ("r.0", "reveal"), ("l.1", "reveal"), ("r.1", "stamp")]),
        el("resp", "ResponsePanel", {
            "title": "RESPONSE",
            "status": "request accepted",
            "lines": ["csrf no longer verified", "email=attacker@evil.net"],
        }, [("status", "stamp"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "SAME MISTAKE",
            "rows": [
                {"observed": "POST only", "means": "GET has no token check", "tone": "bad"},
                {"observed": "parameter present", "means": "request accepted", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
    ],
    "flow": [("lcard", 4), ("req", 3), ("diff", 4), ("resp", 3), ("rcard", 4), ("ev", 2)],
    "plan_sources": [LAB_METHOD, LAB_PRESENT],
}

# ============================================================================ 09
B09 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b09",
    "name": "Unbound tokens and the csrfKey cookie",
    "context": "not tied to user session · csrfKey · Set-Cookie · %0d%0a",
    "elements": [
        el("sess", "SessionTable", {
            "title": "TWO ACCOUNTS",
            "rows": [
                {"sid": "wiener:peter", "user": "csrf=TOKEN-A", "note": "accepted"},
                {"sid": "carlos:montoya", "user": "csrf=TOKEN-A", "note": "accepted"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("lcard", "LabCard", {
            "title": "CSRF where token is not tied to user session",
            "difficulty": "PRACTITIONER",
            "blurb": "tokens aren't integrated into the site's session handling system",
            "creds": "wiener:peter",
            "cta": "accepted",
            "publisher": "PortSwigger",
        }, LAB),
        el("lineage", "CookieLineage", {
            "title": "THE csrfKey COOKIE",
            "steps": [
                {"label": "cookie jar", "value": "session · csrfKey"},
                {"label": "search box reflects input", "value": "/?search=test%0d%0aSet-Cookie:***", "flag": True},
                {"label": "request", "value": "csrf=TOKEN-A&email=attacker@evil.net"},
                {"label": "delivery tag", "value": '<img src="https://LAB-ID..." onerror="document.forms[0].submit()">'},
            ],
            "footer": '<img src="https://LAB-ID..." onerror="document.forms[0].submit()">',
        }, [("step.0", "reveal"), ("step.1", "stamp"), ("step.2", "reveal"), ("step.3", "type"), ("footer", "wipe")]),
        el("rlab", "LabCard", {
            "title": "CSRF where token is tied to non-session cookie",
            "difficulty": "PRACTITIONER",
            "blurb": "tokens aren't fully integrated into the site's session handling system",
            "creds": "carlos:montoya",
            "cta": "accepted",
            "publisher": "PortSwigger",
        }, LAB),
        el("ev", "EvidenceTable", {
            "title": "BINDING",
            "rows": [
                {"observed": "csrf=TOKEN-A", "means": "accepted", "tone": "bad"},
                {"observed": "?search=test%0d%0aSet-Cookie:***", "means": "Set-Cookie", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "a token that is valid but not tied to the session",
            "tag": "binding",
            "source": "PortSwigger",
        }, [("text", "wipe")]),
        el("claims", "ClaimTable", {
            "title": "TWO CLAIMS",
            "rows": [
                {"claim": "token tied to session", "value": "no", "trust": "bad"},
                {"claim": "csrfKey", "value": "non-session cookie", "trust": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
    ],
    "flow": [("sess", 2), ("lcard", 4), ("claims", 2), ("lineage", 5), ("rlab", 4), ("ev", 2), ("rule", 1)],
    "plan_sources": [LAB_UNBOUND, LAB_CSRFKEY],
}

# ============================================================================ 10
B10 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b10",
    "name": "Double submit, and why duplicated values prove nothing",
    "context": "token duplicated in cookie · csrf=fake · body.csrf === cookie.csrf",
    "elements": [
        el("bind", "BindCheck", {
            "title": "DOUBLE SUBMIT",
            "code": ["csrf=fake", "if (body.csrf === cookie.csrf) allow;", "cookie is the token"],
            "unbound": "csrf=fake",
            "bound": "the cookie is the token",
        }, [("code.0", "type"), ("code.1", "type"), ("unbound", "reveal"), ("bound", "stamp")]),
        el("jar", "CookieJar", {
            "title": "COOKIE JAR",
            "cookies": [{"name": "csrf", "value": "fake", "flags": "csrf=fake"}],
        }, [("cookie.0", "reveal")]),
        el("lineage", "CookieLineage", {
            "title": "SAME INJECTION ROUTE",
            "steps": [
                {"label": "search parameter", "value": "/?search=test%0d%0aSet-Cookie:***", "flag": True},
                {"label": "body", "value": "csrf=fake"},
                {"label": "cookie", "value": "csrf=fake"},
                {"label": "comparison", "value": "if (body.csrf === cookie.csrf) allow;", "flag": True},
            ],
            "footer": '<img src="..." onerror="document.forms[0].submit();">',
        }, [("step.0", "stamp"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "snap"), ("footer", "wipe")]),
        el("lab", "LabCard", {
            "title": "CSRF where token is duplicated in cookie",
            "difficulty": "PRACTITIONER",
            "blurb": "attempts to use the insecure \"double submit\" CSRF prevention technique",
            "creds": "wiener:peter",
            "cta": "request accepted",
            "publisher": "PortSwigger",
        }, LAB),
        el("peel", "PeelCard", {
            "title": "DOUBLE SUBMIT",
            "surface": "a comparison",
            "under": "the cookie is the token",
            "underLabel": "the cookie is the token",
        }, [("surface", "reveal"), ("under", "peel")]),
        el("rule", "RuleBanner", {
            "text": "double submit: the cookie is the token",
            "tag": "side note",
            "source": "PortSwigger",
        }, [("text", "wipe")]),
    ],
    "flow": [("bind", 4), ("jar", 1), ("lineage", 5), ("lab", 4), ("peel", 2), ("rule", 1)],
    "plan_sources": [LAB_DOUBLE, LAB_CSRFKEY],
}

# ============================================================================ 11
B11 = {
    "part": 3, "zone": "LOWER THIRD", "layout": "b11",
    "name": "Random is not the same as bound",
    "context": "Server trusts it · Unpredictable · Bound · one session",
    "elements": [
        el("loop", "AmbientLoop", {
            "title": "THE AMBIENT AUTHORITY LOOP",
            "nodes": [
                "Victim session cookie", "Attacker page", "Auto-submitted request",
                "Browser attaches cookie", "Server trusts it", "State change",
            ],
            "highlight": 4,
        }, [("node.4", "pulse"), ("band", "sweep")]),
        el("lanes", "FlowLanes", {
            "left": {"title": "Unpredictable", "tone": "amber", "lines": ["attacker cannot guess it"]},
            "right": {"title": "Bound", "tone": "mint", "lines": ["valid for exactly one session"]},
        }, [("left.0", "reveal"), ("right.0", "reveal")]),
        el("count", "CounterBoard", {
            "title": "ALL THREE",
            "stats": [{"label": "random", "from": 0, "to": 1}, {"label": "single use", "from": 0, "to": 1},
                      {"label": "bound", "from": 0, "to": 1}],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "A token fails if it is guessable, reusable across sessions, or validated only sometimes",
            "tag": "lower third",
        }, [("text", "wipe")]),
        el("ev", "EvidenceTable", {
            "title": "EVERY LAB SO FAR",
            "rows": [
                {"observed": "random", "means": "attacker cannot guess it", "tone": "bad"},
                {"observed": "bound", "means": "valid for exactly one session", "tone": "ok"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("gate", "GateSimulator", {
            "title": "THE CHECK",
            "gate": "Server trusts it",
            "lanes": [
                {"name": "Unpredictable", "detail": "attacker cannot guess it", "verdict": "ALLOW"},
                {"name": "Bound", "detail": "valid for exactly one session", "verdict": "ALLOW"},
                {"name": "validated only sometimes", "detail": "the check is decoration", "verdict": "DENY"},
            ],
        }, [("lane.0", "reveal"), ("lane.1", "reveal"), ("lane.2", "stamp")]),
    ],
    "flow": [("loop", 2), ("lanes", 2), ("count", 3), ("rule", 1), ("ev", 2), ("gate", 3)],
    "plan_sources": [ACADEMY],
}

# ============================================================================ 12
B12 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b12",
    "name": "Lax by default, and the _method override",
    "context": "Lax by default since 2021 · _method=POST · routed as a write",
    "elements": [
        el("jar", "CookieJar", {
            "title": "SET-COOKIE",
            "cookies": [{"name": "session", "value": "Set-Cookie: ***", "flags": "no attribute"}],
        }, [("cookie.0", "reveal")]),
        el("insp", "HeaderInspector", {
            "title": "THE DEFAULT",
            "pairs": [
                {"k": "SameSite", "v": "Lax by default since 2021"},
                {"k": "method", "v": "GET"},
                {"k": "navigation", "v": "top-level navigation"},
            ],
            "footer": "Chrome",
        }, [("pair.0", "stamp"), ("pair.1", "reveal"), ("pair.2", "reveal")]),
        el("req", "RequestEditor", {
            "title": "METHOD OVERRIDE",
            "method": "GET",
            "path": "/my-account/change-email",
            "lines": [
                "email=pwned@web-security-academy.net",
                "_method=POST",
                "Cookie: ***",
            ],
            "edit": {"at": 1, "label": "_method=POST -> routed as a write"},
            "footer": "one link, one click",
        }, [("line.0", "reveal"), ("line.1", "stamp"), ("line.2", "reveal"), ("edit", "snap")]),
        el("route", "RouteScene", {
            "passes": [
                {"n": "GET", "title": "plain GET", "sub": "endpoint rejects"},
                {"n": "_method=POST", "title": "routed as a write", "sub": "email changed"},
            ],
            "checkpoints": [{"label": "framework", "sub": "honours the override"}],
        }, [("pass.0", "reveal"), ("check.0", "reveal"), ("pass.1", "stamp")]),
        el("code", "CodePanel", {
            "title": "exploit",
            "language": "JS",
            "lines": [
                'document.location = "https://LAB-ID.../my-account/change-email"',
                '+ "?email=pwned@web-security-academy.net&_method=POST"',
            ],
            "footer": "document.location",
        }, [("line.0", "type"), ("line.1", "type")]),
        el("lab", "LabCard", {
            "title": "SameSite Lax bypass via method override",
            "difficulty": "PRACTITIONER",
            "blurb": "This lab's change email function is vulnerable to CSRF.",
            "creds": "wiener:peter",
            "cta": "email changed",
            "publisher": "PortSwigger",
        }, LAB),
        el("chain", "KillChain", {
            "title": "THE OVERRIDE",
            "steps": [
                {"label": "GET", "sub": "my-account/change-email"},
                {"label": "_method=POST", "sub": "routed as a write", "flag": True},
                {"label": "write", "sub": "email=pwned@web-security-academy.net"},
            ],
        }, [("step.0", "reveal"), ("step.1", "stamp"), ("step.2", "slide")]),
    ],
    "flow": [("jar", 1), ("insp", 3), ("req", 4), ("route", 3), ("chain", 3), ("code", 2), ("lab", 4)],
    "plan_sources": [SAMESITE, LAB_LAX],
}

# ============================================================================ 13
B13 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b13",
    "name": "Strict needs a same-site hop: gadgets, siblings, Referer",
    "context": "SameSite=Strict · commentConfirmationRedirect.js · cms-LAB-ID · Referrer-Policy: unsafe-url",
    "elements": [
        el("redir", "RedirectChain", {
            "title": "CLIENT-SIDE REDIRECT GADGET",
            "hops": [
                {"status": "GET", "url": "/post/comment/confirmation?postId=1", "note": "builds a redirect from postId"},
                {"status": "../../", "url": "/my-account/change-email?email=pwned%40web-security-academy.net", "note": "walks the gadget"},
                {"status": "same-site", "url": "second request is same-site", "note": "cookies attached"},
            ],
        }, [("hop.0", "reveal"), ("hop.1", "slide"), ("hop.2", "stamp")]),
        el("code", "CodePanel", {
            "title": "the gadget",
            "language": "JS",
            "lines": [
                "/resources/js/commentConfirmationRedirect.js",
                "postId=1/../../my-account/change-email",
                "/post/comment/confirmation?postId=1",
            ],
            "footer": "client-side redirect",
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("sib", "BrowserPage", {
            "url": "cms-LAB-ID.web-security-academy.net",
            "title": "login form",
            "lines": ["Invalid username: <script>alert(1)</script>", "same site script"],
            "status": "same-site",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("ws", "CodePanel", {
            "title": "CSWSH",
            "language": "JS",
            "lines": [
                'new WebSocket("wss://LAB-ID.web-security-academy.net/chat")',
                'ws.send("READY")',
            ],
            "footer": "exfiltrates history",
        }, [("line.0", "type"), ("line.1", "type")]),
        el("ref", "HeaderInspector", {
            "title": "REFERER BYPASSES",
            "pairs": [
                {"k": "meta", "v": 'name="referrer" content="no-referrer"'},
                {"k": "Referer", "v": "https://arbitrary.net?LAB-ID.web-security-academy.net"},
                {"k": "Referrer-Policy", "v": "unsafe-url"},
            ],
            "footer": "history.pushState",
        }, [("pair.0", "reveal"), ("pair.1", "stamp"), ("pair.2", "reveal")]),
        el("lab", "LabCard", {
            "title": "SameSite Strict bypass via sibling domain",
            "difficulty": "PRACTITIONER",
            "blurb": "live chat feature is vulnerable to cross-site WebSocket hijacking (CSWSH)",
            "creds": "LAB-ID",
            "cta": "chat history",
            "publisher": "PortSwigger",
        }, LAB),
        el("same", "StampCard", {
            "stamp": "SECOND REQUEST",
            "sub": "same-site",
        }, [("stamp", "stamp"), ("card", "snap")]),
        el("ev", "EvidenceTable", {
            "title": "TWO HOPS",
            "rows": [
                {"observed": "gadget", "means": "postId=1/../../my-account/change-email", "tone": "bad"},
                {"observed": "sibling", "means": "same site script", "tone": "bad"},
                {"observed": "Referer", "means": "no referrer meta tag", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal")]),
    ],
    "flow": [("redir", 3), ("code", 2), ("sib", 3), ("ws", 2), ("ref", 3), ("same", 2), ("lab", 4), ("ev", 2)],
    "plan_sources": [LAB_REDIR, LAB_SIBLING, LAB_REFERER],
}

# ============================================================================ 14  QUIZ 2
B14 = {
    "part": 5, "zone": "QUIZ CARD", "layout": "b14",
    "name": "Quiz 2: Strict cookie plus a double-submit token",
    "context": "SameSite=Strict · double submit · sibling subdomain · same site",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · STRICT",
            "question": "A team sets SameSite=Strict on its session cookie and keeps a CSRF token that is compared only with a csrf cookie. Which attack still works?",
            "options": [
                "1) A cross-site form POST from an attacker page",
                "2) A script on a sibling subdomain that sets csrf=fake and submits the form, because Strict cookies still travel within the same site",
                "3) A top-level GET link from an unrelated domain",
            ],
            "answer": 1,
            "timer": 6,
        }, [("question", "type"), ("option.0", "reveal"), ("option.1", "reveal"),
            ("option.2", "reveal"), ("timer", "count"), ("answer", "snap")]),
        el("rule", "RuleBanner", {
            "text": "Strict cookies still travel within the same site",
            "tag": "option 2",
            "source": "PortSwigger",
        }, [("text", "wipe")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 2",
            "reason": "a script on a sibling subdomain",
            "ok": True,
            "detail": "It sets csrf=fake and submits the form",
        }, [("verdict", "stamp"), ("reason", "reveal"), ("detail", "reveal")]),
        el("cmp", "DiffPanel", {
            "title": "WHERE STRICT STOPS",
            "left": {"label": "cross-site", "lines": ["a cross-site form POST", "from an attacker page"]},
            "right": {"label": "same-site", "lines": ["a script on a sibling subdomain", "sets csrf=fake"]},
        }, [("l.0", "reveal"), ("r.0", "stamp"), ("l.1", "reveal"), ("r.1", "reveal")]),
        el("jar", "CookieJar", {
            "title": "COOKIES",
            "cookies": [
                {"name": "session", "value": "SameSite=Strict", "flags": "same site"},
                {"name": "csrf", "value": "fake", "flags": "set by the sibling"},
            ],
        }, [("cookie.0", "reveal"), ("cookie.1", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "WHY 2",
            "rows": [
                {"observed": "strict", "means": "same site still travels", "tone": "warn"},
                {"observed": "double submit", "means": "the cookie is the token", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
    ],
    "flow": [("quiz", 6), ("rule", 1), ("verdict", 3), ("cmp", 4), ("jar", 2), ("ev", 2)],
    "plan_sources": [SAMESITE, LAB_SIBLING],
}

# ============================================================================ 15
B15 = {
    "part": 5, "zone": "FULL", "layout": "b15",
    "name": "CSRF verification checklist",
    "context": "baseline · replay token · delete token · strip Referer · traversal · sibling subdomains",
    "elements": [
        el("chk", "Checklist", {
            "title": "CSRF Verification Checklist",
            "rows": [
                {"text": "Baseline the same change on two accounts you own", "note": "baseline"},
                {"text": "Replay account A's csrf token in account B's request", "note": "replay"},
                {"text": "Delete the token, switch POST to GET, add _method=POST", "note": "_method"},
                {"text": "Strip Referer, then hide the target domain in the query string", "note": "Referer"},
                {"text": "Walk client-side redirect gadgets with ../ traversal", "note": "../"},
                {"text": "Test sibling subdomains for XSS and CSWSH", "note": "siblings"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"),
            ("row.3", "reveal"), ("row.4", "reveal"), ("row.5", "reveal")]),
        el("loop", "AmbientLoop", {
            "title": "THE AMBIENT AUTHORITY LOOP",
            "nodes": [
                "Victim session cookie", "Attacker page", "Auto-submitted request",
                "Browser attaches cookie", "Server trusts it", "State change",
            ],
            "highlight": 1,
        }, [("node.1", "pulse"), ("band", "sweep")]),
        el("count", "CounterBoard", {
            "title": "BEFORE THE REPORT",
            "stats": [{"label": "checks", "from": 0, "to": 6}],
        }, [("count.0", "count")]),
        el("rule", "RuleBanner", {
            "text": "check every sibling subdomain, because same site is one site",
            "tag": "before you write the report",
        }, [("text", "wipe")]),
        el("sign", "SignoffBoard", {
            "title": "SIX CHECKS",
            "rows": [
                {"n": "1", "text": "two accounts you own"},
                {"n": "2", "text": "token A into request B"},
                {"n": "3", "text": "delete, switch, override"},
            ],
            "stamp": "ready",
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("stamp", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "WHAT THE REPORT NEEDS",
            "rows": [
                {"observed": "two accounts", "means": "baseline change on two accounts", "tone": "ok"},
                {"observed": "sibling subdomain", "means": "same site is one site", "tone": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("journey", "TokenJourney", {
            "title": "SIX CHECKS",
            "stops": [
                {"label": "baseline", "sub": "two accounts"},
                {"label": "replay", "sub": "account A token", "tone": "amber"},
                {"label": "delete", "sub": "POST to GET", "tone": "coral"},
                {"label": "referer", "sub": "query string", "tone": "amber"},
                {"label": "sibling", "sub": "subdomains", "tone": "coral"},
            ],
        }, [("stop.0", "slide"), ("stop.1", "slide"), ("stop.2", "stamp"),
            ("stop.3", "slide"), ("stop.4", "stamp")]),
    ],
    "flow": [("chk", 6), ("loop", 2), ("count", 1), ("sign", 4), ("journey", 5), ("ev", 2), ("rule", 1)],
    "plan_sources": [ACADEMY, SAMESITE],
}

# ============================================================================ 16
B16 = {
    "part": 5, "zone": "L/R SPLIT", "layout": "b16",
    "name": "Fixing CSRF by binding, not by hiding",
    "context": "session-bound token · SameSite=Lax minimum · Sec-Fetch-Site · __Host- · Django CsrfViewMiddleware",
    "elements": [
        el("loop", "AmbientLoop", {
            "title": "THE AMBIENT AUTHORITY LOOP",
            "nodes": [
                "Victim session cookie", "Attacker page", "Auto-submitted request",
                "Browser attaches cookie", "Server trusts it", "State change",
            ],
            "highlight": 3,
            "shields": ["SameSite", "Origin check"],
        }, [("node.3", "pulse"), ("node.4", "pulse"), ("shield.0", "snap"), ("shield.1", "snap")]),
        el("code", "CodePanel", {
            "title": "server checks",
            "language": "JS",
            "lines": [
                "if (!timingSafeEqual(token, session.csrf)) return 403;",
                "Origin: https://app.example.com",
                "Sec-Fetch-Site: same-origin",
            ],
            "boxed": "timingSafeEqual",
            "footer": "reject state-changing GET",
        }, [("line.0", "type"), ("line.1", "reveal"), ("line.2", "reveal"), ("box", "stamp")]),
        el("insp", "HeaderInspector", {
            "title": "COOKIE ATTRIBUTES",
            "pairs": [
                {"k": "SameSite", "v": "Lax minimum"},
                {"k": "SameSite", "v": "Strict + Secure"},
                {"k": "Set-Cookie", "v": "***; Secure; Path=/; HttpOnly"},
                {"k": "prefix", "v": "__Host-"},
            ],
            "footer": "None requires Secure",
        }, [("pair.0", "reveal"), ("pair.1", "reveal"), ("pair.2", "reveal"), ("pair.3", "stamp")]),
        el("token", "TokenCard", {
            "title": "BINDING",
            "token": "session-bound token",
            "chips": [
                {"k": "store", "v": "server side"},
                {"k": "hmac", "v": "over session id", "flag": True},
                {"k": "lifetime", "v": "one session"},
            ],
            "note": "HMAC over session id",
        }, [("token", "reveal"), ("chip.0", "reveal"), ("chip.1", "stamp"), ("chip.2", "reveal")]),
        el("django", "LabCard", {
            "title": "Django CsrfViewMiddleware",
            "difficulty": "CsrfViewMiddleware",
            "blurb": "A CSRF cookie that is a random secret value",
            "creds": "csrfmiddlewaretoken",
            "cta": "middleware",
            "publisher": "Django",
        }, LAB),
        el("rule", "RuleBanner", {
            "text": "session-bound token (HMAC over session id)",
            "tag": "shield badges",
            "source": "PortSwigger",
        }, [("text", "wipe")]),
        el("ladder", "StepLadder", {
            "title": "THE FIX",
            "steps": [
                {"n": "1", "label": "session-bound token (HMAC over session id)"},
                {"n": "2", "label": "SameSite=Lax minimum"},
                {"n": "3", "label": "SameSite=Strict + Secure"},
                {"n": "4", "label": "reject state-changing GET"},
                {"n": "5", "label": "Origin or Sec-Fetch-Site"},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "slide"), ("step.3", "slide"), ("step.4", "slide")]),
        el("consent", "ConsentSheet", {
            "app": "app.example.com",
            "scopes": ["SameSite=Lax minimum", "SameSite=Strict + Secure", "reject state-changing GET", "__Host-"],
            "note": "Set-Cookie: ***; Secure; Path=/; HttpOnly",
        }, [("scope.0", "reveal"), ("scope.1", "reveal"), ("scope.2", "reveal"), ("scope.3", "stamp")]),
    ],
    "flow": [("loop", 4), ("code", 4), ("insp", 4), ("token", 4), ("ladder", 5), ("consent", 4), ("django", 4), ("rule", 1)],
    "plan_sources": [ACADEMY, SAMESITE, DJANGO],
}

# ============================================================================ 17
B17 = {
    "part": 6, "zone": "FULL", "layout": "b17",
    "name": "Recap: one loop, three failures",
    "context": "cookie = ambient authority · tokens random and session-bound · SameSite per site · verify Origin",
    "elements": [
        el("loop", "AmbientLoop", {
            "title": "THE AMBIENT AUTHORITY LOOP",
            "nodes": [
                "Victim session cookie", "Attacker page", "Auto-submitted request",
                "Browser attaches cookie", "Server trusts it", "State change",
            ],
            "shields": ["bound", "same site", "Origin", "never GET", "session", "state"],
        }, [("node.0", "reveal"), ("node.1", "reveal"), ("node.2", "reveal"),
            ("node.3", "reveal"), ("node.4", "reveal"), ("node.5", "reveal")]),
        el("call", "StepLadder", {
            "title": "FOUR CALLOUTS",
            "steps": [
                {"n": "1", "label": "Cookie = ambient authority, not consent"},
                {"n": "2", "label": "Tokens must be random, single-use, session-bound"},
                {"n": "3", "label": "SameSite is judged per site, so siblings inherit cookies"},
                {"n": "4", "label": "Verify Origin or Sec-Fetch-Site, never GET for writes"},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "slide"), ("step.3", "slide")]),
        el("stamp", "StampCard", {
            "stamp": "ONE LOOP",
            "sub": "three failures",
        }, [("stamp", "stamp"), ("card", "snap")]),
        el("rule", "RuleBanner", {
            "text": "Cookie = ambient authority, not consent",
            "tag": "callout 1",
        }, [("text", "wipe")]),
        el("src", "SourceRail", {
            "title": "SOURCES",
            "sources": [
                {"name": "PortSwigger Web Security Academy", "date": "fetched 2026-12-08", "tag": "labs"},
                {"name": "Symantec Security Response", "date": "February 15, 2007", "tag": "pharming"},
                {"name": "Corgea Research", "date": "November 24, 2026", "tag": "CVE"},
            ],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "reveal")]),
        el("count", "CounterBoard", {
            "title": "THE LOOP",
            "stats": [{"label": "cookie", "from": 0, "to": 1}, {"label": "request", "from": 0, "to": 1},
                      {"label": "state change", "from": 0, "to": 1}],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("scope", "ScopeMatrix", {
            "title": "SITE vs ORIGIN",
            "cols": ["site", "origin"],
            "rows": [
                {"scope": "SameSite", "cells": ["per site", "siblings inherit cookie"]},
                {"scope": "Origin check", "cells": ["never GET for writes", "Sec-Fetch-Site"]},
            ],
        }, [("scope.0", "reveal"), ("scope.1", "reveal")]),
    ],
    "flow": [("loop", 6), ("call", 4), ("stamp", 2), ("rule", 1), ("scope", 2), ("src", 3), ("count", 3)],
    "plan_sources": [ACADEMY],
}

BLOCKS = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10,
          B11, B12, B13, B14, B15, B16, B17]

# ------------------------------------------------------------------ beat counts


def beat_counts() -> list[int]:
    """Beats per block from the assembled narration (2.02 s target, min 2).

    Word timestamps come from the shipped captions (built from whisper word
    timings on the real narration); before the narration exists the counts are
    estimated from word count so the plan can be authored in parallel.
    """
    import sys
    from difflib import SequenceMatcher
    sys.path.insert(0, str(HERE / "tools"))
    from stage_plan import parse_script, parse_srt, norm

    parts, blocks = parse_script(HERE / SCRIPT)
    cues = parse_srt(HERE / "captions.srt")
    if not cues:
        return [max(2, round(len(b["dialogue"].split()) / 143 * 60 / 2.02)) for b in blocks]
    words = []
    for c in cues:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            words.append((norm(w), w, c["start"] + (i + 0.5) * span / len(ws)))
    dlg, spans, pos = [], [], 0
    for b in blocks:
        dw = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((pos, pos + len(dw)))
        dlg += dw
        pos += len(dw)
    sm = SequenceMatcher(None, [norm(w) for w in dlg], [w[0] for w in words], autojunk=False)
    d2c = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = bb + off
    out = []
    for d0, d1 in spans:
        idx = [d2c[i] for i in range(d0, d1) if i in d2c]
        dur = words[max(idx)][2] + 0.3 - (words[min(idx)][2] - 0.2)
        out.append(max(2, round(dur / 2.02)))
    for i, b in enumerate(blocks):
        if any(e["type"] == "QuizCard" for e in BLOCKS[i]["elements"]):
            out[i] = min(out[i], 11)
    return out


SHOT_CYCLE = ["wide", "push-l", "push-r", "top", "drift", "bottom", "push-l", "wide"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep", "count": "pulse"}


def allocate(block: dict, n: int):
    """Reserve one reveal per element, then feed beats in flow order."""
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
        counts[cands[0]] -= 1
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
    beats = []
    prev_el = None
    for i, (eid, reveal, kind) in enumerate(seq):
        shot = SHOT_CYCLE[i % len(SHOT_CYCLE)]
        trans = KIND_TRANS.get(kind, "glide")
        if prev_el is not None and eid != prev_el and trans != "sweep":
            trans = "push"
        prev_el = eid
        beats.append({"el": eid, "reveal": reveal, "focus": reveal,
                      "kind": kind, "shot": shot, "trans": trans})
    return beats


def main():
    counts = beat_counts()
    plan_blocks = []
    for i, (b, n) in enumerate(zip(BLOCKS, counts)):
        frames = LAYOUTS[b["layout"]]
        if len(frames) != len(b["elements"]):
            raise SystemExit(f"{b['name']}: {len(b['elements'])} elements vs {len(frames)} frames")
        # `steps` is authoring metadata: the emitter picks each beat's
        # (element, gate) from the real word timestamps over this pool, then
        # strips it from the BlockSpec it writes.
        elements = [{"id": e["id"], "type": e["type"], "frame": f, "data": e["data"],
                     "steps": [list(s) for s in e["steps"]]}
                    for e, f in zip(b["elements"], frames)]
        beats = build_beats(b, n)
        plan_blocks.append({
            "part": b["part"], "zone": b["zone"], "name": b["name"], "layout": b["layout"],
            "context": b.get("context", ""),
            "elements": elements, "beats": beats,
            **({"plan_sources": b["plan_sources"]} if b.get("plan_sources") else {}),
        })

    plan = {
        "script": SCRIPT,
        "captions": "captions.srt",
        "series": "CSRF EXPLAINED",
        "version": 4,
        "standard": (
            "SCALE: one scene file per beat; 6-10 specialised components staged per block; "
            "every beat reveals NEW material. Stage strings come only from the VISUAL line or "
            "recorded plan_sources; every beat's focus is assigned from the words spoken in "
            "its window (FOCUS-SYNC GATE)."
        ),
        "blocks": plan_blocks,
    }
    out = HERE / "stage-plan-csrf.json"
    out.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    total_beats = sum(len(b["beats"]) for b in plan_blocks)
    print(f"wrote {out}")
    print(f"blocks={len(plan_blocks)} elements={sum(len(b['elements']) for b in plan_blocks)} beats={total_beats}")
    for i, b in enumerate(plan_blocks, 1):
        types = {e["type"] for e in b["elements"]}
        print(f"  {i:02d} el={len(b['elements'])} beats={len(b['beats']):2d} types={len(types):2d}  {b['name'][:54]}")


if __name__ == "__main__":
    main()
