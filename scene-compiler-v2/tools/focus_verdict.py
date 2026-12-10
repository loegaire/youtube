#!/usr/bin/env python3
"""Offline verdict pass over a captured audit: combine geometry (amber box on
the focused element) with OCR-vs-gate and words-vs-gate similarity."""
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_audit import SYN, STOP, fuzzy_in, toks  # noqa: E402

rows = json.loads((HERE / "qa-focus/post/audit.json").read_text())["rows"]
plan = json.loads((HERE / "stage-plan-oauth.json").read_text())
words = json.loads((HERE / "out/words.json").read_text())["words"]

KEYS = {"line": "lines", "row": "rows", "card": "events", "node": "nodes", "step": "steps",
        "scope": "scopes", "src": "sources", "count": "stats", "chip": "chips", "bar": "bars",
        "joint": "joints", "probe": "probes", "hop": "hops", "pair": "pairs", "cookie": "cookies",
        "event": "events", "lane": "lanes", "actor": "actors", "stop": "stops", "seg": "segs",
        "variant": "variants", "option": "options", "note": "notes", "claim": "claims",
        "pass": "passes", "check": "passes", "flaw": "flaws", "header": "headers", "part": "parts",
        "l": "left", "r": "right"}


def gate_text(bi, eid, gate):
    el = next(e for e in plan["blocks"][bi - 1]["elements"] if e["id"] == eid)
    d = el["data"]
    bits = []
    fam, _, ix = gate.partition(".")
    if ix.isdigit():
        i = int(ix)
        if fam == "line" and isinstance(d.get("output"), list):
            bits.append(str(d["output"][i]) if i < len(d["output"]) else gate)
        elif fam in ("l", "r"):
            side = d.get("left" if fam == "l" else "right", {})
            lines = side.get("lines", [])
            bits.append(str(lines[i]) if i < len(lines) else gate)
        elif fam == "scope" and isinstance(d.get("rows"), list):
            row = d["rows"][i] if i < len(d["rows"]) else None
            bits.append(str(row) if row else gate)
        else:
            arr = d.get(KEYS.get(fam, fam))
            if isinstance(arr, list) and i < len(arr):
                v = arr[i]
                bits += [str(x) for x in (v.values() if isinstance(v, dict) else [v])]
            else:
                bits.append(gate.replace(".", " "))
    else:
        v = d.get(gate)
        if isinstance(v, str):
            bits.append(v)
        elif isinstance(v, list):
            bits += [str(x) for x in v[:3]]
        else:
            bits.append(gate)
    return " ".join(bits)


def norm(s):
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def expand(ts):
    out = set(ts)
    for t in list(ts):
        if t in SYN:
            out |= toks(SYN[t])
    return out


bad = []
stats = {"MATCH": 0, "MISMATCH": 0, "NO-FOCUS": 0}
for r in rows:
    ws = [w for w in words if r["t0"] <= (w["start"] + w["end"]) / 2 < r["t1"]]
    said = " ".join(w["w"] for w in ws)
    S = expand({t for t in set().union(*[toks(w["w"]) for w in ws]) if t not in STOP and len(t) >= 3})
    gt = gate_text(r["block"], r["el"], r["reveal"])
    G = expand(set(toks(gt)))
    O = expand(set(toks(r.get("ocr", ""))))
    s_words = len({t for t in S if fuzzy_in(t, G)}) / max(1, min(len(S), 4))
    s_gate = len({t for t in O if fuzzy_in(t, G)}) / max(1, min(len(G), 5))
    ratio = SequenceMatcher(None, norm(r.get("ocr", "")), norm(gt)).ratio()
    inside = r.get("inside", False)
    box = r.get("box")
    if not box:
        verdict, why = "NO-FOCUS", "no amber box"
    elif not inside:
        verdict, why = "MISMATCH", f"box outside element {box}"
    elif len(G) <= 3 and len(r.get("ocr", "")) < 6:
        verdict, why = "MATCH", "visual gate"
    elif s_gate >= 0.3 or ratio >= 0.42 or (s_words >= 0.5 and s_gate >= 0.15):
        verdict, why = "MATCH", ""
    elif len(r.get("ocr", "")) < 6 and s_words >= 0.5:
        verdict, why = "MATCH", "unreadable-ocr, words->gate"
    else:
        verdict, why = "MISMATCH", f"ocr/gate={s_gate:.2f} ratio={ratio:.2f} words={s_words:.2f}"
    stats[verdict] += 1
    r["_verdict"], r["_why"], r["_words"], r["_gate"] = verdict, why, round(s_words, 2), round(s_gate, 2)
    if verdict != "MATCH":
        bad.append(r)

print("VERDICTS", stats)
for r in bad:
    print(f"B{r['block']:02d} {r['id']} {r['el']}:{r['reveal']:<11} {r['_why']}  "
          f"| said: {r['said'][:58]!r} | gate: {gate_text(r['block'], r['el'], r['reveal'])[:58]!r} "
          f"| ocr: {r.get('ocr','')[:46]!r} | w={r['_words']} space")
Path(HERE / "qa-focus/post/verdicts.json").write_text(json.dumps(rows, indent=0))
