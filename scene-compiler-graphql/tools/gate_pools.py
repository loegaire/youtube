#!/usr/bin/env python3
"""Exact gate pools per element (ordered as the component registers them)."""
from __future__ import annotations


def _n(d, *keys):
    best = 0
    for k in keys:
        v = d.get(k)
        if isinstance(v, list):
            best = max(best, len(v))
    return best


def gate_pool(el: dict) -> list[str]:
    t = el["type"].removesuffix("El")
    d = el["data"]
    fam = lambda p, n: [f"{p}.{i}" for i in range(n)]
    P = {
        "LabCard": ["title", "difficulty", "blurb", "creds", "cta"],
        "ArticleCard": ["masthead", "date", "headline"] + fam("line", min(3, _n(d, "lines"))),
        "ResearchQuote": ["quote", "attribution"],
        "TimelineBand": fam("card", _n(d, "events", "cards")),
        "SourceRail": fam("src", _n(d, "sources")),
        "VendorNotice": ["title", "date"] + fam("line", min(3, _n(d, "lines"))),
        "BrowserPage": ["url", "title"] + fam("line", min(5, _n(d, "lines"))),
        "BrowserExchange": ["url"] + fam("request", _n(d, "request")) + fam("response", _n(d, "response")),
        "RequestEditor": fam("line", min(3, _n(d, "lines"))) + (["edit"] if d.get("edit") else []),
        "ResponsePanel": ["status"] + fam("header", min(6, _n(d, "headers"))) + fam("line", _n(d, "lines")),
        "HttpHistory": fam("row", _n(d, "rows")),
        "ProxyTimeline": fam("event", _n(d, "events")),
        "HeaderInspector": fam("pair", _n(d, "pairs")),
        "RedirectChain": fam("hop", _n(d, "hops")),
        "UrlInspector": ["url"] + fam("part", _n(d, "parts")),
        "FragmentViewer": ["hash"] + fam("line", min(4, _n(d, "lines"))),
        "CookieJar": fam("cookie", _n(d, "cookies")),
        "StatusTable": fam("row", _n(d, "rows")),
        "ProbeTable": fam("probe", _n(d, "probes")),
        "TokenCard": ["token"] + fam("chip", _n(d, "chips")) + (["note"] if d.get("note") else []),
        "TokenJourney": fam("stop", _n(d, "stops")),
        "JwtInspector": fam("seg", min(3, _n(d, "segs"))) + fam("claim", min(4, _n(d, "claims"))),
        "ClaimTable": fam("row", _n(d, "rows")),
        "ScopeMatrix": fam("scope", min(4, _n(d, "rows"))),
        "ConsentSheet": fam("scope", min(4, _n(d, "scopes"))) + ["allow"],
        "SessionTable": fam("row", _n(d, "rows")),
        "GateSimulator": fam("lane", _n(d, "lanes")),
        "AttackCard": ["name", "severity", "precondition", "impact"],
        "KillChain": fam("step", _n(d, "steps")),
        "DiffPanel": fam("l", min(3, len(d.get("left", {}).get("lines", [])))) + fam("r", min(3, len(d.get("right", {}).get("lines", [])))),
        "PayloadEditor": fam("variant", _n(d, "variants")),
        "EvidenceTable": fam("row", _n(d, "rows")),
        "DnsZone": ["root"] + fam("node", _n(d, "records")),
        "CsrfFrame": ["target", "iframe"] + (["state"] if d.get("state") else []) + ["result"],
        "ImpactMeter": fam("bar", _n(d, "bars")),
        "AnnotationLayer": ["anchor"] + fam("note", min(3, _n(d, "notes"))),
        "CounterBoard": fam("count", _n(d, "stats")),
        "StampCard": ["stamp"],
        "PeelCard": ["surface", "under"],
        "VerdictCard": ["verdict", "reason"] + (["detail"] if d.get("detail") else []),
        "Checklist": fam("row", _n(d, "rows")),
        "QuizCard": ["question"] + fam("option", min(3, _n(d, "options"))) + ["timer", "answer"],
        "RuleBanner": ["text"],
        "CodePanel": fam("line", min(9, _n(d, "lines"))),
        "TerminalPanel": fam("line", _n(d, "output")),
        "StepLadder": fam("step", _n(d, "steps")),
        "DanceBand": fam("node", _n(d, "nodes")) + fam("flaw", min(2, _n(d, "flaws"))),
        "FlowLanes": fam("left", min(6, len(d.get("left", {}).get("lines", [])))) + fam("right", min(6, len(d.get("right", {}).get("lines", [])))),
        "KeyringScene": ["key", "blocked", "ring"],
        "GateScene": ["token", "slot", "id", "banner"],
        "RouteScene": fam("pass", _n(d, "passes")) + fam("check", _n(d, "passes")),
        "LockBench": fam("joint", _n(d, "joints")),
        "SignoffBoard": fam("row", _n(d, "rows")) + (["stamp"] if d.get("stamp") else []),
        "ActorGraph": fam("edge", _n(d, "edges")) + fam("actor", _n(d, "actors")),
    }
    return P.get(t, [])
