#!/usr/bin/env python3
"""Word-timestamp FOCUS assignment (FOCUS-SYNC GATE, scene-compiler v4).

The gate finding was: "highlights don't match the words - off by a lot" —
beats tiled from segment durations, focus targets assigned lexically per
block, drifting whole sentences. The fix is to assign every beat's focus from
the words ACTUALLY SPOKEN inside its window (whisper word timestamps carried
into captions.srt by scripts/build_audio_csrf.py).

Rules:
  * candidates are the gates the beat's element has revealed by this beat
    (plan steps), so a focus target always exists in the component;
  * a candidate is scored by how many of the beat's spoken content words
    appear in the material behind that gate (row / line / label / value);
  * the beat's own new reveal wins unless another revealed gate of the same
    element matches the spoken words by a margin (MARGIN) — the reveal is the
    new information, so it should stay the focus when the words are generic;
  * fallback (no candidate matches) keeps the reveal gate.
"""
from __future__ import annotations

import re

STOP = set("""a an the and or of to in on for with that this is are was were be as at by it its
from your their they them we you our he she his her there here what which who whom whose when while then
than so such not no yes do does did done has have had having will would can could should may might must
about into over under again just only also even very more most much many any all both each other another
same new first second third next finally now like get gets got make makes made use used using one two
three four five six seven eight nine ten twenty thirty forty fifty hundred thousand million""".split())

# family gate prefix -> data array key
FAM = {
    "row": "rows", "line": "lines", "step": "steps", "chip": "chips", "card": "events",
    "node": "nodes", "src": "sources", "probe": "probes", "hop": "hops", "lane": "lanes",
    "option": "options", "variant": "variants", "scope": "scopes", "cookie": "cookies",
    "count": "stats", "pair": "pairs", "event": "events", "bar": "bars", "claim": "claims",
    "note": "notes", "seg": "segs", "stop": "stops", "flaw": "flaws", "shield": "shields",
    "code": "code", "part": "parts", "header": "headers",
}


def toks(s: str) -> set[str]:
    out = set()
    for w in re.findall(r"[a-z0-9]+", s.lower()):
        if len(w) >= 3 and w not in STOP:
            out.add(w)
    return out


def _flat(v) -> str:
    if isinstance(v, str):
        return v
    if isinstance(v, dict):
        return " ".join(_flat(x) for x in v.values())
    if isinstance(v, list):
        return " ".join(_flat(x) for x in v)
    return str(v)


PANEL_REGIONS = {
    "BrowserPage": ["page"], "HttpHistory": ["table"], "StatusTable": ["table"],
    "CodePanel": ["code"], "TerminalPanel": ["output"], "ArticleCard": ["body"],
    "QuizCard": ["answer"], "AmbientLoop": ["band"], "HeaderInspector": [],
}


def region_text(data: dict, gate: str) -> str:
    """Text that physically lives inside a gate's region (no panel chrome).

    The focus audit OCRs the crop only, so scoring must use the same content —
    including the element title or sibling rows inflated the assignment score
    and the crop came back with none of the spoken words.
    """
    m = re.match(r"([a-z]+)\.(\d+)$", gate)
    if m:
        key = FAM.get(m.group(1), m.group(1) + "s")
        arr = data.get(key)
        if isinstance(arr, list) and int(m.group(2)) < len(arr):
            return _flat(arr[int(m.group(2))])
        return ""
    if gate in ("table", "code", "output", "page", "body", "band", "answer", "cmd", "box", "rail"):
        # panel-level regions: everything the panel renders
        bits = []
        for k in ("lines", "rows", "stats", "bars", "steps", "cookies", "events", "sources",
                  "options", "probes", "hops", "nodes", "question", "url", "title", "pairs"):
            if k in data:
                bits.append(_flat(data[k]))
        return " ".join(bits)
    v = data.get(gate)
    return _flat(v) if v is not None else ""


def gate_text(data: dict, gate: str) -> str:
    bits = []
    m = re.match(r"([a-z]+)\.(\d+)$", gate)
    if m:
        key = FAM.get(m.group(1), m.group(1) + "s")
        arr = data.get(key)
        if isinstance(arr, list) and int(m.group(2)) < len(arr):
            bits.append(_flat(arr[int(m.group(2))]))
        # a gate's own label context
        bits.append(gate.replace(".", " "))
    else:
        v = data.get(gate)
        if v is not None:
            bits.append(_flat(v))
    for k in ("title", "caption", "kicker", "stamp", "name", "label", "url", "headline", "question"):
        if isinstance(data.get(k), str):
            bits.append(data[k])
    return " ".join(b for b in bits if b)


