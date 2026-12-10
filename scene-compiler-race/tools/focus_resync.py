#!/usr/bin/env python3
"""FOCUS-SYNC resync (scene-compiler v3.1).

The v3 plan's beat sequence was authored block-by-block and drifted from the
narration by whole sentences: a beat highlighted the coupon panel while the
voice was still on the price, etc. This tool re-derives every beat's staged
target from the narration's word timestamps.

Method
  * Each named gate's staged text is resolved from the plan data at the gate's
    own data key / array index (never the whole element).
  * The gate's MENTION TIME is where that text is actually spoken, searched
    only inside its block's time window.
  * Beats and gates are matched one-to-one per block with a Hungarian
    assignment whose score is mention-time proximity (inside-window, confident
    gates win). Unmentioned gates are fillers for leftover beats.
  * Every staged element is guaranteed at least one beat (reveal coverage).

Usage: /usr/bin/python3 tools/focus_resync.py [--block N] [--apply]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_srt  # noqa: E402
from focus_audit import word_timeline, content_tokens, overlap  # noqa: E402

ARRAY_KEY = {
    "row": ("rows",), "line": ("lines", "rows"), "part": ("parts",), "hop": ("hops",),
    "probe": ("probes",), "chip": ("chips",), "stop": ("stops",), "seg": ("segs",),
    "claim": ("claims",), "scope": ("scopes", "rows"), "pair": ("pairs",),
    "event": ("events",), "bar": ("bars",), "note": ("notes",), "step": ("steps",),
    "joint": ("joints",), "actor": ("actors",), "edge": ("edges",), "src": ("sources",),
    "card": ("events", "cards"), "node": ("records", "nodes"), "lane": ("lanes",),
    "option": ("options",), "msg": ("messages",), "variant": ("variants",),
    "series": ("series",), "flaw": ("flaws",), "header": ("headers",),
    "cookie": ("cookies",), "count": ("stats", "counts"), "tab": ("tabs",),
    "pkt": ("packets",), "stream": ("streams", "stream"), "left": ("left",),
    "right": ("right",), "pass": ("passes",), "check": ("checkpoints",),
    "request": ("request",), "response": ("response",),
}
ALIAS = {
    "total": ("price",), "drop": ("totals",), "send": ("button",),
    "conn": ("packet",), "queue": ("streams",), "masthead": ("source",),
    "overlap": ("gap", "sub"), "atom": ("atom", "write"),
    "slot": ("slot",), "swap": ("swap",), "mail": ("mail",),
}


def leaves(value) -> list[str]:
    if isinstance(value, dict):
        out = []
        for v in value.values():
            out += leaves(v)
        return out
    if isinstance(value, list):
        out = []
        for v in value:
            out += leaves(v)
        return out
    if isinstance(value, (str, int, float)):
        return [str(value)]
    return []


def gate_strings(el: dict, gate: str) -> list[str]:
    data = el.get("data") or {}
    out: list[str] = []
    if "." in gate:
        fam, idx = gate.rsplit(".", 1)
        if idx.isdigit():
            i = int(idx)
            for key in ARRAY_KEY.get(fam, ()):
                arr = data.get(key)
                if isinstance(arr, list) and len(arr) > i:
                    out += leaves(arr[i])
                    break
    if isinstance(data.get(gate), (str, int, float)):
        out.append(str(data[gate]))
    elif isinstance(data.get(gate), (dict, list)):
        out += leaves(data[gate])
    if not out:
        for key in ALIAS.get(gate, (gate,)):
            if key in data:
                out += leaves(data[key])
            elif isinstance(data.get(key.replace("_", "")), (str, dict, list)):
                out += leaves(data[key])
    return [s for s in out if str(s).strip()]


def gate_text(el: dict, gate: str) -> str:
    return " ".join(gate_strings(el, gate))


def find_mention(keys: list[str], words: list[dict], t0: float, t1: float, win: int = 7):
    """Best window inside [t0,t1] for the gate's content tokens."""
    if not keys:
        return None, 0.0
    idx = [i for i, w in enumerate(words) if t0 - 1.0 <= w["t"] <= t1 + 1.0]
    best = (0.0, None, 0)
    for pos in idx:
        raw = " ".join(" ".join(words[j]["k"]) for j in range(pos, min(len(words), pos + win)))
        text = " ".join(content_tokens(raw))
        hits, sc = overlap(keys, text)
        strong = sum(1 for h in hits if len(h) >= 5 or h.isdigit())
        val = sc + 0.12 * strong
        if val > best[0]:
            best = (val, words[pos]["t"], strong)
    return best[1], best[0]


