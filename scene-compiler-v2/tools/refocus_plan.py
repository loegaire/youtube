#!/usr/bin/env python3
"""Reassign every beat's focus target from whisper word timestamps.

Proposal pass: greedy interleaving of each element's gate sequence, scored by
the words spoken in the beat window. `--apply` writes focus-map.json and
rebuilds the stage plan's beat sequence (el/reveal/focus), preserving the
authored shot rhythm. Author edits go in focus-map.json directly:
  {"1": ["lab:title", "login:line.0", ...], ...}
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_audit import SYN, STOP, stem, toks  # noqa: E402

GENERIC = STOP | set("""great know like just really thing things lot good bad right wrong actually basically literally
first second third next last part step steps start end way case point thing today series video videos watch look
""".split())


def gate_text(el: dict, gate: str) -> str:
    d = el["data"]
    bits = [gate.replace(".", " ")]
    m = gate.rsplit(".", 1)
    if len(m) == 2 and m[1].isdigit():
        i = int(m[1])
        for k, v in d.items():
            if isinstance(v, list) and i < len(v):
                row = v[i]
                if isinstance(row, dict):
                    bits += [str(x) for x in row.values()]
                else:
                    bits.append(str(row))
    if gate in d:
        bits.append(str(d[gate]))
    for k in ("title", "headline", "url", "path", "stamp", "text", "label", "name"):
        if k in d and isinstance(d[k], str):
            bits.append(d[k])
    if isinstance(d.get("lines"), list):
        bits += [str(x) for x in d["lines"]]
    if isinstance(d.get("rows"), list):
        for r in d["rows"][:6]:
            bits += [str(x) for x in (r.values() if isinstance(r, dict) else [r])]
    return " ".join(bits)


FAM_KEYS = ("rows", "lines", "steps", "events", "cards", "nodes", "scopes", "sources", "stats",
            "chips", "bars", "joints", "probes", "hops", "pairs", "cookies", "lanes", "actors",
            "stops", "segments", "variants", "options", "notes", "claims", "flaws", "items")


def gate_pool(el: dict) -> list[str]:
    """All gates the element can reveal, in component order (best effort)."""
    typ = el["type"].removesuffix("El")
    d = el["data"]
    pool = []
    fams = []  # (prefix, count)
    for k in FAM_KEYS:
        if isinstance(d.get(k), list) and d[k]:
            fams.append(k)
    single = {
        "masthead": ["ArticleCard"], "date": ["ArticleCard", "VendorNotice"],
        "headline": ["ArticleCard"], "url": ["BrowserPage", "FragmentViewer", "UrlInspector", "BrowserExchange"],
        "title": ["BrowserPage", "LabCard", "VendorNotice"], "difficulty": ["LabCard"],
        "blurb": ["LabCard"], "creds": ["LabCard"], "cta": ["LabCard"],
        "token": ["TokenCard", "GateScene"], "note": ["TokenCard"], "string": ["TokenCard"],
        "table": ["HttpHistory", "StatusTable"], "edit": ["RequestEditor"],
        "edit_gate": ["RequestEditor"], "status": ["ResponsePanel"], "body": ["ResponsePanel"],
        "request": ["BrowserExchange"], "response": ["BrowserExchange"],
        "band": ["DanceBand"], "key": ["KeyringScene"], "blocked": ["KeyringScene"],
        "ring": ["KeyringScene"], "scene": ["KeyringScene"], "slot": ["GateScene"], "id": ["GateScene"],
        "banner": ["GateScene", "RuleBanner"], "claims": ["ClaimTable"], "jwt": ["JwtInspector"],
        "text": ["RuleBanner"], "gate": ["GateSimulator"], "lanes": ["FlowLanes"],
        "question": ["QuizCard"], "timer": ["QuizCard"], "answer": ["QuizCard"],
        "verdict": ["VerdictCard"], "reason": ["VerdictCard"], "detail": ["VerdictCard"],
        "left": ["DiffPanel"], "right": ["DiffPanel"], "target": ["CsrfFrame"], "iframe": ["CsrfFrame"],
        "state": ["CsrfFrame"], "result": ["CsrfFrame"], "quote": ["ResearchQuote"],
        "attribution": ["ResearchQuote"], "chain": ["KillChain", "RedirectChain"],
        "name": ["AttackCard"], "severity": ["AttackCard"], "precondition": ["AttackCard"],
        "impact": ["AttackCard"], "route": ["RouteScene"], "cmd": ["TerminalPanel"],
        "output": ["TerminalPanel"], "stamp": ["SignoffBoard", "StampCard"], "card": ["StampCard"],
        "surface": ["PeelCard"], "under": ["PeelCard"], "axis": ["TimelineBand"],
        "anchor": ["AnnotationLayer"], "spine": ["ProxyTimeline"], "hash": ["FragmentViewer"],
        "fragment": ["FragmentViewer"], "root": ["DnsZone"], "code": ["CodePanel"],
        "box": ["CodePanel"], "allow": ["ConsentSheet"], "path": ["TokenJourney"],
    }
    fam_prefix = {"rows": "row", "lines": "line", "steps": "step", "events": "card", "cards": "card",
                  "nodes": "node", "scopes": "scope", "sources": "src", "stats": "count",
                  "chips": "chip", "bars": "bar", "joints": "joint", "probes": "probe",
                  "hops": "hop", "pairs": "pair", "cookies": "cookie", "lanes": "lane",
                  "actors": "actor", "stops": "stop", "segments": "seg", "variants": "variant",
                  "options": "option", "notes": "note", "claims": "claim", "flaws": "flaw"}
    for k in fams:
        pref = fam_prefix[k]
        pool += [f"{pref}.{i}" for i in range(len(d[k]))]
    for g, types in single.items():
        if typ in types:
            pool.append(g)
    # de-dup keeping order
    out = []
    for g in pool:
        if g not in out:
            out.append(g)
    return out


def score(gate: str, gtoks: set[str], want: set[str]) -> float:
    if not want:
        return 0.0
    hit = 0.0
    for t in want:
        if t in gtoks:
            hit += 1.0
    return hit / min(len(want), 5)


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--map", default=str(HERE / "focus-map.json"))
    args = ap.parse_args()

    plan = json.loads((HERE / "stage-plan-oauth.json").read_text())
    man = json.loads((HERE / "out/beat-manifest.json").read_text())
    words = json.loads((HERE / "out/words.json").read_text())["words"]

    out_map = {}
    if Path(args.map).exists():
        out_map = json.loads(Path(args.map).read_text())

    report = []
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        pools = {e["id"]: gate_pool(e) for e in pb["elements"]}
        gtext = {(e["id"], g): set(toks(gate_text(e, g))) for e in pb["elements"] for g in pools[e["id"]]}
        n = len(pb["beats"])
        seq = []
        defaults = out_map.get(str(bi))
        if defaults:
            seq = list(defaults)
        else:
            pos = {e: 0 for e in pools}
            last = None
            for k in range(n):
                b = mb["beats"][k]
                ws = [w for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
                want = set().union(*[set(toks(w["w"])) for w in ws]) if ws else set()
                want = {t for t in want if t not in GENERIC and len(t) >= 3}
                best, best_s = None, -1.0
                for eid, pool in pools.items():
                    if pos[eid] >= len(pool):
                        continue
                    g = pool[pos[eid]]
                    s = score(g, gtext[(eid, g)], want)
                    if eid == last:
                        s += 0.25  # continuity prior
                    if s > best_s:
                        best, best_s = (eid, g), s
                if best is None:
                    break
                seq.append(f"{best[0]}:{best[1]}")
                pos[best[0]] += 1
                last = best[0]
        if len(seq) != n:
            print(f"B{bi:02d} map has {len(seq)} entries, need {n}", file=sys.stderr)
            seq = seq[:n] + [f"{pb['elements'][0]['id']}:{pools[pb['elements'][0]['id']][0]}"] * max(0, n - len(seq))
        out_map[str(bi)] = seq
        print(f"B{bi:02d} " + " ".join(seq))

    if args.apply:
        Path(args.map).write_text(json.dumps(out_map, indent=1))
        print(f"wrote {args.map}")


if __name__ == "__main__":
    main()
