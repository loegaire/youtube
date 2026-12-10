#!/usr/bin/env python3
"""Spoken-material lexicon for the FOCUS-SYNC audit.

The narration is TTS-normalized: payload strings are spelled out ("exploit dot
p h p", "underscore p h p", "dot slash"), CVEs are read as digit groups
("twenty twenty, twenty-five two one three") and versions as words. Comparing
those against OCR'd stage text word-by-word misses highlights that are in sync
(the region shows exploit.php while the narrator spells it out), so this module
reconstructs the literal material from the spoken window.

Used by tools/focus_audit.py (verdicts) and tools/refocus_upload2.py
(assignment). Nothing here invents material: it only re-joins what was spoken.
"""
from __future__ import annotations

import re
from difflib import SequenceMatcher

SPELL = {"dot": ".", "slash": "/", "underscore": "_", "dash": "-", "hyphen": "-",
         "backslash": "\\", "space": " "}
NUM = {"zero": 0, "one": 1, "two": 2, "three": 3, "four": 4, "five": 5, "six": 6,
       "seven": 7, "eight": 8, "nine": 9, "ten": 10, "eleven": 11, "twelve": 12,
       "thirteen": 13, "fourteen": 14, "fifteen": 15, "sixteen": 16, "seventeen": 17,
       "eighteen": 18, "nineteen": 19, "twenty": 20, "thirty": 30, "forty": 40,
       "fifty": 50, "sixty": 60, "seventy": 70, "eighty": 80, "ninety": 90,
       "hundred": 100, "thousand": 1000, "million": 1000000}
SINGLE = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"}

STOP = set("""a an the and or of to in on for with that this is are was were be as at by it its from
your their they them we you our i he she his her there here what which who whom whose when while then
than so such not no yes do does did done has have had having will would can could should may might must
about into over under again just only also even very more most much many any all both each other another
same new first second third next finally now like get gets got make makes made use used using one two
three four five six seven eight nine ten twenty thirty forty fifty hundred thousand million""".split())


def words_number(s: str) -> str:
    m = re.match(r"^\$?([\d,]+(?:\.\d+)?)%?$", s)
    if not m:
        return s
    v = m.group(1).replace(",", "")
    if v.endswith(".00"):
        v = v[:-3]
    elif v.endswith(".0"):
        v = v[:-2]
    return v


def content_tokens(text: str) -> list[str]:
    """Same token set as focus_audit.content_tokens (kept in sync)."""
    nums = number_groups(text)
    toks = []
    for w in re.findall(r"[a-z0-9$%.]+", (text or "").lower()):
        w2 = words_number(w)
        if re.match(r"^[\d.]+$", w2):
            toks.append(w2)
        elif len(w2) >= 3 and w2 not in STOP and w2 not in NUM:
            toks.append(w2)
    return nums + toks


def spelled(text: str) -> list[str]:
    """Rejoin letter-spelling runs: 'dot p h p' -> '.php', 'slash files' -> '/files'."""
    toks = re.findall(r"[a-z0-9']+|[./_\-]", (text or "").lower())
    out, i, n = [], 0, len(toks)
    while i < n:
        t = toks[i]
        if t in SPELL:
            cur, j, used, words = SPELL[t], i + 1, False, 0
            while j < n and (toks[j] in SPELL or (words < 3 and toks[j] not in STOP and len(toks[j]) <= 8)):
                if toks[j] in SPELL:
                    cur += SPELL[toks[j]]
                else:
                    cur += toks[j]
                    used = True
                    words += 1
                j += 1
            if (used or cur in ("./", "../")) and len(re.sub(r"[^a-z0-9]", "", cur)) >= 2 or cur in ("./", "../"):
                out.append(cur)
            i = j
            continue
        # bare letter run: p h p / p h t m l
        if len(t) <= 2 and t.isalpha():
            j, cur = i, ""
            while j < n and len(toks[j]) <= 2 and toks[j].isalpha():
                cur += toks[j]
                j += 1
            if len(cur) >= 3:
                out.append(cur)
                i = j
                continue
        i += 1
    return out


def number_groups(text: str) -> list[str]:
    """Digit strings from number-word runs, split at non-number words."""
    toks = re.findall(r"[a-z]+|\d+", (text or "").lower())
    out, i = [], 0
    while i < len(toks):
        if toks[i] in NUM:
            j, total, cur, s = i, 0, 0, ""
            while j < len(toks) and toks[j] in NUM:
                v = NUM[toks[j]]
                if v == 100:
                    cur = max(1, cur) * 100
                    s += str(max(1, cur))
                elif v >= 1000:
                    total += max(1, cur) * v
                    cur = 0
                    s += str(total)
                else:
                    cur += v
                    s += str(v)
                j += 1
            digit = str(total + cur)
            if len(digit) >= 3:
                out.append(digit)
                out.append(s)
            elif len(s) >= 3 and all(w in SINGLE for w in toks[i:j]):
                # spoken digit strings ("three zero two" = 302, "two zero two
                # one" = 2021): the arithmetic sum is short, but the on-screen
                # material is the digit string itself.
                out.append(s)
            i = j
            continue
        if toks[i].isdigit() and len(toks[i]) >= 3:
            out.append(toks[i])
        i += 1
    return out


def material(text: str) -> list[str]:
    toks = list(content_tokens(text))
    toks += [s for s in spelled(text) if len(re.sub(r"[^a-z0-9]", "", s)) >= 2]
    toks += number_groups(text)
    return list(dict.fromkeys(toks))


def _digits(s: str) -> str:
    return re.sub(r"[^0-9]", "", s)