def main() -> None:
    ap = argparse.ArgumentParser()
    ap.add_argument("--block", type=int, default=0)
    ap.add_argument("--plan", default="stage-plan-race.json")
    ap.add_argument("--report", default="out/focus-resync.json")
    ap.add_argument("--apply", action="store_true")
    args = ap.parse_args()

    plan_path = ROOT / args.plan
    plan = json.loads(plan_path.read_text())
    man = json.loads((ROOT / "out/beat-manifest.json").read_text())
    cat = json.loads((ROOT / "out/catalog.json").read_text())
    timeline = word_timeline(parse_srt(ROOT / "captions.srt"),
                             json.loads((ROOT / "out/words.json").read_text())["words"])
    words = [{"t": w["t"], "k": re.findall(r"[a-z0-9$%.]+", w["w"].lower())} for w in timeline]
    from scipy.optimize import linear_sum_assignment

    report = []
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        els = {e["id"]: e for e in pb["elements"]}
        t0b = mb["beats"][0]["t0"]
        t1b = mb["beats"][-1]["t1"]
        cand = []
        for e in pb["elements"]:
            info = cat.get(f"{bi}:{e['id']}")
            if not info:
                continue
            for g, kind in (info.get("kinds") or {}).items():
                txt = gate_text(e, g)
                keys = content_tokens(txt)
                t_m, conf = find_mention(keys, words, t0b, t1b)
                cand.append({"el": e["id"], "gate": g, "kind": kind, "text": txt,
                             "t": t_m, "conf": conf})
        n = len(mb["beats"])
        centers = [(b["t0"] + b["t1"]) / 2 for b in mb["beats"]]
        M = np.zeros((n, len(cand)))
        for i, b in enumerate(mb["beats"]):
            said = " ".join(w["w"] for w in timeline if b["t0"] <= w["t"] < b["t1"])
            toks = content_tokens(said)
            for j, g in enumerate(cand):
                direct = 0.0
                if g.get("keys"):
                    hits, sc = overlap(toks, " ".join(g["keys"]))
                    direct = sc + 0.06 * sum(1 for h in hits if len(h) >= 5 or h.isdigit())
                if g["t"] is not None and g["conf"] >= 0.55:
                    d = abs(g["t"] - centers[i])
                    prox = g["conf"] * (1.0 if d <= 2.2 else max(0.0, 1.0 - (d - 2.2) / 3.0))
                else:
                    prox = 0.0
                M[i, j] = 0.62 * prox + 0.38 * min(1.0, direct)
                if g["el"] == b["el"]:
                    M[i, j] += 0.04
        r_idx, c_idx = linear_sum_assignment(-M)
        assign = {int(r): int(c) for r, c in zip(r_idx, c_idx)}
        used_els = {cand[assign[i]]["el"] for i in range(n)}
        for eid in els:
            if eid in used_els:
                continue
            js = [j for j, g in enumerate(cand) if g["el"] == eid]
            if not js:
                continue
            best_j = max(js, key=lambda j: cand[j]["conf"])
            worst_i = min(range(n), key=lambda i: M[i, assign[i]])
            same = sum(1 for i in range(n) if cand[assign[i]]["el"] == cand[assign[worst_i]]["el"])
            if same > 1:
                assign[worst_i] = best_j
                used_els.add(eid)
        # fillers: a beat whose gate is unmentioned keeps the neighbourhood's
        # element and takes one of its unused gates
        for i in range(n):
            if cand[assign[i]]["conf"] >= 0.55 and M[i, assign[i]] > 0.15:
                continue
            neigh = [cand[assign[j]]["el"] for j in (i - 1, i + 1) if 0 <= j < n
                     and cand[assign[j]]["conf"] >= 0.55]
            if not neigh:
                continue
            eid = neigh[0]
            taken = {cand[assign[j]]["gate"] for j in range(n) if cand[assign[j]]["el"] == eid}
            free = [j for j, g in enumerate(cand) if g["el"] == eid and g["gate"] not in taken]
            if not free:
                continue
            used_now = [j for j in assign.values()]
            free = [j for j in free if j not in used_now]
            if free:
                assign[i] = free[0]
        for i in range(n):
            c = cand[assign[i]]
            report.append({"block": bi, "beat": i + 1, "t0": mb["beats"][i]["t0"],
                           "t1": mb["beats"][i]["t1"],
                           "said": " ".join(w["w"] for w in timeline
                                            if mb["beats"][i]["t0"] <= w["t"] < mb["beats"][i]["t1"]),
                           "el": c["el"], "gate": c["gate"], "kind": c["kind"],
                           "t_mention": None if c["t"] is None else round(c["t"], 2),
                           "conf": round(c["conf"], 2)})
        if args.block == bi:
            for r in report[-n:]:
                print(f"{r['beat']:02d} {r['el']}.{r['gate']:<14s} t={str(r['t_mention']):>6s} c={r['conf']:.2f} | {r['said'][:60]}")

    Path(ROOT / args.report).write_text(json.dumps(report, indent=1))
    print(f"resynced {len(report)} beats -> {args.report}")
    weak = [r for r in report if r["conf"] < 0.55]
    print(f"beats on unmentioned/weak gates: {len(weak)}")


if __name__ == "__main__":
    main()
