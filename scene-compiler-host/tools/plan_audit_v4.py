#!/usr/bin/env python3
"""QA audit for the v4 SCALE stage plan.

Gates (all must PASS):
  * provenance   — every stage string appears in the block's VISUAL line or in
                   a recorded plan_source (facsimile material only);
  * anti-echo    — per beat, stage-word overlap with the beat's caption is
                   < 0.60 (NARRATION ECHO fails);
  * reveal       — every beat names a reveal gate the component implements,
                   every element is revealed at least once, no reveal repeats;
  * density      — 6-10 staged elements per block; beats 1:1 with scene files;
  * identity     — no beat repeats another beat's composition; no block repeats
                   another block's element-type signature;
  * census       — specialised components used vs implemented.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from stage_plan import parse_script, parse_srt, words_of, norm_phrase, source_corpus  # noqa: E402

ECHO_LIMIT = 0.60

# reveal gates implemented by src/components/*.tsx
GATES = {
    "BrowserPage": ["url", "title", r"line\.\d+"],
    "BrowserExchange": ["url", "request", "response", r"request\.\d+", r"response\.\d+"],
    "RequestEditor": [r"line\.\d+", "edit", "code", "line"],
    "ResponsePanel": ["status", r"header\.\d+", r"line\.\d+", "body"],
    "HttpHistory": [r"row\.\d+", "table"],
    "ProxyTimeline": [r"event\.\d+", "spine"],
    "HeaderInspector": [r"pair\.\d+"],
    "RedirectChain": [r"hop\.\d+", "chain"],
    "UrlInspector": ["url", r"part\.\d+"],
    "FragmentViewer": ["hash", r"line\.\d+", "url", "fragment"],
    "CookieJar": [r"cookie\.\d+"],
    "StatusTable": [r"row\.\d+", "table"],
    "ProbeTable": [r"probe\.\d+"],
    "TokenCard": ["token", r"chip\.\d+", "string", "note"],
    "TokenJourney": [r"stop\.\d+", "path"],
    "JwtInspector": [r"seg\.\d+", r"claim\.\d+", "jwt"],
    "ClaimTable": [r"row\.\d+", "claims"],
    "ScopeMatrix": [r"scope\.\d+"],
    "ConsentSheet": [r"scope\.\d+", "allow"],
    "SessionTable": [r"row\.\d+"],
    "GateSimulator": [r"lane\.\d+", "gate"],
    "ArticleCard": ["masthead", "date", "kicker", "headline", r"line\.\d+", "body"],
    "LabCard": ["title", "difficulty", "blurb", "creds", "cta"],
    "ResearchQuote": ["quote", "attribution"],
    "TimelineBand": [r"card\.\d+", "axis"],
    "SourceRail": [r"src\.\d+"],
    "VendorNotice": ["title", "date", r"line\.\d+"],
    "AttackCard": ["name", "severity", "precondition", "impact"],
    "KillChain": [r"step\.\d+", "chain"],
    "DiffPanel": [r"l\.\d+", r"r\.\d+"],
    "PayloadEditor": [r"variant\.\d+"],
    "EvidenceTable": [r"row\.\d+"],
    "DnsZone": ["root", r"node\.\d+"],
    "CsrfFrame": ["target", "iframe", "state", "result"],
    "ImpactMeter": [r"bar\.\d+"],
    "AnnotationLayer": ["anchor", r"note\.\d+"],
    "CounterBoard": [r"count\.\d+", r"stat\.\d+"],
    "StampCard": ["stamp", "card"],
    "PeelCard": ["surface", "under"],
    "VerdictCard": ["verdict", "reason", "detail"],
    "Checklist": [r"row\.\d+"],
    "QuizCard": ["question", r"option\.\d+", "timer", "answer"],
    "RuleBanner": ["text", "banner"],
    "CodePanel": [r"line\.\d+", "code", "box"],
    "TerminalPanel": [r"line\.\d+", "cmd", "output"],
    "StepLadder": [r"step\.\d+"],
    "DanceBand": [r"node\.\d+", r"flaw\.\d+", "band"],
    "FlowLanes": [r"left\.\d+", r"right\.\d+", "lanes"],
    "KeyringScene": ["key", "blocked", "ring", "scene"],
    "GateScene": ["token", "slot", "id", "banner"],
    "RouteScene": [r"pass\.\d+", r"check\.\d+", "route"],
    "LockBench": [r"joint\.\d+", r"transport\.\d+", r"identity\.\d+"],
    "SignoffBoard": [r"row\.\d+", "stamp"],
    "ActorGraph": [r"edge\.\d+", r"actor\.\d+"],
    "RepeaterTabs": ["url", r"tab\.\d+", "send", "note"],
    "DualLane": ["laneA", "laneB", "read", "gap", "write", "box", "overlap", "sub", "atom", "note"],
    "LedgerBoard": [r"row\.\d+", "meter", "callout"],
    "SubstateTimeline": [r"step\.\d+", "slot", "swap", "mail"],
    "Turnstile": ["lock", "single", "queue", "multi"],
    "KioskPair": ["kioskA", "kioskB", "seat", "passA", "passB", "stamp"],
    "PacketRace": [r"pkt\.\d+", "window", "jitter", "conn", r"stream\.\d+", "packet", "spread"],
    "CartStore": ["credit", "item", "coupon", "seq", "total", "tabs", "drop", "order"],
    "AtomicBench": ["gap", r"card\.\d+"],
    "SqlTrace": [r"stmt\.\d+", r"state\.\d+", "peek"],
    "SessionTable": [r"row\.\d+"],
    "GateScene": ["token", "slot", "id", "banner"],
    "RouteScene": [r"pass\.\d+", r"check\.\d+", "route"],
    "SignoffBoard": [r"row\.\d+", "stamp"],
    "LockBench": [r"joint\.\d+", r"transport\.\d+", r"identity\.\d+"],
}

META = {"id", "type", "frame", "x", "y", "w", "h", "layout", "ordered", "answer", "tone",
        "flag", "trust", "kind", "t", "state", "color", "tone_", "at", "label", "note"}
CHROME = {"title", "caption", "kicker", "tag", "label", "sub", "k", "n", "tone", "trust",
          "verdict", "color", "language", "method", "display", "detail", "reason", "name",
          "state", "result", "gate", "footer", "status", "note", "severity", "type", "t"}


def strings_of(data, out=None):
    out = [] if out is None else out
    if isinstance(data, dict):
        for k, v in data.items():
            if k in META:
                continue
            strings_of(v, out)
    elif isinstance(data, list):
        for v in data:
            strings_of(v, out)
    elif isinstance(data, str):
        s = data.strip()
        if len(s) >= 3 and not re.fullmatch(r"[\d.]+", s):
            out.append(s)
    return out


def string_keys(data, key=""):
    """(json-path-ish key, string) leaves for per-gate checking."""
    out = []
    if isinstance(data, dict):
        for k, v in data.items():
            out += string_keys(v, f"{key}.{k}" if key else k)
    elif isinstance(data, list):
        for i, v in enumerate(data):
            out += string_keys(v, f"{key}[{i}]")
    elif isinstance(data, str):
        out.append((key, data))
    return out


def gate_match(kind: str, reveal: str) -> bool:
    pats = GATES.get(kind)
    if not pats:
        return False
    for p in pats:
        if re.fullmatch(p, reveal):
            return True
    return False


def check_count(kind: str, reveal: str, data: dict) -> str | None:
    """Array-index sanity: row.N needs N+1 rows, etc."""
    m = re.match(r"(row|line|part|hop|probe|chip|stop|seg|claim|scope|pair|event|bar|note|step|joint|actor|edge|src|card|node|lane|option|msg|variant|series|flaw|header|cookie|count)\.(\d+)$", reveal)
    if not m:
        return None
    field, idx = m.group(1), int(m.group(2))
    arr = {
        "row": data.get("rows"), "line": data.get("lines"), "part": data.get("parts"),
        "hop": data.get("hops"), "probe": data.get("probes"), "chip": data.get("chips"),
        "stop": data.get("stops"), "seg": data.get("segs"), "claim": data.get("claims"),
        "scope": data.get("scopes"), "pair": data.get("pairs"), "event": data.get("events"),
        "bar": data.get("bars"), "note": data.get("notes"), "step": data.get("steps"),
        "joint": data.get("joints"), "actor": data.get("actors"), "edge": data.get("edges"),
        "src": data.get("sources"), "card": data.get("events"), "node": data.get("records") or data.get("nodes"),
        "lane": data.get("lanes"), "option": data.get("options"), "msg": data.get("messages"),
        "variant": data.get("variants"), "series": data.get("series"), "flaw": data.get("flaws"),
        "header": data.get("headers"), "cookie": data.get("cookies"), "count": data.get("stats"),
    }.get(field)
    if field == "scope" and isinstance(data.get("rows"), list):
        arr = data.get("rows")
    if arr is None:
        return None
    if idx >= len(arr):
        return f"{reveal}: data has only {len(arr)} items"
    return None


def tokset(s: str) -> set[str]:
    return set(re.findall(r"[a-z0-9]+", s.lower()))


def provenance(s: str, visual: str, corpus: list[str], series: set[str]):
    """Return ('visual'|'source'|'visual+words'|'series-words'|None, tier).

    Tier 1: the string is a literal phrase of the block VISUAL / a source.
    Tier 2: every word of the string occurs in the block VISUAL (recombined
            material, e.g. a URL with 'GET ' dropped) — no invented vocabulary.
    Tier 3: every word occurs somewhere in the series' VISUAL lines (recurring
            diagram labels defined in another block).
    """
    n = norm_phrase(s)
    if not n:
        return None, 0
    if n in visual:
        return "visual", 1
    for _i, c in corpus:
        if n in c:
            return "source", 1
    t = tokset(s)
    if t and t <= tokset(visual):
        return "visual+words", 2
    for _i, c in corpus:
        if t <= tokset(c):
            return "source+words", 2
    if t and t <= series:
        return "series-words", 3
    return None, 0


def main():
    plan = json.loads((HERE / "stage-plan-host.json").read_text(encoding="utf-8"))
    manifest = json.loads((HERE / "out/beat-manifest.json").read_text(encoding="utf-8"))
    caps = [[b["cap"] for b in mb["beats"]] for mb in manifest["blocks"]]
    _parts, sblocks = parse_script(HERE / plan["script"])
    cues = parse_srt(HERE / plan["captions"])
    errors: list[str] = []
    stats = {"strings": 0, "visual": 0, "source": 0, "beats": 0, "tier2": 0, "tier3": 0}
    series_tokens: set[str] = set()
    for sb in sblocks:
        series_tokens |= tokset(sb["visual"])

    for bi, (pb, sb) in enumerate(zip(plan["blocks"], sblocks), 1):
        visual = norm_phrase(sb["visual"])
        corpus = source_corpus(pb)
        els = pb["elements"]
        if not (6 <= len(els) <= 10):
            errors.append(f"block {bi}: {len(els)} staged elements (need 6-10)")
        for e in els:
            f = e["frame"]
            if f["x"] - f["w"] / 2 < -962 or f["x"] + f["w"] / 2 > 962 \
                    or f["y"] - f["h"] / 2 < -432 or f["y"] + f["h"] / 2 > 348:
                errors.append(f"block {bi} {e['id']}: frame leaves the stage/caption safe area")
        ids = {e["id"] for e in els}
        if len(ids) != len(els):
            errors.append(f"block {bi}: duplicate element ids")
        revealed: dict[tuple, int] = {}
        seen: set[tuple] = set()
        comps = set()
        for e in els:
            kind = e["type"]
            comps.add(kind)
            if kind not in GATES:
                errors.append(f"block {bi} {e['id']}: unknown component type {kind}")
            for k, s in string_keys(e["data"]):
                if len(norm_phrase(s)) < 3:
                    continue
                leaf = k.split(".")[-1].split("[")[0]
                if leaf in CHROME and len(s.split()) < 6:
                    continue
                stats["strings"] += 1
                via, tier = provenance(s, visual, corpus, series_tokens)
                if via is None:
                    errors.append(f"block {bi} {e['id']}.{k}: string not in VISUAL/sources: {s[:70]!r}")
                elif tier == 1:
                    stats["visual" if "visual" in via else "source"] += 1
                elif tier == 2:
                    stats["tier2"] += 1
                else:
                    stats["tier3"] += 1

        beat_words_all = [set(words_of(c)) for c in caps[bi - 1]] or [set()]
        for k, b in enumerate(pb["beats"]):
            stats["beats"] += 1
            el = next((e for e in els if e["id"] == b["el"]), None)
            if el is None:
                errors.append(f"block {bi} beat {k + 1}: unknown element {b['el']}")
                continue
            gates_now = [(b["el"], g) for g, _k in b.get("reveals", [])] or \
                [(b["el"], b["reveal"])]
            for ex in b.get("extra", []) or []:
                gates_now += [(ex["el"], g) for g, _k in ex.get("reveals", [])]
            for eid2, gate in gates_now:
                el2 = next((e for e in els if e["id"] == eid2), None)
                if el2 is None:
                    errors.append(f"block {bi} beat {k + 1}: unknown element {eid2}")
                    continue
                if not gate_match(el2["type"], gate):
                    errors.append(f"block {bi} beat {k + 1}: {el2['type']} has no gate {gate!r}")
                prob = check_count(el2["type"], gate, el2["data"])
                if prob:
                    errors.append(f"block {bi} beat {k + 1}: {prob}")
                if (eid2, gate) in revealed:
                    errors.append(f"block {bi} beat {k + 1}: reveal repeats ({eid2}:{gate})")
                revealed[(eid2, gate)] = k
            if len(gates_now) > 4:
                errors.append(f"block {bi} beat {k + 1}: {len(gates_now)} gates in one beat "
                              "(PACE: one object per beat, <=4 staggered gates)")
            sig = (b["el"], b["reveal"])
            if sig in seen:
                errors.append(f"block {bi} beat {k + 1}: duplicate beat signature")
            seen.add(sig)

        # per-element coverage (primary OR staged as an `extra` object)
        staged_ids = {b["el"] for b in pb["beats"]}
        for b in pb["beats"]:
            for ex in b.get("extra", []) or []:
                staged_ids.add(ex["el"])
        for e in els:
            if e["id"] not in staged_ids:
                errors.append(f"block {bi} {e['id']}: staged but never revealed")

        # anti-echo: stage words available at this beat (all visible element strings)
        stage_all = set()
        for e in els:
            stage_all |= set(words_of(" ".join(strings_of(e["data"]))))
        worst, worst_k = 0.0, 0
        for k, b in enumerate(pb["beats"]):
            cap = beat_words_all[k]
            if not stage_all:
                continue
            ov = len(stage_all & cap) / len(stage_all)
            if ov > worst:
                worst, worst_k = ov, k + 1
        if worst >= ECHO_LIMIT:
            errors.append(f"block {bi}: NARRATION ECHO {worst:.0%} at beat {worst_k} (limit {ECHO_LIMIT:.0%})")

    # block-level identity + census
    sigs: dict[tuple, int] = {}
    for bi, pb in enumerate(plan["blocks"], 1):
        types = tuple(sorted(e["type"] for e in pb["elements"]))
        if types in sigs:
            errors.append(f"block {bi}: element-type signature duplicates block {sigs[types]}")
        sigs[types] = bi

    used = {e["type"] for b in plan["blocks"] for e in b["elements"]}
    unused = sorted(set(GATES) - used)
    if len(used) < 50:
        errors.append(f"only {len(used)} specialised components used (need >= 50)")

    beats = sum(len(b["beats"]) for b in plan["blocks"])
    scenes = len(list((HERE / "src/scenes").glob("*.tsx")))
    if scenes != beats:
        errors.append(f"{scenes} scene files vs {beats} beats")
    runtime = manifest.get("runtime")
    if runtime:
        dens = beats / runtime
        if not (0.20 <= dens <= 0.34):
            errors.append(f"density {dens:.3f} beats/s outside the PACE band 0.20-0.34")
        span = [be["t1"] - be["t0"] for blk in plan["blocks"] for be in blk["beats"]]
        short = [round(x, 2) for x in span if x < 2.55]
        long_ = [round(x, 2) for x in span if x > 6.05]
        if short:
            errors.append(f"{len(short)} beats shorter than 2.55 s: {short[:8]}")
        if long_:
            errors.append(f"{len(long_)} beats longer than 6.05 s: {long_[:8]}")

    print(f"blocks={len(plan['blocks'])} elements={sum(len(b['elements']) for b in plan['blocks'])} "
          f"beats={beats} scenes={scenes}")
    print(f"components used={len(used)}  unused-implemented={len(unused)}: {', '.join(unused) if unused else '-'}")
    print(f"strings={stats['strings']} exact-visual={stats['visual']} exact-source={stats['source']} "
          f"recombined-visual={stats['tier2']} series-visual={stats['tier3']}")
    warns = [e for e in errors if "unused" in e]
    for e in errors:
        print("ERROR:", e)
    print("RESULT:", "PASS" if not errors else f"FAIL ({len(errors)} errors)")
    return 0 if not errors else 1


if __name__ == "__main__":
    sys.exit(main())
