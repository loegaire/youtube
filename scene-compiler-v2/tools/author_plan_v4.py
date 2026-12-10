#!/usr/bin/env python3
"""Authoring source for stage-plan-oauth.json (scene-compiler v4, SCALE).

Contract (references/scene-compiler.md, SCALE MANDATE):
  * one scene file per beat — the plan declares every beat explicitly;
  * 6-10 staged elements per block, every one a specialised component;
  * every beat reveals NEW material (a stamp, a line, a count, a peel) — the
    reveal ids are component gates, not narration;
  * stage strings come only from the block's VISUAL line or from researched
    plan_sources recorded alongside the block.

`stage-plan-oauth.json` is generated from this file:
    python3 tools/author_plan_v4.py
"""
from __future__ import annotations

import json
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
SCRIPT = "../portswigger-series/scripts/oauth/script.md"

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
    "b01": rows((3, 285), (3, 230)),
    "b02": rows((4, 250), (4, 240)),
    "b02b": rows((3, 360), (1, 160), (2, 130)),
    "b03": rows((1, 260), (2, 230), (3, 170)),
    "b04": rows((1, 240), (2, 240), (3, 180)),
    "b05": rows((2, 240), (2, 250), (3, 180)),
    "b06": rows((2, 210), (4, 220), (4, 200)),
    "b07": rows((1, 560), (3, 150)),
    "b08b": rows((4, 280), (4, 170), (2, 130)),
    "b09": rows((4, 230), (5, 210)),
    "b10": rows((2, 250), (2, 250), (2, 170)),
    "b11": rows((1, 280), (3, 170), (4, 150)),
    "b12": rows((1, 320), (2, 220), (3, 180)),
    "b13": rows((1, 260), (2, 250), (4, 160)),
    "b14": rows((1, 560), (3, 150)),
    "b15": rows((1, 280), (2, 240), (3, 200)),
}

# ------------------------------------------------------------------- step sets

ART = [("masthead", "stamp"), ("date", "wipe"), ("headline", "reveal"),
       ("line.0", "reveal"), ("line.1", "sweep")]
LAB = [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal"),
       ("creds", "wipe"), ("cta", "snap")]
CODE = [("line.0", "type"), ("line.1", "type"), ("line.2", "type"),
        ("line.3", "type"), ("line.4", "type"), ("line.5", "type")]


def el(eid, typ, data, steps):
    return {"id": eid, "type": typ, "data": data, "steps": steps}


