#!/usr/bin/env python3
"""Per-block worksheet: element gate pools (canonical order) + beats with the
words whisper heard in each window. Author focus maps from this."""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
plan = json.loads((HERE / "stage-plan-oauth.json").read_text())
man = json.loads((HERE / "out/beat-manifest.json").read_text())
words = json.loads((HERE / "out/words.json").read_text())["words"]

FAM = {
    "row": ("rows", "steps", "items", "claims"), "line": ("lines",), "card": ("events", "cards"),
    "node": ("nodes",), "step": ("steps",), "scope": ("scopes",), "src": ("sources",),
    "count": ("stats",), "chip": ("chips",), "bar": ("bars",), "joint": ("joints",),
    "probe": ("probes",), "hop": ("hops",), "pair": ("pairs",), "cookie": ("cookies",),
    "event": ("events",), "lane": ("lanes",), "actor": ("actors",), "stop": ("stops",),
    "seg": ("segments",), "variant": ("variants",), "option": ("options",), "note": ("notes",),
    "claim": ("claims",), "pass": ("passes",), "check": ("checks",), "flaw": ("flaws",),
}
SINGLE = {
    "LabCard": ["title", "difficulty", "blurb", "creds", "cta"],
    "BrowserPage": ["url", "title", "page", "chrome"],
    "RequestEditor": ["line.0", "line.1", "line.2", "edit"],
    "TokenCard": ["token", "note", "string"],
    "DanceBand": ["band"],
    "KeyringScene": ["key", "blocked", "ring", "scene"],
    "GateScene": ["token", "slot", "id", "banner"],
    "ClaimTable": ["claims"],
    "JwtInspector": ["jwt"],
    "RuleBanner": ["text", "banner"],
    "GateSimulator": ["gate"],
    "FlowLanes": ["lanes"],
    "QuizCard": ["question", "timer", "answer"],
    "VerdictCard": ["verdict", "reason", "detail"],
    "DiffPanel": ["left", "right"],
    "CsrfFrame": ["target", "iframe", "state", "result"],
    "ResearchQuote": ["quote", "attribution"],
    "KillChain": ["chain"],
    "ImpactMeter": [],
    "AttackCard": ["name", "severity", "precondition", "impact"],
    "RouteScene": ["route"],
    "TerminalPanel": ["cmd", "output"],
    "SignoffBoard": ["stamp"],
    "LockBench": [],
    "Checklist": [],
    "PeelCard": ["surface", "under"],
    "StampCard": ["stamp", "card"],
    "CounterBoard": [],
    "TimelineBand": ["axis"],
    "SourceRail": [],
    "EvidenceTable": [],
    "VendorNotice": ["title", "date"],
    "AnnotationLayer": ["anchor"],
    "ArticleCard": ["masthead", "date", "headline"],
    "HttpHistory": ["table"],
    "StatusTable": ["table"],
    "ProxyTimeline": ["spine"],
    "ProbeTable": [],
    "HeaderInspector": [],
    "RedirectChain": ["chain"],
    "UrlInspector": ["url"],
    "FragmentViewer": ["hash", "url", "fragment"],
    "CookieJar": [],
    "SessionTable": [],
    "ActorGraph": [],
    "FlowLanes": ["lanes"],
    "PayloadEditor": [],
    "DnsZone": ["root"],
    "CodePanel": ["code", "box"],
    "ResponsePanel": ["status", "body"],
    "BrowserExchange": ["url", "request", "response"],
    "ScopeMatrix": [],
    "ConsentSheet": ["allow"],
    "TokenJourney": ["path"],
    "StepLadder": [],
}


def pool(el):
    typ, d = el["type"].removesuffix("El"), el["data"]
    out = []
    # numbered families from the data lists
    for fam, keys in FAM.items():
        n = 0
        for k in keys:
            if isinstance(d.get(k), list):
                n = max(n, len(d[k]))
        if n:
            out += [f"{fam}.{i}" for i in range(n)]
    out += SINGLE.get(typ, [])
    return out


def snippet(el, gate):
    d = el["data"]
    m = gate.rsplit(".", 1)
    if len(m) == 2 and m[1].isdigit():
        i = int(m[1])
        for k in FAM.get(m[0], ()):
            if isinstance(d.get(k), list) and i < len(d[k]):
                v = d[k][i]
                return " · ".join(str(x) for x in (v.values() if isinstance(v, dict) else [v]))
    v = d.get(gate)
    if v is not None:
        return str(v)[:80]
    return ""


want = [int(a) for a in sys.argv[1:]] or list(range(1, 16))
for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
    if bi not in want:
        continue
    print("#" * 110)
    print(f"B{bi:02d} {pb['name']}  ({len(pb['beats'])} beats)")
    for e in pb["elements"]:
        p = pool(e)
        print(f"  [{e['id']}:{e['type']}] " + " , ".join(f"{g}“{snippet(e,g)[:34]}”" for g in p))
    print("  -- beats --")
    for b in mb["beats"]:
        ws = [w["w"] for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
        print(f"   {b['id']} {b['t0']:6.1f} | {b['el']:<9} | {' '.join(ws)}")
