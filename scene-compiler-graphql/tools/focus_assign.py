#!/usr/bin/env python3
"""Word-timestamp FOCUS assignment (scene-compiler v4, FOCUS-SYNC GATE).

For every beat in out/beat-manifest.json, look at the words whisper heard in
[beat.t0, beat.t1] and pick the staged (element, gate) whose on-screen text
matches what is being said. That pair becomes the beat's amber focus frame.

Candidates are restricted to gates the beat has already revealed (an opaque
gate cannot be framed) and, on macro shots, to the visible elements only.

Writes out/focus-map.json:  "<block>:<beat id>" -> {focusEl, focus, score, said}

    python3 tools/focus_assign.py            # writes the map
"""
from __future__ import annotations

import json
import re
import sys
from pathlib import Path

HERE = Path(__file__).resolve().parent.parent
PLAN = HERE / "stage-plan-graphql.json"
MANIFEST = HERE / "out/beat-manifest.json"
WORDS = HERE / "out/words.json"
OUT = HERE / "out/focus-map.json"

STOP = set("""a an the and or but if then than that this these those of to in on at for from with by as is are was were be been being it its
you your we our they their he she his her i me my mine do does did done have has had not no so just like about into over after before when while
because what which who whom whose how why there here also very much many more most some any each every all both one two three first second
can could should would will shall may might must going get got make makes made say said says look looks now out up down off again still
single different several whole side twice both either neither""".split())

SYN = {
    "login": "signin auth authenticate",
    "graphql": "graphql gql api endpoint",
    "endpoint": "path url endpoint",
    "schema": "introspection type types field fields",
    "introspection": "schema __schema introspect",
    "suggestion": "suggestions did mean",
    "suggestions": "suggestion did mean error",
    "alias": "aliases bruteforce",
    "aliases": "alias bruteforce",
    "bruteforce": "alias aliases login",
    "rate": "limiter requests 429",
    "limiter": "rate limit requests 429",
    "token": "token true success",
    "success": "true success token",
    "carlos": "carlos victim",
    "lab": "lab portswigger",
    "password": "password postpassword postpassword passwrod",
    "postpassword": "password",
    "blogpost": "blogpost post postpassword",
    "user": "user users administrator getUser",
    "getuser": "user getUser",
    "admin": "administrator admin users",
    "csrf": "csrf form preflight",
    "form": "form urlencoded x-www-form-urlencoded csrf",
    "json": "json application",
    "email": "email changeemail",
    "sql": "sql injection pg_sleep set session",
    "injection": "sql injection pg_sleep",
    "ruby": "ruby code connection",
    "cve": "cve graphql-java",
    "graphqljava": "cve graphql-java",
    "report": "hackerone report 435066 291531",
    "hackerone": "hackerone report",
    "quiz": "quiz question answer option",
    "fix": "fix prevention disable",
    "checklist": "checklist verify",
    "variables": "variables operation",
    "resolver": "resolvers resolver arguments",
    "database": "database set session postgresql",
    "batched": "batch array operations",
    "array": "array batch",
    "otp": "otp digits guess",
}

TOKEN_RE = re.compile(r"[a-z0-9][a-z0-9_.\-/]*")

sys.path.insert(0, str(Path(__file__).resolve().parent))
from plan_audit_graphql import GATES  # noqa: E402

# Expand each type's gate patterns into the concrete gates its data can carry.
def _gates_for(kind: str, data: dict) -> list[str]:
    out: list[str] = []
    fam = {
        "row": data.get("rows"), "line": data.get("lines"), "option": data.get("options"),
        "alias": data.get("passwords"), "req": data.get("request"), "resp": data.get("response"),
        "node": data.get("nodes"), "sat": data.get("sats"), "item": data.get("kitchen"),
        "path": data.get("paths"), "chip": data.get("chips"), "pair": data.get("pairs"),
        "event": data.get("events"), "card": data.get("events"), "step": data.get("steps"),
        "stop": data.get("stops"), "type": data.get("types"), "src": data.get("sources"),
        "bar": data.get("bars"), "count": data.get("stats"), "scope": data.get("rows"),
        "probe": data.get("probes"), "hop": data.get("hops"), "joint": data.get("joints"),
        "lane": data.get("lanes"), "actor": data.get("actors"), "edge": data.get("edges"),
        "variant": data.get("variants"), "note": data.get("notes"), "pass": data.get("passes"),
        "check": data.get("checkpoints"), "cookie": data.get("cookies"), "seg": data.get("segs"),
        "claim": data.get("claims"), "header": data.get("headers"), "flaw": data.get("flaws"),
        "field": [f for t in (data.get("types") or []) for f in t.get("fields", [])],
    }
    for pat in GATES.get(kind, []):
        m = re.fullmatch(r"([a-z]+)\\.(\\d+)", pat)
        if m:
            arr = fam.get(m.group(1))
            if isinstance(arr, list):
                out += [f"{m.group(1)}.{i}" for i in range(len(arr))]
            continue
        out.append(pat)
    return out


