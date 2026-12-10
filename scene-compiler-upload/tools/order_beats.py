#!/usr/bin/env python3
"""Authored beat order: the element sequence follows the narration's walk
through the staged material (the script block's VISUAL order), beats come from
the real TTS captions, and each beat's reveal/focus is the unused gate of that
element whose text best matches the words spoken in its window.

This is the FOCUS-SYNC rule applied per segment: word timestamps decide WHERE
each beat starts/ends, the authored order decides WHICH panel is being talked
about, and the word match picks the line/gate inside it.
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from gate_pools import gate_pool  # noqa: E402

ORDER = {
    1: ["account", "req", "shell", "get", "resp", "lab", "solved"],
    2: ["wf", "wpchain", "it", "itq", "jq", "count", "ev", "tb", "src", "vn"],
    3: ["pipe", "form", "steps", "get", "mail", "ann", "actors", "rule"],
    4: ["tree", "apache", "get", "badge", "ann", "lanes", "rule"],
    5: ["raw", "ann", "jwt", "form", "resp", "get", "cd", "lanes"],
    6: ["lab", "hist", "rep", "shell", "resp", "steps", "url", "token", "solved"],
    7: ["lab", "bad", "err", "diff", "consent", "ok", "claims", "probe", "rule"],
    9: ["lab", "tree", "req", "diff", "resp", "get", "steps", "key", "rule"],
    10: ["lab", "hdr", "ht", "tree", "up", "gate", "get", "rule"],
    11: ["lab", "probe", "pay", "req", "frag", "resp", "get", "ann", "rule"],
    12: ["lab", "term", "poly", "img", "ev", "get", "ann", "rule"],
    13: ["lab", "code", "tl", "hist", "count", "attack", "diff", "rule"],
    14: ["svg", "svgc", "csrf", "xxe", "over", "put", "resp", "rule"],
    16: ["steps", "probe", "pipe", "status", "req", "ann", "impact", "scope", "rule"],
    17: ["check", "fix", "rule", "code", "diff", "stamp", "lanes", "ev"],
    18: ["route", "check", "dance", "sign", "rule", "stamp", "kill", "count"],
}

# gates that carry spoken material; chrome-only gates (difficulty, creds, cta,
# stamp, banner registrations) are only used when nothing else is left
SKIP = {"difficulty", "creds", "cta", "banner", "scene", "string", "answer", "timer"}

WIDE = {
    "BrowserPage": "page", "CodePanel": "code", "TerminalPanel": "output",
    "JwtInspector": "jwt", "RequestEditor": "code", "ResponsePanel": "body",
    "FlowLanes": "lanes", "GateSimulator": "gate", "TokenJourney": "path",
    "RouteScene": "route", "DanceBand": "band", "QuizCard": "answer",
    "ActorGraph": None,
}


def toks(text: str) -> set[str]:
    stop = set("""a an the and or but if then than that this these those of to in on at for from with by
as is are was were be been being it its you your we our they their he she his her do does did have has had
not no so just like about into over after before when while because what which who how why there here also
very much many more most some any each every all both one two three first second""".split())
    return {t.strip(".-/") for t in re.findall(r"[a-z0-9][a-z0-9_.\-/]*", (text or "").lower())
            if len(t.strip(".-/")) >= 2 and t.strip(".-/") not in stop}


def gate_text(el: dict, gate: str) -> str:
    d = el.get("data", {})
    bits = [gate.replace(".", " ")]
    m = gate.rsplit(".", 1)
    if len(m) == 2 and m[1].isdigit():
        i = int(m[1])
        for k, v in d.items():
            if isinstance(v, list) and i < len(v):
                row = v[i]
                bits += [str(x) for x in (row.values() if isinstance(row, dict) else [row])]
    if gate in d and isinstance(d[gate], str):
        bits.append(d[gate])
    for k in ("title", "headline", "url", "path", "caption", "text"):
        if isinstance(d.get(k), str):
            bits.append(d[k])
    for k in ("lines", "rows", "probes", "variants", "steps", "stops", "bars", "events"):
        if isinstance(d.get(k), list):
            for i, v in enumerate(d[k][:6]):
                if gate.endswith(f".{i}"):
                    bits += [str(x) for x in (v.values() if isinstance(v, dict) else [v])]
    return " ".join(bits)


def kind(typ: str, gate: str) -> str:
    if gate.startswith("count.") or (typ == "QuizCard" and gate == "timer"):
        return "count"
    if typ in ("CodePanel", "TerminalPanel") and gate.startswith("line."):
        return "type"
    if gate in ("stamp", "verdict"):
        return "stamp"
    if gate == "url":
        return "wipe"
    return "reveal"


def main():
    plan = json.loads((HERE / "stage-plan-upload.json").read_text())
    man = json.loads((HERE / "out/beat-manifest.json").read_text())
    words = json.loads((HERE / "out/words.json").read_text())["words"]
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        if pb.get("quiz"):
            continue
        order = ORDER[bi]
        elements = {e["id"]: e for e in pb["elements"]}
        pools = {eid: [g for g in gate_pool(elements[eid]) if g not in SKIP] or gate_pool(elements[eid])
                 for eid in order}
        used = {eid: set() for eid in order}
        n = len(pb["beats"])
        seq = []
        live = [eid for eid in order if pools[eid]]
        while len(seq) < n:
            for eid in live:
                if len(seq) >= n:
                    break
                avail = [g for g in pools[eid] if g not in used[eid]]
                if not avail:
                    continue
                b = mb["beats"][len(seq)]
                want = set().union(*[toks(w["w"]) for w in words
                                     if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]])
                g = max(avail, key=lambda gg: len(want & toks(gate_text(elements[eid], gg))))
                used[eid].add(g)
                seq.append((eid, g))
        # coverage: an element that never appears gets one beat from the tail
        seen = {e for e, _ in seq}
        for eid in order:
            if eid not in seen and pools[eid] and seq:
                seq[-1] = (eid, pools[eid][0])
                seen.add(eid)
        beats = []
        for k, (eid, g) in enumerate(seq):
            typ = elements[eid]["type"]
            wide = WIDE.get(typ)
            beats.append({"el": eid, "reveal": g, "focus": wide or g, "kind": kind(typ, g),
                          "shot": pb["beats"][k]["shot"],
                          "trans": "sweep" if g in ("wipe", "url") else "glide"})
        pb["beats"] = beats
        print(f"B{bi:02d} " + " ".join(f"{x['el']}:{x['reveal']}" for x in beats))
    (HERE / "stage-plan-upload.json").write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n")
    print("wrote authored order")


if __name__ == "__main__":
    main()