def score(tokens: list[str], seen: str) -> tuple[list[str], float]:
    """Audit score: share of spoken material that the seen text carries."""
    if not tokens:
        return [], 0.0
    seen_l = (seen or "").lower()
    seen_flat = re.sub(r"[^a-z0-9.]", "", seen_l)
    seen_bare = re.sub(r"[^a-z0-9]", "", seen_l)
    seen_words = re.findall(r"[a-z0-9]+", seen_l)
    seen_dig = _digits(seen_l)
    hits = []
    for t in tokens:
        tt = t.lower()
        bare = re.sub(r"[^a-z0-9]", "", tt)
        flat = re.sub(r"[^a-z0-9.]", "", tt)
        dig = _digits(tt)
        if not bare:
            continue
        if dig and dig == tt.strip(".%"):
            if len(dig) >= 3 and dig in seen_dig:
                hits.append(t)
            continue
        if any(ch in tt for ch in "./_\\-") and len(bare) >= 2:
            # spelled payload / path fragment: punctuation kept, then bare
            if tt in seen_l or flat in seen_flat or bare in seen_bare:
                hits.append(t)
            continue
        if len(bare) <= 3:
            if re.search(rf"\b{re.escape(bare)}\b", seen_l) or bare in seen_bare:
                hits.append(t)
        elif bare in seen_bare:
            hits.append(t)
        elif any(len(wd) >= 4 and (wd in bare or bare in wd or SequenceMatcher(None, bare, wd).ratio() >= 0.75)
                 for wd in seen_words):
            hits.append(t)
    keys = list(dict.fromkeys(tokens))
    return hits, min(1.0, len(hits) / min(len(keys), 5))


# ------------------------------------------------------- staged-text per gate
WIDE = {"body", "code", "page", "blurb", "request", "response", "lanes", "chain", "table",
        "band", "route", "path", "gate", "jwt", "claims", "box", "output", "url", "title"}

NUMERIC = {
    "line": "lines", "header": "headers", "row": "rows", "pair": "pairs", "event": "events",
    "card": "events", "src": "sources", "probe": "probes", "chip": "chips", "stop": "stops",
    "seg": "segs", "claim": "claims", "scope": "scopes", "cookie": "cookies", "hop": "hops",
    "part": "parts", "note": "notes", "count": "stats", "variant": "variants", "step": "steps",
    "node": "records", "flaw": "flaws", "bar": "bars", "edge": "edges", "actor": "actors",
    "pass": "passes", "check": "checkpoints", "joint": "joints", "option": "options",
    "lane": "lanes", "msg": "messages",
}
NAMED = {
    "masthead": ["source", "masthead", "publisher"], "headline": ["headline", "title"],
    "date": ["date", "published"], "quote": ["quote"], "attribution": ["attribution"],
    "blurb": ["blurb", "description"], "title": ["title"], "url": ["url"], "hash": ["hash"],
    "status": ["status"], "edit": ["edit"], "body": ["body", "lines"], "code": ["lines"],
    "output": ["output"], "text": ["text"], "stamp": ["stamp"], "name": ["name"],
    "severity": ["severity"], "precondition": ["precondition"], "impact": ["impact"],
    "verdict": ["verdict"], "reason": ["reason"], "detail": ["detail"], "question": ["question"],
    "answer": ["answer"], "timer": ["timer"], "token": ["token"], "note": ["note"],
    "key": ["key"], "blocked": ["blocked"], "ring": ["ring"], "slot": ["slot"], "id": ["id"],
    "banner": ["banner"], "anchor": ["anchor"], "iframe": ["iframe"], "target": ["target"],
    "result": ["result"], "state": ["state"], "surface": ["surface"], "under": ["under"],
    "cmd": ["command"], "creds": ["creds"], "difficulty": ["difficulty"], "cta": ["cta"],
    "kicker": ["kicker"], "zone": ["zone"], "root": ["zone"], "gate": ["gate"],
}


def flat_strings(v) -> str:
    out = []

    def walk(x):
        if isinstance(x, dict):
            for k, y in x.items():
                if k in ("color", "tone", "x", "y", "w", "h", "at"):
                    continue
                walk(y)
        elif isinstance(x, list):
            for y in x:
                walk(y)
        elif isinstance(x, (str, int, float)):
            out.append(str(x))

    walk(v)
    return " ".join(out)


def _field(d: dict, gate: str):
    for k in NAMED.get(gate, [gate]):
        if k in d:
            return d[k]
    m = re.match(r"^([a-z]+)\.(\d+)$", gate)
    if m:
        pre, n = m.group(1), int(m.group(2))
        key = NUMERIC.get(pre, pre + "s")
        if key in ("left.lines", "right.lines"):
            side, field = key.split(".")
            v = (d.get(side) or {}).get(field) or []
        else:
            v = d.get(key)
        if isinstance(v, list) and n < len(v):
            return v[n]
        if v is None and pre in d and isinstance(d[pre], list) and n < len(d[pre]):
            return d[pre][n]
    return None


def gate_text(el: dict, gate: str, regions: dict | None = None) -> str:
    """Approximate the text visible inside a named gate region."""
    d = el.get("data") or {}
    v = _field(d, gate)
    txt = flat_strings(v) if v is not None else str(d.get("title", ""))
    if regions and gate in regions and "title" in regions:
        g, t = regions[gate], regions["title"]
        inside = (abs(g["x"] - t["x"]) + t["w"] / 2 <= g["w"] / 2 + 4 and
                  abs(g["y"] - t["y"]) + t["h"] / 2 <= g["h"] / 2 + 4)
        if inside:
            txt += " " + str(d.get("title", ""))
    elif gate in WIDE:
        txt += " " + str(d.get("title", ""))
    return txt