GATE_KEYS: dict[str, list[str]] = {}


def stem(t: str) -> str:
    t = t.strip(".,;:!?()[]\"'")
    for suf in ("ing", "ed", "es", "s"):
        if len(t) > 4 and t.endswith(suf):
            return t[: -len(suf)]
    return t


def toks(s: str) -> set[str]:
    out = set()
    for m in TOKEN_RE.finditer((s or "").lower()):
        t = stem(m.group(0))
        if len(t) >= 2 and t not in STOP:
            out.add(t)
    return out


def expand(ts: set[str]) -> set[str]:
    out = set(ts)
    for t in list(ts):
        if t in SYN:
            out |= toks(SYN[t])
    return out


def snippet(el: dict, gate: str) -> str:
    """The on-screen text behind a gate, as best we can know it statically."""
    d = el.get("data") or {}
    typ = el["type"]
    m = re.match(r"([a-z]+)\.(\d+)$", gate)
    if m:
        fam, i = m.group(1), int(m.group(2))
        arr = {
            "row": d.get("rows"), "line": d.get("lines"), "option": d.get("options"),
            "alias": d.get("passwords"), "req": d.get("request"), "resp": d.get("response"),
            "node": d.get("nodes"), "sat": d.get("sats"), "item": d.get("kitchen"),
            "path": d.get("paths"), "chip": d.get("chips"), "pair": d.get("pairs"),
            "event": d.get("events"), "card": d.get("events"), "step": d.get("steps"),
            "stop": d.get("stops"), "type": d.get("types"), "src": d.get("sources"),
            "bar": d.get("bars"), "count": d.get("stats"), "scope": d.get("rows"),
            "probe": d.get("probes"), "hop": d.get("hops"), "joint": d.get("joints"),
            "lane": d.get("lanes"), "actor": d.get("actors"), "edge": d.get("edges"),
            "variant": d.get("variants"), "note": d.get("notes"), "pass": d.get("passes"),
            "check": d.get("checkpoints"), "cookie": d.get("cookies"), "seg": d.get("segs"),
            "claim": d.get("claims"), "header": d.get("headers"), "flaw": d.get("flaws"),
        }.get(fam)
        if fam == "field":
            flat = [f for t in (d.get("types") or []) for f in t.get("fields", [])]
            arr = flat
        if isinstance(arr, list) and i < len(arr):
            if typ == "AliasBatch" and fam == "alias":
                return f"bruteforce{i} login input password {arr[i]} username carlos token success"
            v = arr[i]
            if isinstance(v, dict):
                return " · ".join(str(x) for x in v.values() if isinstance(x, (str, int)))
            return str(v)
        return ""
    v = d.get(gate)
    if isinstance(v, str):
        return v
    if isinstance(v, (int, float)):
        return str(v)
    if isinstance(v, dict):
        return " · ".join(str(x) for x in v.values() if isinstance(x, (str, int)))
    if isinstance(v, list):
        out = []
        for x in v:
            out.append(" · ".join(str(y) for y in x.values()) if isinstance(x, dict) else str(x))
        return " ".join(out)
    return ""