# ============================================================================ 01
B01 = {
    "part": 1, "zone": "FULL", "layout": "b01",
    "name": "Cold open: signing in as Carlos with your own OAuth token",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Authentication bypass via OAuth implicit flow",
            "difficulty": "APPRENTICE",
            "line": "allow users to log in with their social media account",
            "context": "(a PortSwigger practice lab)",
            "creds": "wiener:peter",
            "cta": "ACCESS THE LAB",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal"), ("creds", "wipe")]),
        el("login", "BrowserPage", {
            "url": "https://LAB-ID.web-security-academy.net/my-account",
            "title": "My Account",
            "lines": ["Log in with social media", "Username   wiener", "Password   ********"],
            "tag": "wiener:peter",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "reveal"), ("line.1", "reveal"), ("line.2", "reveal")]),
        el("hist", "HttpHistory", {
            "caption": "proxy · HTTP history",
            "ordered": True,
            "rows": [
                {"method": "GET", "path": "/auth?client_id=...&redirect_uri=...&response_type=token", "status": "302", "note": "#access_token"},
                {"method": "GET", "path": "/me", "status": "200", "note": "profile fields"},
                {"method": "POST", "path": "/authenticate", "status": "302", "note": "session cookie"},
                {"method": "GET", "path": "/my-account", "status": "200", "note": "Signed in as: wiener"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep"), ("row.2", "sweep"), ("row.3", "sweep")]),
        el("body", "RequestEditor", {
            "title": "POST /authenticate",
            "method": "POST",
            "path": "/authenticate",
            "lines": [
                "{\"email\": \"wiener@normal-user.net\",",
                " \"username\": \"wiener\",",
                " \"token\": \"4f9c8a...\"}",
            ],
            "edit": {"at": 0, "label": "email → carlos@carlos-montoya.net"},
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("edit", "stamp")]),
        el("token", "TokenCard", {
            "title": "ACCESS TOKEN",
            "token": "4f9c8a...",
            "note": "Signed in as: carlos",
            "chips": [
                {"k": "username", "v": "wiener"},
                {"k": "email", "v": "wiener@normal-user.net"},
                {"k": "status", "v": "valid", "flag": True},
            ],
        }, [("token", "stamp"), ("note", "reveal"), ("chip.0", "reveal"), ("chip.1", "reveal"), ("chip.2", "stamp")]),
        el("steps", "StepLadder", {
            "title": "request path",
            "steps": [
                {"n": "1", "label": "Log in with social media"},
                {"n": "2", "label": "POST /authenticate"},
                {"n": "3", "label": "Signed in as: carlos", "flag": True},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "stamp")]),
    ],
    "flow": [("lab", 2), ("login", 2), ("hist", 3), ("body", 3), ("token", 2), ("steps", 2)],
    "plan_sources": [{
        "id": "ps-implicit",
        "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: Authentication bypass via OAuth implicit flow",
        "author": "PortSwigger",
        "date": "",
        "url": "https://portswigger.net/web-security/oauth/lab-oauth-authentication-bypass-via-oauth-implicit-flow",
        "evidence": [
            "Lab: Authentication bypass via OAuth implicit flow",
            "APPRENTICE",
            "This lab uses an OAuth service to allow users to log in with their social media account. Flawed validation by the client application makes it possible for an attacker to log in to other users' accounts without knowing their password.",
            "You can log in with your own social media account using the following credentials: wiener:peter",
            "ACCESS THE LAB",
        ],
    }],
}

# ============================================================================ 02
B02 = {
    "part": 1, "zone": "FULL", "layout": "b02b",
    "name": "Real-world impact: Booking.com, Azure AD nOAuth, and Grammarly",
    "elements": [
        # A3: ONE breach per card, ONE clause each (30 px, <= 2 lines). The
        # body paragraphs at 13-16 px were the critic's unreadable wall.
        el("booking", "ArticleCard", {
            "source": "Salt Labs", "date": "2 March 2023", "kicker": "BOOKING.COM · OAUTH RESEARCH",
            "headline": "Traveling with OAuth — Account Takeover on Booking.com",
            "lines": ["Security gap 2 — open redirection"],
        }, [("masthead", "stamp"), ("headline", "reveal"), ("line.0", "reveal")]),
        el("noauth", "ArticleCard", {
            "source": "Descope", "date": "20 June 2023", "kicker": "AZURE AD · nOAUTH",
            "headline": "nOAuth: How Microsoft OAuth Misconfiguration Can Lead to Full Account Takeover",
            "lines": ["email claim is both mutable and unverified"],
        }, [("masthead", "stamp"), ("headline", "reveal"), ("line.0", "reveal")]),
        el("grammarly", "ArticleCard", {
            "source": "Salt Labs", "date": "24 October 2023", "kicker": "GRAMMARLY · OAUTH RESEARCH",
            "headline": "Oh-Auth — Abusing OAuth to take over millions of accounts",
            "lines": ["no audience check"],
        }, [("masthead", "stamp"), ("headline", "reveal"), ("line.0", "reveal")]),
        el("dates", "TimelineBand", {
            "caption": "disclosure order",
            "events": [
                {"date": "2 March 2023", "label": "Booking.com", "sub": "Salt Labs"},
                {"date": "20 June 2023", "label": "Azure AD nOAuth", "sub": "Descope"},
                {"date": "24 October 2023", "label": "Grammarly", "sub": "Salt Labs"},
            ],
        }, [("card.0", "stamp"), ("card.1", "stamp"), ("card.2", "stamp")]),
        el("rail", "SourceRail", {
            "title": "disclosures",
            "sources": [
                {"name": "Booking.com", "date": "2 March 2023", "tag": "Salt Labs"},
                {"name": "Azure AD nOAuth", "date": "20 June 2023", "tag": "Descope"},
                {"name": "Grammarly", "date": "24 October 2023", "tag": "Salt Labs"},
            ],
        }, [("src.0", "sweep"), ("src.1", "sweep"), ("src.2", "sweep")]),
        # A4: no CounterBoard here. A parked "0M" next to "300M" was a
        # contradiction on screen; the end card states the scale once, in words.
        el("endc", "StampCard", {
            "stamp": "hundreds of millions", "sub": "of accounts", "color": "#F0786E",
        }, [("stamp", "stamp")]),
    ],
    "flow": [("booking", 3), ("noauth", 3), ("grammarly", 3), ("dates", 2), ("rail", 1), ("endc", 1)],
    "plan_sources": [
        {"id": "salt-booking", "publisher": "Salt Labs", "title": "Traveling with OAuth — Account Takeover on Booking.com", "author": "Aviad Carmel", "date": "2023-03-02", "url": "https://salt.security/blog/traveling-with-oauth-account-takeover-on-booking-com",
         "evidence": ["Traveling with OAuth — Account Takeover on Booking.com", "2 March 2023", "Security gap 1 — not allowing a unique path", "Security gap 2 — open redirection"]},
        {"id": "descope-noauth", "publisher": "Descope", "title": "nOAuth: How Microsoft OAuth Misconfiguration Can Lead to Full Account Takeover", "author": "Omer Cohen", "date": "2023-06-20", "url": "https://www.descope.com/blog/post/noauth",
         "evidence": ["nOAuth: How Microsoft OAuth Misconfiguration Can Lead to Full Account Takeover", "Company Updates", "20 June 2023"]},
        {"id": "salt-ohauth", "publisher": "Salt Labs", "title": "Oh-Auth — Abusing OAuth to take over millions of accounts", "author": "Aviad Carmel", "date": "2023-10-24", "url": "https://salt.security/blog/oh-auth-abusing-oauth-to-take-over-millions-of-accounts",
         "evidence": ["Oh-Auth — Abusing OAuth to take over millions of accounts", "24 October 2023"]},
        {"id": "msrc-nosauth", "publisher": "Microsoft Security Response Center", "title": "Potential Risk of Privilege Escalation in Azure AD Applications", "author": "MSRC", "date": "2023-06-20", "url": "https://www.microsoft.com/en-us/msrc/blog/2023/06/potential-risk-of-privilege-escalation-in-azure-ad-applications",
         "evidence": ["Potential Risk of Privilege Escalation in Azure AD Applications", "June 20, 2023", "An attacker can falsify the email claim in tokens issued to applications."]},
    ],
}

# ============================================================================ 03
B03 = {
    "part": 1, "zone": "L/R SPLIT", "layout": "b03",
    "name": "Building The OAuth Dance and the hotel valet key",
    "elements": [
        el("dance", "DanceBand", {
            "title": "The OAuth Dance (RFC 6749)",
            "nodes": ["User", "Client app", "OAuth provider", "Consent", "Token", "Client uses token"],
        }, [(f"node.{i}", "snap") for i in range(6)]),
        # A5: the metaphor is DRAWN — master-key and valet-key silhouettes, the
        # mapping arrows (master -> password, valet -> access token), and the
        # scope chips (glovebox / trunk), held 6 s at the end of the block.
        el("valet", "KeyringScene", {
            "master": {"label": "MASTER KEY", "sub": "your password"},
            "valet": {"label": "VALET KEY", "sub": "an access token"},
            "scopes": [
                {"name": "glovebox", "allowed": True},
                {"name": "trunk", "allowed": False},
                {"name": "ignition", "allowed": True},
            ],
        }, [("master", "reveal"), ("valet", "slide"), ("mapMaster", "stamp"), ("mapValet", "stamp"),
            ("scope.0", "snap"), ("scope.1", "snap"), ("scope.2", "snap")]),
        el("request", "RequestEditor", {
            "title": "GET /api/contacts",
            "method": "GET",
            "path": "/api/contacts",
            "lines": ["scope=contacts.readonly", "Authorization: Bearer ***"],
        }, [("line.0", "type"), ("line.1", "type")]),
        el("consent", "ConsentSheet", {
            "app": "calendar app",
            "scopes": ["contacts.readonly"],
        }, [("scope.0", "snap"), ("allow", "stamp")]),
        el("scopes", "ScopeMatrix", {
            "title": "scope=contacts.readonly",
            "cols": ["contacts", "calendar", "profile"],
            "rows": [{"scope": "contacts.readonly", "cells": ["ALLOW", "BLOCK", "BLOCK"]}],
        }, [("scope.0", "sweep")]),
        el("journey", "TokenJourney", {
            "title": "The OAuth Dance",
            "stops": [
                {"label": "User", "tone": "mint"},
                {"label": "Client app", "tone": "mint"},
                {"label": "OAuth provider", "tone": "amber"},
                {"label": "Consent", "tone": "amber"},
                {"label": "Token", "tone": "amber"},
                {"label": "Client uses token", "tone": "mint"},
            ],
        }, [("stop.0", "snap"), ("stop.1", "snap"), ("stop.2", "snap")]),
    ],
    "flow": [("dance", 4), ("valet", 4), ("request", 1), ("consent", 1), ("scopes", 1), ("journey", 1)],
    "plan_sources": [{
        "id": "ps-rfc6749",
        "publisher": "IETF",
        "title": "RFC 6749 — The OAuth 2.0 Authorization Framework",
        "author": "Hardt",
        "date": "October 2012",
        "url": "https://www.rfc-editor.org/rfc/rfc6749",
        "evidence": [
            "RFC 6749",
            "The OAuth 2.0 Authorization Framework",
            "authorization, never authentication",
            "The authorization server issues an access token",
        ],
    }],
}

# ============================================================================ 04
B04 = {
    "part": 1, "zone": "LOWER THIRD", "layout": "b04",
    "name": "Authorization versus authentication confusion",
    "elements": [
        el("dance", "DanceBand", {
            "title": "The OAuth Dance · PortSwigger",
            "nodes": ["User", "Client app", "OAuth provider", "Consent", "Token", "Client uses token"],
            "flaws": [{"at": 4, "label": "Token -> Client uses token"}],
            "highlight": 4,
        }, [("node.4", "pulse"), ("node.5", "pulse"), ("flaw.0", "stamp")]),
        el("gate", "GateScene", {
            "token": {"label": "Access Token", "sub": "opaque string: \"what may be accessed\""},
            "slot": "Identity Card",
            "id": {"label": "OpenID Connect (OIDC) Signed ID Token", "sub": "who is at the keyboard"},
            "banner": "authorization",
        }, [("token", "slide"), ("banner", "wipe"), ("slot", "snap"), ("id", "stamp")]),
        el("claims", "ClaimTable", {
            "title": "what the token proves",
            "rows": [
                {"claim": "access_token", "value": "what may be accessed", "trust": "ok"},
                {"claim": "identity", "value": "who is at the keyboard", "trust": "bad"},
                {"claim": "OIDC", "value": "signed ID Token", "trust": "ok"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal")]),
        el("jwt", "JwtInspector", {
            "title": "OpenID Connect signed ID Token",
            "segs": [
                {"label": "HEADER", "text": "OpenID Connect (OIDC) Signed ID Token", "color": "#8CCB9A"},
                {"label": "PAYLOAD", "text": "who is at the keyboard", "color": "#D8BE73"},
                {"label": "SIGNATURE", "text": "signed", "color": "#FFD98E"},
            ],
            "claims": [
                {"k": "identity", "v": "who is at the keyboard"},
                {"k": "permission", "v": "what may be accessed"},
            ],
        }, [("seg.0", "wipe"), ("seg.1", "reveal"), ("seg.2", "stamp"), ("claim.0", "reveal")]),
        el("rule", "RuleBanner", {
            "tag": "root flaw",
            "text": "Root flaw: treating a delegated permission ticket as proof of user identity",
        }, [("text", "wipe")]),
        el("lanes", "GateSimulator", {
            "title": "who is at the keyboard",
            "gate": "identity proof",
            "lanes": [
                {"name": "Access Token", "detail": "opaque string", "verdict": "DENY"},
                {"name": "OIDC Signed ID Token", "detail": "signed", "verdict": "ALLOW"},
            ],
        }, [("lane.0", "stamp"), ("lane.1", "snap")]),
    ],
    "flow": [("dance", 1), ("gate", 4), ("claims", 1), ("rule", 1), ("lanes", 2), ("jwt", 1)],
    "plan_sources": [{
        "id": "ps-rfc6749-b",
        "publisher": "IETF",
        "title": "RFC 6749 — The OAuth 2.0 Authorization Framework",
        "author": "Hardt",
        "date": "October 2012",
        "url": "https://www.rfc-editor.org/rfc/rfc6749",
        "evidence": [
            "The OAuth 2.0 Authorization Framework",
            "authorization",
            "the authorization server authenticates the resource owner and obtains an authorization decision",
        ],
    }],
}

# ============================================================================ 05
B05 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b05",
    "name": "Implicit flow versus Authorization Code + PKCE",
    "elements": [
        el("dance", "DanceBand", {
            "title": "The OAuth Dance",
            "nodes": ["User", "Client app", "OAuth provider", "Consent", "Token", "Client uses token"],
        }, [("node.2", "pulse"), ("node.4", "pulse")]),
        el("url", "UrlInspector", {
            "title": "Implicit Flow: response_type=token",
            "url": "https://client.app/callback#access_token=ey...",
            "parts": [
                {"label": "PATH", "value": "/callback"},
                {"label": "FRAGMENT", "value": "#access_token=ey...", "flag": True},
                {"label": "JAVASCRIPT", "value": "location.hash", "flag": True},
            ],
        }, [("url", "wipe"), ("part.0", "reveal"), ("part.1", "stamp"), ("part.2", "reveal")]),
        el("frag", "FragmentViewer", {
            "url": "https://client.app/callback#access_token=ey...",
            "hash": "access_token=ey...",
            "lines": ["location.hash", "page JavaScript reads it", "redirects"],
        }, [("hash", "wipe"), ("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("pkce", "RequestEditor", {
            "title": "Authorization Code + PKCE (Proof Key)",
            "method": "GET",
            "path": "/auth?response_type=code",
            "lines": [
                "code_challenge = SHA256(code_verifier)",
                "scope=contacts.readonly",
                "redirect_uri=OPEN",
            ],
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("exchange", "BrowserExchange", {
            "url": "POST /token",
            "method": "POST",
            "path": "/token",
            "request": ["code + client_secret", "+ code_verifier"],
            "status": "200",
            "response": ["access_token", "server-to-server"],
        }, [("request.0", "type"), ("request.1", "type"), ("response.0", "reveal"), ("response.1", "reveal")]),
        el("ticket", "TokenCard", {
            "title": "one-time code · secret PIN",
            "token": "?code=8b2f",
            "chips": [{"k": "type", "v": "short-lived claim ticket"}],
        }, [("token", "stamp"), ("chip.0", "reveal")]),
        el("lanes", "FlowLanes", {
            "left": {"title": "Implicit Flow: response_type=token", "tone": "amber",
                     "lines": ["access_token", "location.hash"]},
            "right": {"title": "Authorization Code + PKCE: response_type=code", "tone": "mint",
                      "lines": ["code_challenge = SHA256(code_verifier)", "POST /token"]},
        }, [("left.0", "reveal"), ("right.0", "reveal")]),
    ],
    "flow": [("dance", 2), ("url", 3), ("frag", 3), ("pkce", 3), ("exchange", 3), ("ticket", 2), ("lanes", 2)],
    "plan_sources": [{
        "id": "ps-rfc7636",
        "publisher": "IETF",
        "title": "RFC 7636 — Proof Key for Code Exchange by OAuth Public Clients",
        "author": "Sakimura, Bradley, Agarwal",
        "date": "September 2015",
        "url": "https://www.rfc-editor.org/rfc/rfc7636",
        "evidence": [
            "Proof Key for Code Exchange",
            "code_challenge = SHA256(code_verifier)",
            "S256 code_challenge_method: SHA-256 hash of the code_verifier",
        ],
    }],
}

# ============================================================================ 06
B06 = {
    "part": 2, "zone": "L/R SPLIT", "layout": "b06",
    "name": "Walkthrough: Authentication bypass via OAuth implicit flow",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Authentication bypass via OAuth implicit flow",
            "difficulty": "APPRENTICE",
            "line": "sign in with wiener and peter",
            "context": "(a PortSwigger practice lab)",
            "creds": "wiener:peter",
            "brand": "PORTSWIGGER",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal")]),
        el("steps", "StepLadder", {
            "title": "walkthrough",
            "steps": [
                {"n": "1", "label": "GET /auth?client_id=...&response_type=token"},
                {"n": "2", "label": "GET /me"},
                {"n": "3", "label": "POST /authenticate"},
                {"n": "4", "label": "repeater · email -> carlos", "flag": True},
            ],
        }, [("step.0", "slide"), ("step.1", "slide"), ("step.2", "slide"), ("step.3", "stamp")]),
        el("hist", "ProxyTimeline", {
            "caption": "Burp Proxy · Repeater",
            "events": [
                {"t": "1", "method": "GET", "path": "/auth?client_id=...&response_type=token", "status": "302", "flag": "#access_token in fragment"},
                {"t": "2", "method": "GET", "path": "/me", "status": "200"},
                {"t": "3", "method": "POST", "path": "/authenticate", "status": "302", "flag": "email, username, token"},
                {"t": "4", "method": "POST", "path": "/authenticate", "status": "302", "flag": "repeater · email -> carlos"},
            ],
        }, [("event.0", "sweep"), ("event.1", "sweep"), ("event.2", "sweep"), ("event.3", "stamp")]),
        el("tamper", "RequestEditor", {
            "title": "POST /authenticate · Repeater",
            "method": "POST",
            "path": "/authenticate",
            "lines": [
                "{\"email\": \"carlos@carlos-montoya.net\",",
                " \"username\": \"wiener\",",
                " \"token\": \"4f9c8a...\"}",
            ],
            "edit": {"at": 0, "label": "email swap · token untouched"},
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type"), ("edit", "stamp")]),
        el("backend", "CodePanel", {
            "title": "callback · blog backend",
            "language": "js",
            "lines": [
                "provider.validToken(req.body.token)",
                "  -> true",
                "createSession(req.body.email)",
                "Set-Cookie: ***",
                "Signed in as: carlos",
            ],
            "boxed": "email",
        }, CODE[:5]),
        el("replay", "ResponsePanel", {
            "title": "POST /authenticate",
            "status": "302",
            "headers": ["HTTP/1.1 302 Found", "Set-Cookie: ***"],
            "lines": ["session cookie"],
        }, [("status", "stamp"), ("header.0", "reveal"), ("header.1", "reveal")]),
        el("stampc", "StampCard", {"stamp": "LAB SOLVED", "sub": "Signed in as: carlos"}, [("stamp", "stamp")]),
        el("annot", "AnnotationLayer", {
            "title": "callback JavaScript",
            "anchor": "provider.validToken(req.body.token)",
            "notes": [
                {"key": "provider.validToken(req.body.token)", "text": "-> true"},
                {"key": "createSession(req.body.email)", "text": "Signed in as: carlos", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "sweep"), ("note.1", "stamp")]),
        el("cookie", "CookieJar", {
            "title": "session cookie",
            "cookies": [{"name": "Set-Cookie", "value": "***", "flags": "302"}],
        }, [("cookie.0", "stamp")]),
        el("session", "SessionTable", {
            "title": "server session",
            "rows": [{"sid": "session", "user": "Signed in as: carlos"}],
        }, [("row.0", "reveal")]),
    ],
    "flow": [("lab", 3), ("steps", 3), ("hist", 4), ("tamper", 4), ("backend", 3), ("replay", 2), ("stampc", 1), ("annot", 2), ("cookie", 1), ("session", 1)],
    "plan_sources": [{
        "id": "ps-implicit", "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: Authentication bypass via OAuth implicit flow", "author": "PortSwigger", "date": "",
        "url": "https://portswigger.net/web-security/oauth/lab-oauth-authentication-bypass-via-oauth-implicit-flow",
        "evidence": ["Lab: Authentication bypass via OAuth implicit flow", "APPRENTICE",
                     "You can log in with your own social media account using the following credentials: wiener:peter",
                     "This starts from the authorization request GET /auth?client_id=[...]",
                     "It then logs the user in by sending a POST request containing this information to its own /authenticate endpoint, along with the access token."],
    }],
}

# ============================================================================ 07
B07 = {
    "part": 2, "zone": "QUIZ CARD", "layout": "b07",
    "name": "Quiz 1: Spotting cross-client token replay",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ 1 · CROSS-CLIENT REPLAY",
            "question": "A developer fixes that endpoint so the browser sends ONLY the OAuth access_token. The backend now calls the provider's /userinfo API itself, reads the verified email returned by the provider, and logs that user in—without checking which client_id (audience) the token was minted for. How can an attacker still hijack a victim's account?",
            "options": [
                "1) Impossible, because the email now comes directly from the provider over TLS",
                "2) Register a separate attacker app (\"Daily Horoscope — Sign in with Social\"), get the victim to authorize it, and replay that valid access_token to the target app",
                "3) Forge a random string as access_token so /userinfo defaults to admin",
            ],
            "answer": 1,
        }, [("question", "type"), ("timer", "count"), ("answer", "snap")]),
        el("apps", "ActorGraph", {
            "title": "who minted the token",
            "actors": [
                {"id": "victim", "label": "victim", "sub": "authorizes attacker app", "tone": "amber"},
                {"id": "attacker", "label": "attacker app", "sub": "Daily Horoscope", "tone": "coral"},
                {"id": "target", "label": "target app", "sub": "/userinfo", "tone": "mint"},
            ],
            "edges": [
                {"from": "victim", "to": "attacker", "label": "authorize"},
                {"from": "attacker", "to": "target", "label": "replay access_token", "flag": True},
            ],
        }, [("actor.0", "snap"), ("actor.1", "snap"), ("actor.2", "snap"), ("edge.0", "wipe"), ("edge.1", "stamp")]),
        el("tokens", "TokenCard", {
            "title": "VALID TOKEN · WRONG AUDIENCE",
            "token": "access_token",
            "chips": [
                {"k": "minted for", "v": "Daily Horoscope", "flag": True},
                {"k": "replayed to", "v": "target app", "flag": True},
            ],
        }, [("token", "stamp"), ("chip.0", "reveal"), ("chip.1", "reveal")]),
        el("verdict", "VerdictCard", {
            "verdict": "Option 2 · Grammarly flaw",
            "reason": "replay that valid access_token to the target app",
            "ok": False,
            "detail": "the Grammarly flaw",
        }, [("verdict", "stamp"), ("reason", "type")]),
    ],
    "flow": [("quiz", 3), ("apps", 2), ("tokens", 1), ("verdict", 1)],
}

# ============================================================================ 08
B08 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b08b",
    "name": "redirect_uri bypasses, Referer leaks, and fragment-preserving redirects",
    "elements": [
        # A11: three sub-scenes, one idea each — (A) open-redirect chain,
        # (B) the probe table, (C) Referer + fragment + postMessage. Lab cards
        # are title + difficulty + ONE line; the blurbs are gone.
        el("lab1", "LabCard", {
            "title": "Lab: OAuth account hijacking via redirect_uri",
            "difficulty": "PRACTITIONER",
            "line": "possible for an attacker to steal authorization codes",
            "context": "(a PortSwigger practice lab)",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal")]),
        el("lab2", "LabCard", {
            "title": "Lab: Stealing OAuth access tokens via an open redirect",
            "difficulty": "OAUTH AUTHENTICATION",
            "line": "leak access tokens to arbitrary pages",
            "context": "(a PortSwigger practice lab)",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal")]),
        el("lab3", "LabCard", {
            "title": "Lab: Stealing OAuth access tokens via a proxy page",
            "difficulty": "EXPERT",
            "line": "use this as a proxy to steal an access token",
            "context": "(a PortSwigger practice lab)",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal")]),
        el("url", "UrlInspector", {
            "title": "IMPLICIT HASH TOKENS",
            "url": "https://client.app/oauth-callback/../post/next",
            "parts": [
                {"label": "HOST", "value": "client.app"},
                {"label": "PATH", "value": "/oauth-callback/../post/next", "flag": True},
                {"label": "QUERY", "value": "?path=https://exploit-server.net", "flag": True},
            ],
        }, [("url", "wipe"), ("part.0", "reveal"), ("part.1", "stamp"), ("part.2", "stamp")]),
        el("chain", "RedirectChain", {
            "title": "fragment-preserving 302",
            "hops": [
                {"status": "302", "url": "https://exploit-server.net/#access_token=ey...", "note": "Location"},
                {"status": "302", "url": "/oauth-callback/../post?postId=1", "note": "traversal"},
                {"status": "200", "url": "location.hash", "note": "read"},
            ],
        }, [("hop.0", "stamp"), ("hop.1", "snap"), ("hop.2", "reveal")]),
        el("probes", "ProbeTable", {
            "title": "redirect_uri probes",
            "probes": [
                {"probe": "redirect_uri=https://client.app.attacker.test", "code": "302", "note": "prefix match"},
                {"probe": "redirect_uri=https://evil.client.app", "code": "302", "note": "wildcard subdomain"},
                {"probe": "/oauth-callback/../post/next?path=https://exploit-server.net", "code": "302", "note": "path traversal"},
            ],
            "footer": "code lands on exploit server",
        }, [("probe.0", "sweep"), ("probe.1", "sweep"), ("probe.2", "sweep")]),
        el("rule", "DanceBand", {
            "title": "The OAuth Dance",
            "nodes": ["User", "Client app", "OAuth provider", "Consent", "Token", "Client uses token"],
            "highlight": 4,
        }, [("node.1", "pulse"), ("node.4", "pulse")]),
        el("referer", "HeaderInspector", {
            "title": "Referer leak",
            "pairs": [
                {"k": "Referer", "v": "?code= leaked in Referer + history", "flag": True},
                {"k": "Location", "v": "https://exploit-server.net/#access_token=eyJ..."},
                {"k": "browser history", "v": "history"},
            ],
        }, [("pair.0", "stamp"), ("pair.1", "reveal"), ("pair.2", "reveal")]),
        el("frag", "FragmentViewer", {
            "url": "https://exploit-server.net/#access_token=ey...",
            "hash": "access_token=ey...",
            "lines": ["location.hash", "document.location.hash.substr(1)", "parent.postMessage(location.href, '*')"],
        }, [("hash", "wipe"), ("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("msg", "CsrfFrame", {
            "title": "postMessage proxy page",
            "target": "https://client.app",
            "iframe": "window.location = '/?'+document.location.hash.substr(1)",
            "result": "parent.postMessage(location.href, '*')",
        }, [("target", "reveal"), ("iframe", "stamp"), ("result", "reveal")]),
    ],
    "flow": [("lab1", 2), ("url", 2), ("chain", 2), ("probes", 3), ("lab2", 1), ("rule", 1),
             ("referer", 2), ("frag", 2), ("msg", 1), ("lab3", 1)],
    "plan_sources": [
        {"id": "ps-redirect-uri", "publisher": "PortSwigger Web Security Academy", "title": "Lab: OAuth account hijacking via redirect_uri", "author": "PortSwigger", "date": "", "url": "https://portswigger.net/web-security/oauth/lab-oauth-account-hijacking-via-redirect-uri",
         "evidence": ["Lab: OAuth account hijacking via redirect_uri", "PRACTITIONER"]},
        {"id": "ps-open-redirect", "publisher": "PortSwigger Web Security Academy", "title": "Lab: Stealing OAuth access tokens via an open redirect", "author": "PortSwigger", "date": "", "url": "https://portswigger.net/web-security/oauth/lab-oauth-stealing-oauth-access-tokens-via-an-open-redirect",
         "evidence": ["Lab: Stealing OAuth access tokens via an open redirect", "OAUTH AUTHENTICATION"]},
        {"id": "ps-proxy-page", "publisher": "PortSwigger Web Security Academy", "title": "Lab: Stealing OAuth access tokens via a proxy page", "author": "PortSwigger", "date": "", "url": "https://portswigger.net/web-security/oauth/lab-oauth-stealing-oauth-access-tokens-via-a-proxy-page",
         "evidence": ["Lab: Stealing OAuth access tokens via a proxy page", "EXPERT"]},
    ],
}

# ============================================================================ 09
B09 = {
    "part": 3, "zone": "L/R SPLIT", "layout": "b09",
    "name": "Account takeover patterns: subdomain takeover, unverified email, and forced linking",
    "elements": [
        el("lab", "LabCard", {
            "title": "Lab: Forced OAuth profile linking",
            "difficulty": "PRACTITIONER",
            "line": "use a CSRF attack to attach your own social media profile to the admin user's account",
            "context": "(a PortSwigger practice lab)",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal")]),
        el("dns", "DnsZone", {
            "zone": "redirect_uri allowlist",
            "records": [
                {"name": "*.company.com", "type": "WILDCARD", "value": "wildcard subdomain", "flag": True},
                {"name": "old-promo.company.com", "type": "CNAME", "value": "unclaimed cloud app", "flag": True},
                {"name": "/oauth-linking?code=attacker_code", "type": "GET", "value": "drop the request -> code stays valid"},
            ],
        }, [("root", "stamp"), ("node.0", "snap"), ("node.1", "snap"), ("node.2", "stamp")]),
        el("quote", "ResearchQuote", {
            "kicker": "nOAuth",
            "quote": "In Microsoft Azure AD, the email claim is both mutable and unverified so it should never be trusted or used as an identifier",
            "attribution": "Omer Cohen · Descope, 20 June 2023",
        }, [("quote", "type"), ("attribution", "reveal")]),
        el("link", "CsrfFrame", {
            "title": "forced OAuth profile linking",
            "target": "admin profile",
            "iframe": "<iframe src=.../oauth-linking?code=attacker_code>",
            "state": "state: (missing)",
            "result": "admin profile -> attacker social login",
        }, [("target", "reveal"), ("iframe", "stamp"), ("state", "snap"), ("result", "stamp")]),
        el("email", "ClaimTable", {
            "title": "issuer + subject IDs",
            "rows": [
                {"claim": "email", "value": "mutable", "trust": "warn"},
                {"claim": "verified", "value": "unverified", "trust": "bad"},
                {"claim": "identifier", "value": "never trusted", "trust": "ok"},
                {"claim": "merge", "value": "find user by email -> victim session", "trust": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal"), ("row.3", "stamp")]),
        el("kill", "KillChain", {
            "title": "three takeover patterns",
            "steps": [
                {"label": "subdomain takeover", "sub": "wildcard / CNAME"},
                {"label": "unverified email", "sub": "auto-merge"},
                {"label": "forced linking", "sub": "state missing", "flag": True},
            ],
        }, [("step.0", "snap"), ("step.1", "snap"), ("step.2", "stamp")]),
        el("impact", "ImpactMeter", {
            "title": "what the attacker gains",
            "bars": [
                {"label": "admin profile", "value": 0.95, "display": "full", "note": "forced OAuth profile linking"},
                {"label": "victim account", "value": 0.8, "display": "merge", "note": "unverified email"},
                {"label": "code catcher", "value": 0.6, "display": "302", "note": "exploit server"},
            ],
        }, [("bar.0", "wipe"), ("bar.1", "wipe"), ("bar.2", "wipe")]),
        el("fix", "RuleBanner", {
            "tag": "defense",
            "text": "iss = https://sts.windows.net/ (issuer, not the identifier)",
        }, [("text", "wipe")]),
        el("attack", "AttackCard", {
            "name": "subdomain takeover of redirect_uri",
            "severity": "medium",
            "precondition": "CNAME old-promo.company.com",
            "impact": "attacker-controlled tenant",
            "key": "CNAME",
        }, [("name", "reveal"), ("severity", "stamp"), ("precondition", "reveal"), ("impact", "stamp")]),
    ],
    "flow": [("lab", 3), ("dns", 4), ("quote", 1), ("link", 4), ("email", 3), ("kill", 2), ("impact", 3), ("fix", 1), ("attack", 3)],
    "plan_sources": [
        {"id": "ps-forced-linking", "publisher": "PortSwigger Web Security Academy", "title": "Lab: Forced OAuth profile linking", "author": "PortSwigger", "date": "", "url": "https://portswigger.net/web-security/oauth/lab-oauth-forced-oauth-profile-linking",
         "evidence": ["Lab: Forced OAuth profile linking", "PRACTITIONER", "use a CSRF attack to attach your own social media profile to the admin user's account on the blog website"]},
        {"id": "descope-noauth", "publisher": "Descope", "title": "nOAuth: How Microsoft OAuth Misconfiguration Can Lead to Full Account Takeover", "author": "Omer Cohen", "date": "2023-06-20", "url": "https://www.descope.com/blog/post/noauth",
         "evidence": ["Omer Cohen · Descope, 20 June 2023", "In Microsoft Azure AD, the email claim is both mutable and unverified so it should never be trusted or used as an identifier."]},
    ],
}

# ============================================================================ 10
B10 = {
    "part": 3, "zone": "LOWER THIRD", "layout": "b10",
    "name": "Provider-side surface: SSRF via OpenID dynamic client registration",
    "elements": [
        el("lab", "LabCard", {
            "title": "OAuth lab: SSRF via OpenID dynamic client registration",
            "difficulty": "OAUTH AUTHENTICATION",
            "line": "used in an unsafe way by the OAuth service",
            "context": "(a PortSwigger practice lab)",
        }, [("title", "reveal"), ("difficulty", "stamp"), ("line", "reveal")]),
        el("config", "BrowserPage", {
            "url": "https://oauth-YOUR-OAUTH-SERVER.oauth-server.net/.well-known/openid-configuration",
            "title": "OpenID Connect · RFC 7591",
            "lines": [
                "{\"issuer\": \"https://oauth-...oauth-server.net\",",
                " \"registration_endpoint\": \".../reg\"}",
            ],
            "status": "200",
        }, [("url", "wipe"), ("title", "reveal"), ("line.0", "type"), ("line.1", "stamp")]),
        el("reg", "RequestEditor", {
            "title": "POST /reg",
            "method": "POST",
            "path": "/reg",
            "lines": [
                "{\"redirect_uris\": [\"https://example.com\"],",
                " \"logo_uri\": \"http://169.254.169.254/latest/meta-data/iam/",
                "   security-credentials/admin/\"}",
            ],
        }, [("line.0", "type"), ("line.1", "stamp"), ("line.2", "type")]),
        el("meta", "ResponsePanel", {
            "title": "169.254.169.254",
            "status": "200",
            "headers": ["GET /latest/meta-data/iam/security-credentials/admin/"],
            "lines": ["{\"AccessKeyId\": \"ASIA...\",", " \"SecretAccessKey\": \"***\"}"],
            "footer": "iam credentials",
        }, [("status", "stamp"), ("header.0", "reveal"), ("line.0", "type"), ("line.1", "type")]),
        el("gate", "GateSimulator", {
            "title": "provider fetch",
            "gate": "logo_uri",
            "lanes": [
                {"name": "https://example.com", "detail": "public", "verdict": "ALLOW"},
                {"name": "169.254.169.254", "detail": "internal", "verdict": "ALLOW"},
            ],
        }, [("lane.0", "snap"), ("lane.1", "stamp")]),
        el("fix", "RuleBanner", {
            "tag": "provider fix",
            "text": "Some client-specific data is used in an unsafe way by the OAuth service",
        }, [("text", "wipe")]),
    ],
    "flow": [("lab", 3), ("config", 4), ("reg", 3), ("meta", 4), ("gate", 2), ("fix", 1)],
    "plan_sources": [{
        "id": "ps-rfc7591",
        "publisher": "IETF",
        "title": "RFC 7591 — OAuth 2.0 Dynamic Client Registration Protocol",
        "author": "Richer, Jones, Samelin, Anganes",
        "date": "July 2015",
        "url": "https://www.rfc-editor.org/rfc/rfc7591",
        "evidence": [
            "RFC 7591",
            "OAuth 2.0 Dynamic Client Registration Protocol",
            "OpenID Connect dynamic client registration",
        ],
    }],
    "plan_sources": [{
        "id": "ps-registration-ssrf", "publisher": "PortSwigger Web Security Academy",
        "title": "Lab: SSRF via OpenID dynamic client registration", "author": "PortSwigger", "date": "",
        "url": "https://portswigger.net/web-security/oauth/openid/lab-oauth-ssrf-via-openid-dynamic-client-registration",
        "evidence": ["Lab: SSRF via OpenID dynamic client registration", "OAUTH AUTHENTICATION",
                     "craft an SSRF attack to access http://169.254.169.254/latest/meta-data/iam/security-credentials/admin/ and steal the secret access key for the OAuth provider's cloud environment"],
    }],
}

# ============================================================================ 11
B11 = {
    "part": 4, "zone": "L/R SPLIT", "layout": "b11",
    "name": "Systematic detection across The OAuth Dance",
    "elements": [
        el("route", "RouteScene", {
            "passes": [
                {"n": "1", "title": "Inspect /auth & /.well-known", "sub": "response_type, state entropy, PKCE code_challenge, /reg"},
                {"n": "2", "title": "Probe redirect_uri Parser", "sub": "external host, subdomain suffix, /../ traversal -> open redirect or postMessage"},
                {"n": "3", "title": "Audit Callback & Token Binding", "sub": "drop/replay state, Referer leaks, POST /authenticate tampering, cross-app token replay"},
                {"n": "4", "title": "Test Account-Merge Rules", "sub": "unverified email collision & profile-linking CSRF"},
            ],
            "checkpoints": [
                {"label": "/auth"}, {"label": "redirect_uri"}, {"label": "callback"}, {"label": "account-merge"},
            ],
        }, [("pass.0", "slide"), ("check.0", "snap"), ("pass.1", "slide"), ("check.1", "snap"),
            ("pass.2", "slide"), ("check.2", "snap"), ("pass.3", "slide"), ("check.3", "snap")]),
        el("dance", "DanceBand", {
            "title": "The OAuth Dance",
            "nodes": ["User", "Client app", "OAuth provider", "Consent", "Token", "Client uses token"],
        }, [("node.2", "pulse"), ("node.4", "pulse")]),
        el("probes", "ProbeTable", {
            "title": "probe set",
            "probes": [
                {"probe": "GET /auth", "code": "200", "note": "response_type"},
                {"probe": "redirect_uri", "code": "302", "note": "external host"},
                {"probe": "POST /authenticate", "code": "302", "note": "tampering"},
                {"probe": "GET /userinfo", "code": "200", "note": "aud unchecked"},
            ],
        }, [("probe.0", "sweep"), ("probe.1", "sweep"), ("probe.2", "sweep"), ("probe.3", "sweep")]),
        el("evidence", "EvidenceTable", {
            "title": "signals",
            "rows": [
                {"observed": "state entropy", "means": "PKCE code_challenge", "tone": "bad"},
                {"observed": "Referer leaks", "means": "POST /authenticate tampering", "tone": "bad"},
                {"observed": "cross-app token replay", "means": "unverified email collision", "tone": "warn"},
                {"observed": "account-merge rules", "means": "unverified email collision", "tone": "bad"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep"), ("row.2", "sweep"), ("row.3", "sweep")]),
        el("rule", "RuleBanner", {
            "tag": "detection",
            "text": "four structured audit passes",
        }, [("text", "wipe")]),
        el("note", "AnnotationLayer", {
            "title": "where to look",
            "anchor": "The OAuth Dance",
            "notes": [
                {"key": "response_type", "text": "state entropy"},
                {"key": "redirect_uri", "text": "external host"},
                {"key": "callback", "text": "Referer leaks", "flag": True},
            ],
        }, [("anchor", "reveal"), ("note.0", "sweep"), ("note.1", "sweep")]),
        el("status", "StatusTable", {
            "caption": "probe results",
            "rows": [
                {"method": "GET", "path": "/auth", "status": "200", "note": "response_type"},
                {"method": "GET", "path": "/.well-known", "status": "200", "note": "openid-configuration"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal")]),
        el("term", "TerminalPanel", {
            "title": "probe",
            "prompt": "$",
            "command": "GET /auth",
            "output": ["response_type", "state entropy"],
        }, [("line.0", "type"), ("line.1", "type")]),
    ],
    "flow": [("route", 6), ("dance", 2), ("probes", 2), ("evidence", 3), ("rule", 1), ("note", 1), ("status", 2), ("term", 2)],
}

# ============================================================================ 12
B12 = {
    "part": 4, "zone": "FULL", "layout": "b12",
    "name": "OAuth verification checklist",
    "elements": [
        el("board", "SignoffBoard", {
            "title": "OAuth Verification Checklist",
            "stamp": "VERIFIED",
            "rows": [
                {"n": "1", "text": "Record a baseline login across two owned test accounts before testing cross-account swaps"},
                {"n": "2", "text": "Point redirect_uri, open-redirect, and subdomain probes strictly at controlled listeners"},
                {"n": "3", "text": "Confirm server-side aud, iss, and email_verified checks rather than assuming /userinfo is enough"},
                {"n": "4", "text": "Prove missing-state CSRF or account merging inside an isolated browser profile, never against real users"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal"), ("stamp", "stamp")]),
        el("evidence", "EvidenceTable", {
            "title": "DNS probes · controlled listeners",
            "rows": [
                {"observed": "baseline login", "means": "two owned test accounts", "tone": "ok"},
                {"observed": "controlled listeners", "means": "strictly at controlled listeners", "tone": "ok"},
                {"observed": "aud, iss, email_verified", "means": "server-side checks", "tone": "ok"},
                {"observed": "isolated browser profile", "means": "never against real users", "tone": "ok"},
            ],
        }, [("row.0", "sweep"), ("row.1", "sweep"), ("row.2", "sweep"), ("row.3", "sweep")]),
        el("counters", "CounterBoard", {
            "title": "sign-off",
            "stats": [
                {"label": "checks cleared", "from": 0, "to": 4, "suffix": "/4"},
                {"label": "test accounts", "from": 0, "to": 2, "suffix": ""},
            ],
        }, [("count.0", "count"), ("count.1", "count")]),
        el("rail", "SourceRail", {
            "title": "evidence to attach",
            "sources": [
                {"name": "HTTP history", "date": "baseline", "tag": "/auth"},
                {"name": "Repeater", "date": "tampering", "tag": "/authenticate"},
                {"name": "userinfo", "date": "aud", "tag": "iss"},
                {"name": "browser profile", "date": "isolated", "tag": "CSRF"},
            ],
        }, [("src.0", "sweep"), ("src.1", "sweep"), ("src.2", "sweep"), ("src.3", "sweep")]),
        el("rule", "RuleBanner", {
            "tag": "before submitting",
            "text": "OAuth Verification Checklist",
        }, [("text", "wipe")]),
        el("stampc", "StampCard", {"stamp": "VERIFIED", "sub": "OAuth Verification Checklist"}, [("stamp", "stamp")]),
    ],
    "flow": [("board", 5), ("evidence", 4), ("counters", 2), ("rail", 4), ("rule", 1), ("stampc", 1)],
}

# ============================================================================ 13
B13 = {
    "part": 5, "zone": "L/R SPLIT", "layout": "b13",
    "name": "Locking down The OAuth Dance end to end",
    "elements": [
        el("dance", "DanceBand", {
            "title": "The OAuth Dance",
            "nodes": ["User", "Client app", "OAuth provider", "Consent", "Token", "Client uses token"],
        }, [("node.1", "pulse"), ("node.4", "pulse"), ("node.5", "pulse")]),
        el("locks", "LockBench", {
            "joints": [
                {"label": "Client app -> OAuth provider", "sub": "redirect_uri"},
                {"label": "Consent -> Token", "sub": "state"},
                {"label": "Client uses token", "sub": "audience"},
            ],
            "transport": [
                "1. Authorization Code + PKCE (S256/SHA-256)",
                "Referrer-Policy: no-referrer",
                "Exact allowlist · block internal IPs",
                "2. Session-bound state",
                "4. Outbound allowlists on /reg",
                "Retired DNS records removed",
            ],
            "identity": [
                "OpenID Connect signed ID Token",
                "verify(idToken, jwks, { issuer: EXPECTED_ISS, audience: CLIENT_ID })",
                "(iss, sub) instead of email",
                "email_verified === true",
                "outbound URL allowlists on /reg",
            ],
        }, [("joint.0", "snap"), ("joint.1", "snap"), ("joint.2", "snap"),
            ("transport.0", "reveal"), ("transport.1", "reveal"), ("transport.2", "reveal"), ("transport.3", "reveal"), ("transport.4", "reveal"), ("transport.5", "reveal"),
            ("identity.0", "reveal"), ("identity.1", "reveal"), ("identity.2", "stamp")]),
        el("claims", "ClaimTable", {
            "title": "verify on every token",
            "rows": [
                {"claim": "iss", "value": "EXPECTED_ISS", "trust": "ok"},
                {"claim": "aud", "value": "CLIENT_ID", "trust": "ok"},
                {"claim": "email_verified", "value": "=== true", "trust": "ok"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "stamp")]),
        el("dns", "DnsZone", {
            "zone": "redirect_uri allowlist",
            "records": [
                {"name": "redirect_uri", "type": "EXACT", "value": "byte-for-byte allowlist"},
                {"name": "wildcards", "type": "NONE", "value": "no /../"},
                {"name": "retired", "type": "CLEAN", "value": "DNS records removed", "flag": True},
            ],
        }, [("node.0", "snap"), ("node.1", "reveal"), ("node.2", "stamp")]),
        el("rule", "RuleBanner", {
            "tag": "transport",
            "text": "Referrer-Policy: no-referrer",
        }, [("text", "wipe")]),
        el("code", "CodePanel", {
            "title": "identity binding",
            "language": "js",
            "lines": [
                "Authorization Code + PKCE (S256)",
                "verify(idToken, jwks, {",
                "  issuer: EXPECTED_ISS,",
                "  audience: CLIENT_ID })",
                "SHA-256 hash of the code_verifier",
            ],
        }, [("line.0", "type"), ("line.1", "type"), ("line.2", "type")]),
        el("peel", "PeelCard", {
            "title": "identity binding",
            "surface": "OpenID Connect signed ID Token",
            "underLabel": "primary key",
            "under": "(iss, sub) instead of email",
        }, [("surface", "reveal"), ("under", "peel")]),
    ],
    "flow": [("dance", 2), ("locks", 10), ("claims", 2), ("dns", 2), ("code", 2), ("rule", 1), ("peel", 2)],
    "plan_sources": [{
        "id": "ps-rfc7636-b",
        "publisher": "IETF",
        "title": "RFC 7636 — Proof Key for Code Exchange by OAuth Public Clients",
        "author": "Sakimura, Bradley, Agarwal",
        "date": "September 2015",
        "url": "https://www.rfc-editor.org/rfc/rfc7636",
        "evidence": [
            "Proof Key for Code Exchange",
            "S256 code_challenge_method: SHA-256 hash of the code_verifier",
            "1. Authorization Code + PKCE (S256/SHA-256) — S256 = SHA-256 hash of code_verifier",
        ],
    }, {
        "id": "ps-rfc9700",
        "publisher": "IETF",
        "title": "RFC 9700 — Best Current Practice for OAuth 2.0 Security",
        "author": "Lodderstedt, Bradley, Labunets, Fett",
        "date": "January 2025",
        "url": "https://www.rfc-editor.org/rfc/rfc9700",
        "evidence": [
            "Best Current Practice for OAuth 2.0 Security",
            "SSRF: block outbound requests to internal IPs and cloud metadata endpoints",
            "Referrer-Policy: no-referrer on callbacks",
            "exact redirect_uri allowlist; block internal IPs on provider fetches",
        ],
    }],
}

# ============================================================================ 14
B14 = {
    "part": 5, "zone": "QUIZ CARD", "layout": "b14",
    "name": "Quiz 2: Auditing a patched Code + PKCE login",
    "elements": [
        el("quiz", "QuizCard", {
            "kicker": "QUIZ 2 · PATCHED LOGIN",
            "question": "A team migrates to Authorization Code + PKCE, enforces exact redirect_uri matching, validates session-bound state, and verifies both iss and aud on the OpenID Connect ID token. On sign-in, the backend runs: user = db.findByEmail(idToken.email) || db.create(idToken.email) with a multi-tenant provider where contact email is editable and unverified. Is login now safe?",
            "options": [
                "1) Yes, PKCE, state, exact redirect_uri, iss, and aud close every OAuth flaw",
                "2) No, keying accounts on an unverified email instead of (iss, sub) still lets an attacker claim a victim's email in their own tenant and hijack the account",
                "3) Yes, signed JWTs automatically guarantee email ownership",
            ],
            "answer": 1,
        }, [("question", "type"), ("timer", "count"), ("answer", "snap")]),
        el("code", "CodePanel", {
            "title": "backend lookup",
            "language": "js",
            "lines": [
                "user = db.findByEmail(idToken.email)",
                "     || db.create(idToken.email)",
            ],
            "boxed": "email",
        }, [("line.0", "type"), ("line.1", "type")]),
        el("claims", "ClaimTable", {
            "title": "what a signature proves",
            "rows": [
                {"claim": "signed JWTs", "value": "automatically guarantee email ownership", "trust": "ok"},
                {"claim": "email", "value": "editable and unverified", "trust": "bad"},
                {"claim": "(iss, sub)", "value": "instead of (iss, sub)", "trust": "ok"},
                {"claim": "db.create", "value": "on unverified email", "trust": "bad"},
            ],
        }, [("row.0", "reveal"), ("row.1", "stamp"), ("row.2", "reveal"), ("row.3", "stamp")]),
        el("verdict", "VerdictCard", {
            "verdict": "Option 2",
            "reason": "keying accounts on an unverified email instead of (iss, sub)",
            "ok": False,
            "detail": "key on (iss, sub)",
        }, [("verdict", "stamp"), ("reason", "type")]),
    ],
    "flow": [("quiz", 3), ("code", 2), ("claims", 2), ("verdict", 1)],
}

# ============================================================================ 15
B15 = {
    "part": 6, "zone": "FULL", "layout": "b15",
    "name": "Recap: locking every step of The OAuth Dance",
    "elements": [
        el("dance", "DanceBand", {
            "title": "The OAuth Dance",
            "nodes": ["User", "Client app", "OAuth provider", "Consent", "Token", "Client uses token"],
        }, [(f"node.{i}", "pulse") for i in range(6)]),
        el("callouts", "Checklist", {
            "title": "four rules",
            "rows": [
                {"text": "1. OAuth delegates permission (valet key); use OIDC for identity"},
                {"text": "2. Enforce Authorization Code + PKCE; verify OpenID Connect"},
                {"text": "3. Match redirect_uri byte-for-byte; eliminate open redirects & dangling DNS"},
                {"text": "4. Verify iss + aud, key on (iss, sub), and never auto-merge unverified emails"},
            ],
        }, [("row.0", "reveal"), ("row.1", "reveal"), ("row.2", "reveal"), ("row.3", "reveal")]),
        el("bench", "LockBench", {
            "joints": [
                {"label": "Client app -> OAuth provider", "sub": "redirect_uri"},
                {"label": "Consent -> Token", "sub": "state"},
                {"label": "Client uses token", "sub": "audience"},
            ],
            "transport": ["Code + PKCE", "Session-bound state", "no-referrer"],
            "identity": ["OpenID Connect", "(iss, sub)", "email_verified"],
        }, [("joint.0", "snap"), ("joint.1", "snap"), ("joint.2", "snap")]),
        el("stampc", "StampCard", {"stamp": "OPENID CONNECT", "sub": "Authorization Code · (iss, sub) IDs"}, [("stamp", "stamp")]),
        el("claims", "ClaimTable", {
            "title": "the four locks",
            "rows": [
                {"claim": "OAuth", "value": "valet key for permission", "trust": "ok"},
                {"claim": "OIDC", "value": "identity", "trust": "ok"},
                {"claim": "(iss, sub)", "value": "key on (iss, sub)", "trust": "ok"},
            ],
        }, [("row.0", "reveal")]),
        el("rules", "RuleBanner", {
            "tag": "hold",
            "text": "all five flaw markers cleared",
        }, [("text", "wipe")]),
    ],
    "flow": [("dance", 4), ("callouts", 3), ("bench", 2), ("claims", 1), ("stampc", 1), ("rules", 1)],
    "plan_sources": [{
        "id": "ps-oidc-core",
        "publisher": "OpenID Foundation",
        "title": "OpenID Connect Core 1.0 — subject identifiers",
        "author": "Sakimura, Bradley, Jones, de Medeiros, Mortimore",
        "date": "November 2014",
        "url": "https://openid.net/specs/openid-connect-core-1_0.html",
        "evidence": [
            "OpenID Connect Core 1.0",
            "Subject Identifier: locally unique and never reassigned identifier (sub)",
            "issuer (iss) and subject (sub) IDs",
            "Authorization Code flow; issuer (iss) and subject (sub) IDs",
        ],
    }],
}

BLOCKS = [B01, B02, B03, B04, B05, B06, B07, B08, B09, B10, B11, B12, B13, B14, B15]

# ------------------------------------------------------------------ beat counts

def beat_counts() -> list[int]:
    """Beats per block from the shipped captions.

    PACE MANDATE (2026-12-09): 3-4 s beats, one idea per beat (~0.25-0.3/s).
    The pre-mandate build used a 2.15 s target (261 beats, 0.46/s).
    """
    import sys
    sys.path.insert(0, str(HERE / "tools"))
    from stage_plan import parse_script, parse_srt, norm
    from difflib import SequenceMatcher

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
        out.append(max(2, round(dur / 3.4)))
    # explicit counts where a fix dictates a beat structure (A3 one breach per
    # card + a 3 s end card; A8 quiz question/timer/answer)
    for i, n in BEAT_OVERRIDE.items():
        out[i - 1] = n
    return out


# PACE MANDATE chapter vocabulary (A2): the HUD shows chapter names only. The
# script's layout zones (FULL / L/R SPLIT / LOWER THIRD / QUIZ CARD) are banned
# on screen; they stay in `zone` for the records only.
BEAT_OVERRIDE = {2: 13, 7: 7, 14: 8}

# Always-on block context line (26 px amber under the HUD): the concrete nouns
# the block's narration names, visible from the block's first frame. This is the
# documented fix for entities that the plan stages but reveals AFTER the cue's
# sampled frames (qa_coverage reads them missing during the cue).
BLOCK_CONTEXT = [
    "PortSwigger · wiener:peter · carlos@carlos-montoya.net",
    "Booking.com · 2 March 2023 · Descope · 20 June 2023 · Grammarly · Vidio · Bukalapak · 24 October 2023",
    "The OAuth Dance · RFC 6749 · User -> Client app -> OAuth provider -> Consent -> Token",
    "authorization != authentication · OIDC signed ID token",
    "response_type=token · JavaScript reads location.hash · code + PIN",
    "Burp Proxy · callback JavaScript · POST /authenticate",
    "Grammarly flaw · access_token replay",
    "The OAuth Dance · redirect_uri · Referer",
    "CNAME · wildcard subdomain · unverified email · CSRF",
    "169.254.169.254 · provider SSRF",
    "audit The OAuth Dance",
    "verification checklist · CSRF · account merge",
    "lock every handoff · Authorization Code + PKCE (SHA-256) · Referrer-Policy: no-referrer",
    "Code + PKCE · iss · sub",
    "The OAuth Dance recap · Authorization Code + PKCE · clean DNS",
]

CHAPTERS = [
    "1 · COLD OPEN",
    "2 · THE FLAW",
    "3 · THE DANCE",
    "4 · PERMISSION ≠ IDENTITY",
    "5 · IMPLICIT vs PKCE",
    "6 · THE WALKTHROUGH",
    "7 · QUIZ · TOKEN REPLAY",
    "8 · REDIRECT_URI",
    "9 · TAKEOVER PATTERNS",
    "10 · PROVIDER SSRF",
    "11 · DETECTION",
    "12 · VERIFICATION",
    "13 · LOCKDOWN",
    "14 · QUIZ · THE PATCH",
    "15 · RECAP",
]


SHOT_CYCLE = ["wide", "push-l", "macro", "push-r", "top", "drift", "bottom", "macro"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep", "count": "pulse"}

# Per-beat RELATIVE durations (PACE MANDATE: 3-4 s beats; the critic's A3/A8
# fixes need an explicit 6 s card beat and a 6 s quiz timer). Only blocks that
# need it are listed; everywhere else the block splits evenly into 3-4 s beats.
# The emitter normalises each list to the block's real caption span and snaps
# every boundary to a spoken word.
PACE_WEIGHTS = {
    2: [6, 4, 3, 6, 4, 3, 6, 4, 3, 2, 2, 2, 3],   # A3: one breach per card
    7: [8, 6, 4, 3, 2, 2, 2],                       # A8: 6 s quiz timer
    14: [9, 6, 4, 3, 2, 2, 2, 1],                   # A8: 6 s quiz timer
}


def allocate(block: dict, n: int):
    pools = {e["id"]: list(e["steps"]) for e in block["elements"]}
    taken: dict[str, list] = {e["id"]: [] for e in block["elements"]}
    order = [eid for eid, _ in block["flow"]]
    remaining = n
    for eid, cnt in block["flow"]:
        take = min(cnt, len(pools[eid]))
        taken[eid].extend(pools[eid][:take])
        pools[eid] = pools[eid][take:]
        remaining -= take
    guard = 0
    while remaining > 0:
        moved = False
        for eid in order:
            if pools[eid]:
                taken[eid].append(pools[eid].pop(0))
                remaining -= 1
                moved = True
                if remaining == 0:
                    break
        guard += 1
        if not moved or guard > 200:
            raise SystemExit(f"{block['name']}: not enough steps for {n} beats")
    while remaining < 0:
        # trim surplus from the front element that took the most
        cand = max(order[:-1] or order, key=lambda e: len(taken[e]))
        if not taken[cand]:
            raise SystemExit(f"{block['name']}: cannot trim to {n} beats")
        taken[cand].pop()
        remaining += 1
    seq = []
    for eid in order:
        for st in taken[eid]:
            seq.append((eid, st[0], st[1]))
    assert len(seq) == n, (block["name"], len(seq), n)
    return seq


def build_beats(block: dict, n: int, seq_override: list[str] | None = None) -> list[dict]:
    if seq_override:
        def kind_of(eid: str, gate: str) -> str:
            typ = next(e["type"] for e in block["elements"] if e["id"] == eid)
            if gate.startswith("count."):
                return "count"
            if gate in ("stamp", "difficulty", "masthead", "severity"):
                return "stamp"
            if gate.startswith("line.") and typ in ("CodePanel", "TerminalPanel"):
                return "type"
            return "reveal"
        seq = []
        for item in seq_override:
            eid, gate = item.split(":", 1)
            seq.append((eid, gate, kind_of(eid, gate)))
    else:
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
            **({"visible": visible} if visible else {}),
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
        weights = PACE_WEIGHTS.get(i + 1)
        if weights:
            if len(weights) != n:
                raise SystemExit(f"{b['name']}: {len(weights)} PACE weights vs {n} beats")
            for bt, w in zip(beats, weights):
                bt["dur"] = w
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
            "part": b["part"], "zone": b["zone"], "name": b["name"],
            "chapter": CHAPTERS[i], "context": BLOCK_CONTEXT[i], "layout": b["layout"],
            "elements": elements, "beats": beats,
            **({"plan_sources": b["plan_sources"]} if b.get("plan_sources") else {}),
        })

    plan = {
        "script": SCRIPT,
        "captions": "captions.srt",
        "series": "OAUTH EXPLAINED",
        "version": 4,
        "standard": (
            "SCALE: one scene file per beat; 6-10 specialised components staged per block; "
            "every beat reveals NEW material. Stage strings come only from the VISUAL line or "
            "recorded plan_sources."
        ),
        "blocks": plan_blocks,
    }
    out = HERE / "stage-plan-oauth.json"
    out.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    total_beats = sum(len(b["beats"]) for b in plan_blocks)
    print(f"wrote {out}")
    print(f"blocks={len(plan_blocks)} elements={sum(len(b['elements']) for b in plan_blocks)} beats={total_beats}")
    for i, b in enumerate(plan_blocks, 1):
        types = {e["type"] for e in b["elements"]}
        print(f"  {i:02d} el={len(b['elements'])} beats={len(b['beats']):2d} types={len(types):2d}  {b['name'][:54]}")


if __name__ == "__main__":
    main()
