#!/usr/bin/env python3
"""Step -> staged material text resolver (scene-compiler v4 gate names).

A plan step is (element id, reveal gate) e.g. ("insp", "part.1"). Components
register gates named after the data slot they reveal (line.N -> data.lines[N],
row.N -> data.rows[N], l.N -> data.left.lines[N], a bare name -> data[name]).
This resolves each step to the concrete strings it puts on stage so the
FOCUS-SYNC aligner can match them against the words spoken in a beat window.
"""
from __future__ import annotations

import json
import re

STOPWORDS = set("""a an the and or but of to in on at for with from into over under as by is are was were
be been being this that these those it its their your our my his her them we you they i not no do
does did have has had can could will would should may might must than then there here what which
who whom when while where why how all any each both some many most more much very just only also
even still again now like about across between without against through back out up down off so
because before after if else let lets one first second third next last another every same own
saying said say tells told gets get got goes go going make makes made take takes taken put puts
sees see seen looks look want wants need needs use uses used""".split())

IRREGULAR = {"line": "lines", "row": "rows", "pair": "pairs", "probe": "probes", "hop": "hops",
             "card": "cards", "step": "steps", "edge": "edges", "actor": "actors",
             "stage": "stages", "layer": "layers", "dir": "dirs", "event": "events",
             "src": "sources", "variant": "variants", "option": "options", "rule": "rules",
             "bar": "bars", "field": "fields", "request": "requests", "response": "responses",
             "pass": "passes", "check": "checks", "cookie": "cookies", "node": "nodes",
             "row.": "rows"}


def flatten(v, depth=0) -> str:
    if depth > 4:
        return ""
    if isinstance(v, dict):
        return " ".join(flatten(x, depth + 1) for x in v.values())
    if isinstance(v, (list, tuple)):
        return " ".join(flatten(x, depth + 1) for x in v)
    if v is None:
        return ""
    return str(v)


def tokenize(s: str) -> set[str]:
    s = s.lower()
    s = s.replace("&", " and ")
    s = re.sub(r"\s*/\s*", " / ", s)
    s = re.sub(r"\s*\.\s*", " . ", s)
    s = re.sub(r"[^a-z0-9./_?=+-]", " ", s)
    out = set()
    for t in s.split():
        if t in ("/", ".", "="):
            continue
        if len(t) > 1 and t not in STOPWORDS:
            out.add(t)
    return out


def _find_list(data, base: str):
    """Find the list in `data` that a gate base name refers to."""
    if not isinstance(data, dict):
        return None
    cands = [base, IRREGULAR.get(base, base + "s"), base + "s", base + "es"]
    for c in cands:
        v = data.get(c)
        if isinstance(v, list):
            return v
    # nested one level (left/right/columns panels)
    for k, v in data.items():
        if isinstance(v, dict):
            r = _find_list(v, base)
            if r is not None:
                return r
    # suffix match on keys
    for k, v in data.items():
        if isinstance(v, list) and (k.startswith(base) or k.endswith(base) or base in k):
            return v
    return None


def gate_text(el: dict, gate: str) -> str:
    """Concrete strings a gate reveals, resolved from the element's data."""
    data = el.get("data") or {}
    if not isinstance(data, dict):
        return flatten(data)
    parts = gate.split(".")
    base = parts[0]
    if len(parts) == 2 and parts[1].isdigit():
        idx = int(parts[1])
        lst = _find_list(data, base)
        if lst is not None and idx < len(lst):
            item = lst[idx]
            if isinstance(item, dict):
                # skip the gate's own structural key if it only repeats
                return " ".join(str(v) for v in item.values() if v is not None)
            return str(item)
    # named gate: data slot of the same name
    if base in data:
        return flatten(data[base])
    # dashed/camel variants
    for k in data:
        if k.lower().replace("_", "") == base.lower().replace("_", ""):
            return flatten(data[k])
    # final fallback: the whole element (weaker signal, never zero)
    return flatten(data)


def main() -> None:
    from author_plan_trav import BLOCKS  # noqa: PLC0415  (authoring source of the step pools)

    for bi, b in enumerate(BLOCKS, 1):
        print(f"--- block{bi:02d} {b['name'][:52]}")
        for e in b["elements"]:
            steps = e.get("steps") or [["element", "reveal"]]
            for st in steps:
                g = st[0]
                t = gate_text(e, g)
                print(f"  {e['id']:<10} {g:<10} {t[:84]!r}")


if __name__ == "__main__":
    main()
