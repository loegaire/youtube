#!/usr/bin/env python3
"""WORD-TIMESTAMP-DRIVEN focus assignment (FOCUS-SYNC GATE).

For every beat of every non-quiz block, take the whisper words spoken inside
[beat.t0, beat.t1], score each element's NEXT unrevealed gate on its staged
text, and assign the best (el, reveal, focus). Quiz blocks keep their authored
countdown sequence (silent hold beats have no words to match).

Writes focus-map.json and, with --apply, rewrites stage-plan-upload.json's beat
sequence (el/reveal/focus/kind/trans), preserving the authored shot rhythm.
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from gate_pools import gate_pool  # noqa: E402

STOP = set("""a an the and or but if then than that this these those of to in on at for from with by
as is are was were be been being it its you your we our they their he she his her i me my mine do does
did done have has had not no so just like about into over after before when while because what which who
whom whose how why there here also very much many more most some any each every all both one two three
first second next last part step steps start end way case point thing things today series video videos
watch look make makes made get gets got use used using can could should would will shall may might must
going now out up down off again still only even even new same other another""".split())

SYN = {
    "filename": "filename name path", "name": "filename name", "extension": "extension dot php jpg",
    "mime": "mime content-type type", "type": "content-type mime", "header": "header content-type",
    "upload": "upload uploaded avatar", "uploads": "upload avatar", "shell": "shell exploit php",
    "php": "php exploit shell", "server": "server apache php stores", "stores": "store stored path",
    "store": "stored path", "exec": "executes executable execute php", "executes": "execute php handler",
    "handler": "handler addhandler mapping", "traversal": "traversal dot dot slash files avatars",
    "blacklist": "blacklist extension", "htaccess": "htaccess addtype l33t",
    "polyglot": "polyglot jpeg comment exiftool", "jpeg": "jpeg jpg image", "image": "image jpeg jpg",
    "race": "race parallel unlink window", "carlos": "carlos secret", "secret": "secret carlos",
    "wordpress": "wordpress file-manager wordfence", "imagetragick": "imagetragick imagemagick",
    "jquery": "jquery blueimp", "mime": "mime content-type", "content": "content bytes",
    "code": "code executes php", "request": "post get request", "response": "response status 200",
}


def toks(text: str) -> set[str]:
    out = set()
    for m in re.finditer(r"[a-z0-9][a-z0-9_.\-/]*", (text or "").lower()):
        t = m.group(0).strip(".-/")
        if len(t) >= 2 and t not in STOP:
            out.add(t)
    return out


def expand(ts: set[str]) -> set[str]:
    out = set(ts)
    for t in list(ts):
        if t in SYN:
            out |= toks(SYN[t])
    return out


def gate_text(el: dict, gate: str) -> str:
    d = el.get("data", {})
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
    if gate in d and isinstance(d[gate], str):
        bits.append(d[gate])
    for k in ("title", "headline", "url", "path", "stamp", "text", "caption", "note"):
        if isinstance(d.get(k), str):
            bits.append(d[k])
    for k in ("lines", "rows", "output", "steps", "stops", "lanes", "bars", "probes", "variants",
              "events", "claims", "joints", "transport", "identity", "cols", "sources"):
        if isinstance(d.get(k), list):
            for v in d[k][:6]:
                bits += [str(x) for x in (v.values() if isinstance(v, dict) else [v])]
    return " ".join(bits)


def kind_for(typ: str, gate: str) -> str:
    if gate.startswith("count.") or (typ == "QuizCard" and gate == "timer"):
        return "count"
    if typ in ("CodePanel", "TerminalPanel", "QuizCard") and gate.startswith("line."):
        return "type"
    if typ == "QuizCard" and gate.startswith("option."):
        return "wipe"
    if gate in ("stamp", "verdict"):
        return "stamp"
    if gate == "url":
        return "wipe"
    return "reveal"


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--apply", action="store_true")
    ap.add_argument("--plan", default=str(HERE / "stage-plan-upload.json"))
    ap.add_argument("--map", default=str(HERE / "focus-map.json"))
    ap.add_argument("--manifest", default=str(HERE / "out/beat-manifest.json"))
    ap.add_argument("--words", default=str(HERE / "out/words.json"))
    args = ap.parse_args()

    plan = json.loads(Path(args.plan).read_text())
    man = json.loads(Path(args.manifest).read_text())
    words = json.loads(Path(args.words).read_text())["words"]

    out_map = {}
    changed = 0
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        types = {e["id"]: e["type"] for e in pb["elements"]}
        n = len(pb["beats"])
        if pb.get("quiz"):
            out_map[str(bi)] = [{k: b[k] for k in ("el", "reveal", "focus", "kind", "shot", "trans")} for b in pb["beats"]]
            continue
        pools = {e["id"]: gate_pool(e) for e in pb["elements"]}
        gtxt = {(e["id"], g): toks(gate_text(e, g)) for e in pb["elements"] for g in pools[e["id"]]}
        # IDF over element texts: rare words ("avatar", "exploit") identify the
        # panel the narration is naming; "upload"/"server" barely discriminate.
        import math
        from collections import Counter
        def alltext(e):
            out = []
            def walk(v):
                if isinstance(v, dict):
                    for kk, vv in v.items():
                        if kk in ("color", "tone", "flag", "value") and not isinstance(vv, str):
                            continue
                        walk(vv)
                elif isinstance(v, list):
                    for vv in v:
                        walk(vv)
                elif isinstance(v, str):
                    out.append(v)
            walk(e.get("data", {}))
            out.append(e["id"])
            out.append(e["type"])
            return " ".join(out)
        etext = {e["id"]: toks(alltext(e)) for e in pb["elements"]}
        allkeys = set().union(*etext.values())
        df = {k: sum(1 for v in etext.values() if k in v) for k in allkeys}
        N = max(1, len(etext))
        idf = {k: 1.0 + math.log((N + 1) / (df[k] + 0.5)) for k in allkeys}

        # panel-sized region when the component has one (whole panel visible)
        def panel(e):
            best, area = None, 0.0
            for name, r in e.get("regions", {}).items():
                a = abs(r["w"] * r["h"])
                if a > area:
                    best, area = name, a
            return best

        used_gates = set()
        seen_el = set()
        seq, foci = [], []
        last = None
        last_used = {}
        for k in range(n):
            b = mb["beats"][k]
            ws = [w for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
            want = set().union(*[toks(w["w"]) for w in ws]) if ws else set()
            wsum = sum(idf.get(t, 1.0) for t in want) or 1.0
            best, best_s, best_rec = None, -1.0, 1e18
            for e in pb["elements"]:
                eid = e["id"]
                for g in gate_pool(e):
                    if (eid, g) in used_gates:
                        continue
                    hit = sum(idf.get(t, 1.0) for t in (want & gtxt[(eid, g)]))
                    sc = hit / wsum if want else 0.0
                    if eid == last:
                        sc += 0.08
                    if eid not in seen_el:
                        sc += 0.05
                    rec = last_used.get(eid, -1e9)
                    if sc > best_s + 1e-9 or (abs(sc - best_s) <= 1e-9 and rec < best_rec):
                        best, best_s, best_rec = (eid, g), sc, rec
            if best is None:
                raise SystemExit(f"B{bi}: gates exhausted at beat {k + 1}")
            remaining = n - k
            unseen = [e["id"] for e in pb["elements"] if e["id"] not in seen_el]
            if unseen and remaining <= len(unseen):
                cand = [(e["id"], g) for e in pb["elements"] if e["id"] in unseen
                        for g in gate_pool(e) if (e["id"], g) not in used_gates]
                best = max(cand, key=lambda eg: sum(idf.get(t, 1.0) for t in (want & gtxt[eg])) / wsum)
            eid, g = best
            used_gates.add((eid, g))
            seen_el.add(eid)
            seq.append((eid, g))
            foci.append(panel(next(e for e in pb["elements"] if e["id"] == eid)) or g)
            last = eid
            last_used[eid] = k
        # coverage check (the loop above reserves beats for unseen elements)
        used = {e for e, _ in seq}
        missing = [e["id"] for e in pb["elements"] if e["id"] not in used]
        if missing:
            raise SystemExit(f"B{bi}: elements never revealed: {missing}")
        beats = []
        for k, (eid, g) in enumerate(seq):
            beats.append({"el": eid, "reveal": g, "focus": foci[k], "kind": kind_for(types[eid], g),
                          "shot": pb["beats"][k]["shot"],
                          "trans": "sweep" if g in ("wipe", "url") else "glide"})
        out_map[str(bi)] = beats
        changed += sum(1 for a, b in zip(beats, pb["beats"]) if a["el"] != b["el"] or a["reveal"] != b["reveal"])
        print(f"B{bi:02d} " + " ".join(f"{x['el']}:{x['reveal']}" for x in beats))
    Path(args.map).write_text(json.dumps(out_map, indent=1))
    print(f"reassigned {changed} beats; wrote {args.map}")
    if args.apply:
        for bi, pb in enumerate(plan["blocks"], 1):
            pb["beats"] = out_map[str(bi)]
        Path(args.plan).write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n")
        print(f"applied to {args.plan}")


if __name__ == "__main__":
    main()