def main() -> None:
    plan = json.loads(PLAN.read_text())
    man = json.loads(MANIFEST.read_text())
    words = json.loads(WORDS.read_text())["words"]
    for pb in plan["blocks"]:
        for el in pb["elements"]:
            GATE_KEYS.setdefault(el["type"], [])
            for g in _gates_for(el["type"], el.get("data") or {}):
                if g not in GATE_KEYS[el["type"]]:
                    GATE_KEYS[el["type"]].append(g)

    # document frequency of every token across ALL candidate snippets: a word
    # staged on half the panels ("graphql", "request") is not evidence that the
    # amber frame belongs on that panel.
    corpus: list[set[str]] = []
    for pb in plan["blocks"]:
        for el in pb["elements"]:
            for gate in GATE_KEYS.get(el["type"], []):
                snip = snippet(el, gate)
                if snip:
                    corpus.append(expand(toks(snip)))
            for g in ("title", "caption", "blurb", "text", "question", "error", "command", "quote"):
                snip = snippet(el, g)
                if snip:
                    corpus.append(expand(toks(snip)))
    df: dict[str, int] = {}
    for ts in corpus:
        for t in ts:
            df[t] = df.get(t, 0) + 1
    rare_cut = max(2, round(0.06 * max(1, len(corpus))))

    def weight(t: str) -> float:
        return 1.0 / (1.0 + df.get(t, 0))

    focus: dict[str, dict] = {}
    stats = {"picked": 0, "kept": 0}
    for bi, (pb, mb) in enumerate(zip(plan["blocks"], man["blocks"]), 1):
        els = {e["id"]: e for e in pb["elements"]}
        revealed: set[str] = set()
        for k, beat in enumerate(mb["beats"]):
            revealed.add(beat["reveal"])
            t0, t1 = beat["t0"], beat["t1"]
            ws = [w for w in words if t0 <= (w["start"] + w["end"]) / 2 < t1]
            said = " ".join(w["w"] for w in ws)
            want = expand(toks(said))
            if not ws or not want:
                continue
            want_top = sorted(want, key=weight, reverse=True)[:4]
            denom = sum(weight(t) for t in want_top) or 1.0
            vis = set(beat.get("visible") or els.keys()) | {beat["el"]}
            best = None
            for eid, el in els.items():
                if eid not in vis:
                    continue
                gates = set(GATE_KEYS.get(el["type"], [])) & (revealed | {beat["reveal"]})
                gates |= {g for g in ("title", "caption", "blurb", "text", "question", "error",
                                      "command", "quote") if snippet(el, g)}
                for gate in gates:
                    snip = snippet(el, gate)
                    if not snip:
                        continue
                    have = expand(toks(snip))
                    hit = want & have
                    if not hit:
                        continue
                    rare_hits = [t for t in hit if df.get(t, 99) <= rare_cut]
                    cov = sum(weight(t) for t in want_top if t in have) / denom
                    prior = 0.10 if (eid == beat["el"] and gate in (beat["reveal"], beat["focus"])) else 0.0
                    score = cov + prior
                    key = (len(rare_hits), round(score, 3))
                    if best is None or key > best["key"]:
                        best = {"key": key, "focusEl": eid, "focus": gate, "score": round(score, 3),
                                "hit": sorted(hit), "rare": sorted(rare_hits), "said": said}
            if best is None:
                stats["kept"] += 1
                continue
            # The beat's own reveal stays the focus unless another staged region
            # names STRICTLY more of the spoken (rare) words — the amber frame
            # moves only on evidence, never on a tie.
            base_el, base_gate = beat["el"], beat["reveal"]
            base_snip = snippet(els[base_el], base_gate) if base_el in els else ""
            base_rare = [t for t in (want & expand(toks(base_snip))) if df.get(t, 99) <= rare_cut]
            if len(best["rare"]) <= len(base_rare):
                stats["kept"] += 1
                continue
            if best["score"] < 0.25:
                stats["kept"] += 1
                continue
            if best["focusEl"] == beat["el"] and best["focus"] == beat["reveal"]:
                stats["kept"] += 1
                continue
            focus[f"{bi}:{beat['id']}"] = {k2: best[k2] for k2 in ("focusEl", "focus", "score", "hit", "rare", "said")}
            stats["picked"] += 1

    OUT.write_text(json.dumps(focus, indent=1, ensure_ascii=False))
    print(f"beats={sum(len(b['beats']) for b in man['blocks'])} reassigned={len(focus)} "
          f"kept={stats['kept']}  rare_cut(df<={rare_cut})")
    for key, v in list(focus.items())[:10]:
        print(f"  {key:8s} -> {v['focusEl']}:{v['focus']}  score={v['score']:.2f} rare={','.join(v['rare'])[:28]:28s} | {v['said'][:48]}")


if __name__ == "__main__":
    main()
