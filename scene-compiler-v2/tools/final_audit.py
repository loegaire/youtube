#!/usr/bin/env python3
"""Final per-beat focus verdict: frame -> amber box -> OCR the box -> compare
with the words spoken in the beat window and with the gate actually focused."""
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_audit import SYN, STOP, cue_box, fuzzy_in, ocr, toks  # noqa: E402
from focus_geom import pose  # noqa: E402

KEYS = {"line": "lines", "row": "rows", "card": "events", "node": "nodes", "step": "steps",
        "scope": "scopes", "src": "sources", "count": "stats", "chip": "chips", "bar": "bars",
        "joint": "joints", "probe": "probes", "hop": "hops", "pair": "pairs", "cookie": "cookies",
        "event": "events", "lane": "lanes", "actor": "actors", "stop": "stops", "seg": "segs",
        "variant": "variants", "option": "options", "note": "notes", "claim": "claims",
        "pass": "passes", "check": "passes", "flaw": "flaws", "header": "headers", "part": "parts"}


def gate_text(plan, bi, eid, gate):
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
            bits.append(" · ".join(str(x) for x in row.values()) if isinstance(row, dict) else str(row) if row else gate)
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


def expand(ts):
    out = set(ts)
    for t in list(ts):
        if t in SYN:
            out |= toks(SYN[t])
    return out


def norm(s):
    return re.sub(r"[^a-z0-9]", "", (s or "").lower())


def main():
    rows = json.loads((HERE / "qa-focus/post/verdicts.json").read_text())  # beat list + words
    plan = json.loads((HERE / "stage-plan-oauth.json").read_text())
    man = json.loads((HERE / "out/beat-manifest.json").read_text())
    words = json.loads((HERE / "out/words.json").read_text())["words"]
    tag = sys.argv[1] if len(sys.argv) > 1 else "post"
    res = []
    for i, r in enumerate(rows):
        png = HERE / f"qa-focus/{tag}/frames/f_{i:06d}.png"
        box = cue_box(png)
        txt = ""
        if box:
            txt, _ = ocr(png, box, up=2)
            if len(txt) < 8:
                t2, _ = ocr(png, box, up=3)
                if len(t2) > len(txt):
                    txt = t2
        ws = [w for w in words if r["t0"] <= (w["start"] + w["end"]) / 2 < r["t1"]]
        said = " ".join(w["w"] for w in ws)
        S = expand({t for t in set().union(*[toks(w["w"]) for w in ws]) if t not in STOP and len(t) >= 3})
        gt = gate_text(plan, r["block"], r["el"], r["reveal"])
        G = expand(set(toks(gt)))
        O = expand(set(toks(txt)))
        s_gate = len({t for t in O if fuzzy_in(t, G)}) / max(1, min(len(G), 5))
        s_words = len({t for t in S if fuzzy_in(t, G | O)}) / max(1, min(len(S), 4))
        ratio = SequenceMatcher(None, norm(txt), norm(gt)).ratio()
        els = man["blocks"][r["block"] - 1]["elements"]
        fr = next(e["frame"] for e in els if e["id"] == r["el"])
        sc, px, py = pose(r, els)
        ex0, ex1 = (fr["x"] - fr["w"] / 2) * sc + px + 960, (fr["x"] + fr["w"] / 2) * sc + px + 960
        ey0, ey1 = (fr["y"] - fr["h"] / 2) * sc + py + 540, (fr["y"] + fr["h"] / 2) * sc + py + 540
        inside = bool(box) and ex0 - 40 <= (box[0] + box[2]) / 2 <= ex1 + 40 and ey0 - 40 <= (box[1] + box[3]) / 2 <= ey1 + 40
        if not box:
            verdict, why = "NO-FOCUS", "no amber focus frame in frame"
        elif not inside:
            verdict, why = "MISMATCH", "focus frame outside the focused element"
        elif len(G) <= 3 and len(txt) < 6:
            verdict, why = "MATCH", "visual gate"
        elif ratio >= 0.42 or s_gate >= 0.3 or (s_words >= 0.5 and s_gate >= 0.15):
            verdict, why = "MATCH", ""
        elif len(txt) < 6 and s_words >= 0.5:
            verdict, why = "MATCH", "unreadable region, words->gate"
        else:
            verdict, why = "MISMATCH", f"text does not match gate (ratio {ratio:.2f}, ocr/gate {s_gate:.2f})"
        res.append({**{k: r[k] for k in ("block", "id", "t0", "t1", "el", "reveal", "shot", "cap")},
                    "said": said, "gate_text": gt, "box": box, "inside": inside,
                    "ocr": txt, "ratio": round(ratio, 2), "words": round(s_words, 2),
                    "gate": round(s_gate, 2), "verdict": verdict, "why": why})
        if i % 30 == 0:
            print(f"  {i + 1}/261", flush=True)
    (HERE / f"qa-focus/{tag}/final-audit.json").write_text(json.dumps(res, indent=1, ensure_ascii=False))
    from collections import Counter
    c = Counter(x["verdict"] for x in res)
    print("FINAL", dict(c))
    per = {}
    for x in res:
        if x["verdict"] != "MATCH":
            per.setdefault(x["block"], []).append(f"{x['id']}:{x['el']}:{x['reveal']}")
    for b in sorted(per):
        print(f"B{b:02d}", len(per[b]), " ".join(per[b]))
    print("--- non-MATCH detail ---")
    for x in res:
        if x["verdict"] != "MATCH":
            print(f"B{x['block']:02d} {x['id']} {x['el']}:{x['reveal']} {x['why']} | said={x['said'][:40]!r} "
                  f"| gate={x['gate_text'][:36]!r} | ocr={x['ocr'][:40]!r}")


if __name__ == "__main__":
    main()