def assign(block: dict, beats: list[dict], caps: list[str], margin: float = 0.2) -> list[dict]:
    """Set beat['focus'] from the words spoken in [t0, t1).

    `caps[i]` is the caption text (real word-timestamp slice) of beat i.
    """
    els = {e["id"]: e for e in block["elements"]}
    revealed: dict[str, list[str]] = {eid: [] for eid in els}
    for i, b in enumerate(beats):
        eid = b["el"]
        gates_now = [g for g, _k in b.get("reveals", [])] or [b["reveal"]]
        for g0 in gates_now:
            if g0 not in revealed[eid]:
                revealed[eid].append(g0)
        for ex in b.get("extra", []) or []:
            e2 = ex.get("el")
            if e2 in revealed:
                for g0 in [g for g, _k in ex.get("reveals", [])]:
                    if g0 not in revealed[e2]:
                        revealed[e2].append(g0)
        want = toks(caps[i])
        data = els[eid]["data"]
        own = b["reveal"]
        best, best_score = own, 0.0
        for g in revealed[eid]:
            # score what the CUE BOX will actually cover (region_text). gate_text
            # adds the panel title/chrome, which made every gate of a title-card
            # panel score identically (the quiz card's own question beat then
            # framed option.2 while the words named the question).
            gt = toks(region_text(data, g))
            if not gt or not want:
                score = 0.0
            else:
                hit = len(want & gt)
                score = hit / min(len(want), 5)
            if g == own:
                score += 0.05  # tie-break toward the beat's own new material
            if score > best_score:
                best, best_score = g, score
        # only switch away from the reveal on a clear, material match
        if best != own and best_score < 0.34:
            best = own
        b["focus"] = best
        # CROSS-ELEMENT: the sentence may name material on another element that
        # is already visible (e.g. "In September two thousand eighteen" while the
        # beat reveals the Symantec masthead). The cue then frames that material
        # instead of the beat's own panel; the reveal is untouched, so coverage
        # and pacing stay exactly as assigned. Macro shots hide their siblings,
        # and the countdown beat is locked to its timer card.
        b.pop("focusEl", None)
        if own in ("timer",) or b.get("shot") == "macro":
            continue
        own_sc = 0.0
        if want:
            # score the region the CUE actually covers (region_text), not the
            # gate plus panel chrome (gate_text): including a panel title made
            # every gate of a titled panel score identically and the cue could
            # land on a row that carries none of the words.
            gt_own = toks(region_text(els[(b.get("focusEl") or eid)]["data"], b["focus"]))
            if gt_own:
                own_sc = len(want & gt_own) / min(len(want), 5)
        best_x, best_x_score = None, 0.0
        for e2, gates in revealed.items():
            if e2 == eid:
                continue
            d2 = els[e2]["data"]
            for g in gates:
                gt = toks(region_text(d2, g))
                if not gt or not want:
                    continue
                sc = len(want & gt) / min(len(want), 5)
                if sc > best_x_score:
                    best_x, best_x_score = (e2, g), sc
        if best_x is not None and best_x_score >= 0.34 and best_x_score >= own_sc + 0.15:
            b["focusEl"], b["focus"] = best_x
    return beats

SHOT_CYCLE = ["wide", "push-l", "push-r", "top", "drift", "bottom", "push-l", "wide"]
KIND_TRANS = {"sweep": "sweep", "stamp": "pulse", "snap": "pulse", "wipe": "sweep",
              "count": "pulse"}


def assign_beats(block: dict, caps: list[str], locked: dict[int, dict] | None = None) -> list[dict]:
    """Choose each beat's (element, reveal, focus) from the words spoken in it.

    The narration names the thing it is talking about; the beat moves the
    highlight to the region that carries those words. A beat may reveal a NEW
    gate on a panel while the highlight frames an EARLIER gate of the same
    panel (the region the words name) — the reveal keeps adding new material,
    the cue follows the sentence.

    Constraints: one reveal per (element, gate), every element revealed at
    least once, quiz countdown slots locked to their authored beat.
    """
    els = block["elements"]
    data = {e["id"]: e["data"] for e in els}
    pool = [(e["id"], rv, kd, i) for e in els for i, (rv, kd) in enumerate(e["steps"])]
    steps_of = {e["id"]: [rv for rv, _ in e["steps"]] for e in els}
    used: set[tuple[str, str]] = set()
    need = {e["id"] for e in els}
    locked = locked or {}
    beats, prev_el = [], None
    gt_cache: dict[tuple[str, str], set[str]] = {}

    def gt(eid: str, gate: str) -> set[str]:
        key = (eid, gate)
        if key not in gt_cache:
            gt_cache[key] = toks(region_text(data[eid], gate))
        return gt_cache[key]

    for k, cap in enumerate(caps):
        n_left = len(caps) - k
        want = toks(cap)
        if k in locked:
            sp = locked[k]
            eid, rv, kd = sp["el"], sp["reveal"], sp["kind"]
            focus = rv
        else:
            best, best_s = None, -9.9
            for eid, rv, kd, si in pool:
                if (eid, rv) in used:
                    continue
                if n_left <= len(need) and eid not in need:
                    continue
                # the region the words name: any gate of this panel that is
                # already visible, or the one this beat reveals
                cands = [g for g in steps_of[eid] if (eid, g) in used] + [rv]
                focus, f_s = rv, 0.0
                for g in cands:
                    g2 = gt(eid, g)
                    sc = len(want & g2) / min(len(want), 5) if (want and g2) else 0.0
                    if g == rv:
                        sc += 0.04      # the new material is the natural focus
                    if sc > f_s:
                        focus, f_s = g, sc
                s = f_s
                if eid == prev_el:
                    s += 0.10
                if eid in need:
                    s += 0.06
                if si == len([r for r in steps_of[eid] if (eid, r) in used]):
                    s += 0.05
                if s > best_s:
                    best, best_s = (eid, rv, kd, focus), s
            if best is None:
                raise SystemExit(f"{block['name']}: no candidate at beat {k + 1}")
            eid, rv, kd, focus = best
        used.add((eid, rv))
        need.discard(eid)
        shot = SHOT_CYCLE[k % len(SHOT_CYCLE)]
        trans = KIND_TRANS.get(kd, "glide")
        if prev_el is not None and eid != prev_el and trans != "sweep":
            trans = "push"
        prev_el = eid
        beats.append({"el": eid, "reveal": rv, "focus": focus, "kind": kd,
                      "shot": shot, "trans": trans, "cap": cap})
    return beats