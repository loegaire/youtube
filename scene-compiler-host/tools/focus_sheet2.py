#!/usr/bin/env python3
"""Per-block worksheet: element gate pools (component order) + beats with the
words whisper heard in each window."""
import json
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from gate_pools import gate_pool  # noqa: E402

plan = json.loads((HERE / "stage-plan-oauth.json").read_text())
man = json.loads((HERE / "out/beat-manifest.json").read_text())
words = json.loads((HERE / "out/words.json").read_text())["words"]


def snippet(el, gate):
    d = el["data"]
    fam, _, idx = gate.partition(".")
    if idx.isdigit():
        i = int(idx)
        keys = {
            "line": ["lines"], "row": ["rows"], "card": ["events", "cards"], "node": ["nodes"],
            "step": ["steps"], "scope": ["scopes"], "src": ["sources"], "count": ["stats"],
            "chip": ["chips"], "bar": ["bars"], "joint": ["joints"], "probe": ["probes"],
            "hop": ["hops"], "pair": ["pairs"], "cookie": ["cookies"], "event": ["events"],
            "lane": ["lanes"], "actor": ["actors"], "stop": ["stops"], "seg": ["segs"],
            "variant": ["variants"], "option": ["options"], "note": ["notes"], "claim": ["claims"],
            "pass": ["passes"], "check": ["passes"], "flaw": ["flaws"],
            "l": ["left"], "r": ["right"], "request": ["request"], "response": ["response"],
            "header": ["headers"], "part": ["parts"],
        }.get(fam, [])
        for k in keys:
            v = d.get(k)
            if isinstance(v, list) and i < len(v):
                row = v[i]
                if isinstance(row, dict):
                    return " · ".join(str(x) for x in row.values())[:80]
                return str(row)[:80]
        return ""
    v = d.get(gate)
    if isinstance(v, list):
        return " · ".join(str(x) for x in v[:3])[:80]
    return (str(v) if v is not None else "")[:80]


want = [int(a) for a in sys.argv[1:]] or list(range(1, 16))
for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
    if bi not in want:
        continue
    print("#" * 110)
    print(f"B{bi:02d} {pb['name']}  ({len(pb['beats'])} beats)")
    for e in pb["elements"]:
        print(f"  [{e['id']}:{e['type']}] " + " | ".join(f"{g}“{snippet(e,g)}”" for g in gate_pool(e)))
    for b in mb["beats"]:
        ws = [w["w"] for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
        print(f"   {b['id']} {b['t0']:6.1f} | {' '.join(ws)}")
