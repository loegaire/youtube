#!/usr/bin/env python3
"""Stage-plan helper: draft from a script's VISUAL lines, then validate.

The mapping step is deliberately manual (LLM/human): a script's VISUAL line is
prose, and turning it into concrete element specs is judgement. This tool does
the two mechanical halves:

  --draft script.md   For every scene block, print the VISUAL line plus the
                      concrete strings it names (backticked spans, URLs, paths,
                      years, host/domain tokens, quoted payload keys) as a
                      ready-to-fill skeleton. Feed the output to an LLM (or
                      fill it yourself) to produce stage-plan.json.

  --validate plan.json [--script script.md] [--captions captions.srt]
                      Enforce the v2 contract:
                        * known element type + slot, unique ids;
                        * slot rectangles may not overlap;
                        * every element carries >= 2 concrete strings;
                        * no element string may be a spoken sentence (anti-echo
                          at the source, not just at QA time);
                        * every focus target is a region the element renders;
                        * one plan block per script block, ids and parts aligned.
                      Also prints an advisory entity/echo report per block
                      using qa_coverage.py's own extractor.

Usage:
  stage_plan.py --draft <script.md>
  stage_plan.py --validate stage-plan-oauth.json --script <script.md> --captions captions.srt
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from difflib import SequenceMatcher
from pathlib import Path

# --------------------------------------------------------------------- schema

ELEMENT_TYPES = {
    # v3 metaphor scene: one dedicated kinetic composition per concept. Focus
    # targets are `scene` or `actor.<actor-id>` (ids are validated against the
    # element's own actor list in validate()).
    "MetaphorScene": ["scene", "actor.N"],
    "BrowserScreen": ["url", "chrome", "page", "page.N", "pageTag", "request", "response", "request.N", "response.N"],
    "StatusTable": ["table", "title", "caption", "row.N"],
    "TerminalPanel": ["cmd", "output", "line.N"],
    "ArticleCard": ["masthead", "date", "kicker", "headline", "body", "body.N"],
    "TimelineBand": ["axis", "card.N"],
    "CodePanel": ["code", "box", "title", "lang", "footer", "line.N"],
    "FieldTable": ["rows", "title", "caption", "row.N"],
    "ChatCard": ["thread", "msg.N"],
    "MailCard": ["subject", "from", "preview"],
    "GraphPanel": ["plot", "series.N"],
    "QuoteBanner": ["quote", "attribution"],
    "DanceBand": ["band", "node.N", "flaw.N"],
    "Checklist": ["row.N"],
    "QuizCard": ["question", "option.N"],
    "RuleBanner": ["text"],
}

SLOTS = {
    "full": (0, -40, 1700, 610),
    "wide": (0, -50, 1700, 560),
    "center": (0, -40, 1240, 610),
    "left": (-440, -30, 820, 620),
    "right": (440, -30, 820, 620),
    "topband": (0, -200, 1700, 300),
    "bottomrow": (0, 118, 1700, 252),
    "lefttop": (-440, -195, 820, 300),
    "leftbottom": (-440, 140, 820, 320),
    "righttop": (440, -195, 820, 300),
    "rightbottom": (440, 140, 820, 320),
    "trio0": (-570, -30, 540, 620),
    "trio1": (0, -30, 540, 620),
    "trio2": (570, -30, 540, 620),
    "rail": (0, -258, 1700, 180),
    "banner": (0, 284, 1700, 76),
    "bannerleft": (-280, 284, 1120, 76),
    "bannerright": (280, 284, 1120, 76),
    "bottom": (0, 150, 1700, 300),
    "topline": (0, -318, 1700, 66),
    # dense facsimile grids (mirror src/components/stage.tsx)
    "e00": (-425, -175, 830, 290), "e01": (425, -175, 830, 290),
    "e02": (-425, 48, 830, 140), "e03": (425, 48, 830, 140),
    "e04": (-425, 194, 830, 140), "e05": (425, 194, 830, 140),
    "f00": (-560, -125, 543, 380), "f01": (0, -125, 543, 380), "f02": (560, -125, 543, 380),
    "f10": (-560, 170, 543, 190), "f11": (0, 170, 543, 190), "f12": (560, 170, 543, 190),
}

META_KEYS = {
    "id", "type", "slot", "focus", "t", "when", "state", "act", "phase",
    # MetaphorScene actor/layout metadata (never material text)
    "kind", "layout", "tone", "x", "y", "w", "h", "rotate", "clamp",
    "from", "to", "dashed", "glyph", "align", "anchor", "language", "answer",
}


def concrete_strings(data, out=None):
    """Every string leaf that carries material (not metadata keys)."""
    out = [] if out is None else out
    if isinstance(data, dict):
        for k, v in data.items():
            if k in META_KEYS:
                continue
            concrete_strings(v, out)
    elif isinstance(data, list):
        for v in data:
            concrete_strings(v, out)
    elif isinstance(data, str):
        s = data.strip()
        if len(s) >= 3 and not re.fullmatch(r"[\d.]+", s):
            out.append(s)
    return out


def target_ok(kind: str, target: str) -> bool:
    for pat in ELEMENT_TYPES.get(kind, []):
        if pat.endswith(".N"):
            if re.fullmatch(re.escape(pat[:-2]) + r"\.\d+", target):
                return True
        elif pat == target:
            return True
    return False


# --------------------------------------------------------------------- script

PART_RE = re.compile(r"^##\s+(Part\s+\d+)\s*[—-]\s*(.*?)\s*\((\d+):(\d+)\s*[–-]\s*(\d+):(\d+)\)\s*$")
BLOCK_RE = re.compile(r"^\*\*\[(\d+):(\d+)\s*[–-]\s*(\d+):(\d+)\]\s*([A-Z/ ]+?)\s*—\s*(.+?)\*\*\s*$")


def parse_script(path: Path):
    parts, blocks = [], []
    cur_part = None
    cur = None
    in_dialogue = False
    buf: list[str] = []

    def flush():
        nonlocal buf, in_dialogue
        if cur is not None and buf:
            cur["dialogue"] = " ".join(x.strip() for x in buf).strip()
        buf = []
        in_dialogue = False

    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        pm = PART_RE.match(line)
        if pm:
            flush()
            cur = None
            cur_part = int(pm.group(1).split()[-1])
            parts.append({"part": cur_part, "title": pm.group(2).strip()})
            continue
        bm = BLOCK_RE.match(line)
        if bm:
            flush()
            if cur_part is None:
                continue
            cur = {
                "part": cur_part,
                "zone": bm.group(5).strip(),
                "name": bm.group(6).strip(),
                "h0": int(bm.group(1)) * 60 + int(bm.group(2)),
                "h1": int(bm.group(3)) * 60 + int(bm.group(4)),
                "visual": "",
                "dialogue": "",
            }
            blocks.append(cur)
            continue
        if cur is None:
            continue
        if line.startswith("VISUAL:"):
            cur["visual"] = line[len("VISUAL:"):].strip()
        elif line.startswith("DIALOGUE:"):
            rest = line[len("DIALOGUE:"):].strip()
            if rest.startswith('"'):
                rest = rest[1:]
            if rest.endswith('"'):
                rest = rest[:-1]
            buf = [rest]
            in_dialogue = True
        elif in_dialogue and line.strip():
            buf.append(line.strip())
    flush()
    return parts, blocks


def parse_srt(path: Path):
    cues = []
    if not path.exists():
        return cues
    for b in re.split(r"\n\s*\n", path.read_text(encoding="utf-8", errors="replace")):
        m = re.search(r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)", b)
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        s = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
        e = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        body = " ".join(l for l in b.splitlines()[2:] if l.strip()).strip()
        if body:
            cues.append({"start": s, "end": e, "text": body})
    return cues


def norm(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def norm_phrase(text: str) -> str:
    """Word-order-preserving normal form for provenance checks."""
    return " ".join(re.findall(r"[a-z0-9]+", text.lower()))


SOURCE_FIELDS = ("publisher", "title", "author", "date", "url")


def source_corpus(block: dict) -> list[str]:
    """Normalised text of a block's recorded research sources.

    `plan_sources` carries, per block, the real pages researched before the plan
    was written (url + publisher/title/author/date + quoted evidence). Stage
    strings that are not in the script's VISUAL line must be a phrase from one
    of these records — that is what makes a facsimile traceable.
    """
    out: list[tuple[int, str]] = []
    for si, s in enumerate(block.get("plan_sources") or []):
        if not isinstance(s, dict):
            continue
        for k in SOURCE_FIELDS:
            v = s.get(k)
            if isinstance(v, str):
                out.append((si, norm_phrase(v)))
        for e in s.get("evidence") or []:
            if isinstance(e, str):
                out.append((si, norm_phrase(e)))
    return [(i, c) for i, c in out if c]


def provenance(s: str, visual: str, corpus: list[str]) -> str | None:
    """'visual', 'visual+source', 'source:<idx>' or None for a stage string."""
    n = norm_phrase(s)
    if not n:
        return None
    vis = n in visual
    sidx = next((si for si, c in corpus if n in c), None)
    if vis and sidx is not None:
        return "visual+source"
    if vis:
        return "visual"
    if sidx is not None:
        return f"source:{sidx}"
    return None


def block_windows(blocks, cues):
    """Map each script block to its caption time window via word alignment."""
    words = []
    for c in cues:
        ws = c["text"].split()
        n = len(ws)
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(ws):
            words.append((norm(w), w, c["start"] + (i + 0.5) * span / n))
    dlg, spans, pos = [], [], 0
    for b in blocks:
        dw = [w for w in b["dialogue"].split() if norm(w)]
        spans.append((pos, pos + len(dw), b))
        dlg.extend(dw)
        pos += len(dw)
    sm = SequenceMatcher(None, [norm(w) for w in dlg], [w[0] for w in words], autojunk=False)
    d2c = {}
    for a, bb, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = bb + off
    out = []
    for d0, d1, blk in spans:
        idxs = [d2c[i] for i in range(d0, d1) if i in d2c]
        if not idxs:
            out.append((blk, 0.0, 0.0, []))
            continue
        c0, c1 = min(idxs), max(idxs) + 1
        t0 = max(0.0, words[c0][2] - 0.2)
        t1 = words[c1 - 1][2] + 0.3
        ov = [c for c in cues if c["end"] > t0 and c["start"] < t1]
        out.append((blk, t0, t1, ov))
    return out


# qa_coverage.py's exact entity extractor (parity is the whole point)
def qa_entities(text: str):
    STOP = {"the", "and", "for", "with", "that", "this", "from", "into", "your", "their", "when", "while",
            "then", "because", "before", "after", "these", "those", "there", "here", "what", "which",
            "older", "even", "also", "just", "only", "some", "many", "most", "such", "each", "both",
            "http", "https", "json", "api", "url", "sql", "php", "java", "ruby", "python", "get", "post",
            "put", "patch", "unix", "linux", "windows", "open", "sending", "instead", "again", "still",
            "now", "like", "over", "under", "about", "against", "without", "between", "across"}
    ents = set()
    for y in re.findall(r"\b(?:19|20)\d{2}\b", text):
        ents.add(y)
    for c in re.findall(r"\bCVE[ -]?\d{4}[ -]?\d{3,7}\b", text, re.I):
        ents.add(re.sub(r"[ -]", "-", c.upper()))
    for m2 in re.finditer(r"\b[A-Z][a-zA-Z0-9]{2,}\b", text):
        w = m2.group(0)
        if w.lower() in STOP:
            continue
        if m2.start() == 0 and w[1:].islower() and w.lower() in STOP | {
                "it", "if", "in", "on", "at", "as", "an", "a", "but", "so", "or", "no", "yes",
                "one", "two", "take", "note", "first", "second", "third", "next", "finally", "now", "then"}:
            continue
        ents.add(w)
    for a in re.findall(r"\$[\d,.]+|\b\d+(?:\.\d+)?%", text):
        ents.add(a)
    return {e.lower() for e in ents if len(e) >= 3}


ECHO_STOP = set("the a an and or of to in on for with that this is are was were be as at by it its from".split())


def words_of(text: str):
    return [w for w in re.findall(r"[a-z0-9]+", text.lower()) if w not in ECHO_STOP]


# ------------------------------------------------------------------- drafting

def draft(script: Path):
    parts, blocks = parse_script(script)
    print(f"# draft stage plan · {script} · {len(blocks)} blocks\n")
    print("# Fill each block's `elements` with specs; every element needs >= 2 concrete")
    print("# strings taken from the VISUAL line. Then run --validate.\n")
    plan = {"script": str(script), "series": "", "blocks": []}
    for i, b in enumerate(blocks, 1):
        vis = b["visual"]
        quoted = re.findall(r"`([^`]+)`", vis)
        urls = re.findall(r"https?://[^\s`\"')]+", vis)
        paths = re.findall(r"(?<![\w.])/(?:[A-Za-z0-9_][\w.-]*/?)+", vis)
        years = re.findall(r"\b(?:19|20)\d{2}\b", vis)
        hosts = re.findall(r"\b[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+){2,}\b", vis)
        caps = [w for w in re.findall(r"\b[A-Z][A-Za-z0-9]{2,}\b", vis)]
        cand = []
        for c in quoted + urls + paths + years + hosts + caps:
            c = c.strip(" .,;:")
            if c and c not in cand and len(c) >= 3:
                cand.append(c)
        print(f"## block {i:02d} · Part {b['part']} · {b['zone']} · {b['name']}")
        print(f"VISUAL: {vis}")
        print("CANDIDATE STRINGS: " + ", ".join(cand[:40]))
        print()
        plan["blocks"].append({
            "part": b["part"], "zone": b["zone"], "name": b["name"],
            "candidates": cand[:40], "elements": [],
        })
    out = script.parent / "stage-plan-draft.json"
    out.write_text(json.dumps(plan, indent=1, ensure_ascii=False), encoding="utf-8")
    print(f"# skeleton written to {out}")


# ----------------------------------------------------------------- validation

def validate(plan_path: Path, script: Path | None, captions: Path | None) -> int:
    plan = json.loads(plan_path.read_text(encoding="utf-8"))
    blocks = plan.get("blocks") or []
    errors: list[str] = []
    warnings: list[str] = []

    if not blocks:
        errors.append("plan has no blocks")

    scr_blocks = parse_script(script)[1] if script and script.exists() else []
    if scr_blocks and len(scr_blocks) != len(blocks):
        errors.append(f"{len(blocks)} plan blocks vs {len(scr_blocks)} script blocks")
    for i, (pb, sb) in enumerate(zip(blocks, scr_blocks), 1):
        if pb.get("name", "").strip() != sb["name"].strip():
            errors.append(f"block {i}: name mismatch ({pb.get('name')!r} vs {sb['name']!r})")
        if int(pb.get("part", 0)) != sb["part"]:
            errors.append(f"block {i}: part mismatch")

    n_elems = 0
    for bi, blk in enumerate(blocks, 1):
        seen_ids: set[str] = set()
        els = blk.get("elements") or []
        if not els:
            errors.append(f"block {bi}: no elements")
        rects = []
        for el in els:
            eid = el.get("id", "")
            kind = el.get("type", "")
            slot = el.get("slot", "")
            label = f"block {bi} element {eid or '<no id>'}"
            if not eid or not re.fullmatch(r"[a-z][a-z0-9-]*", eid):
                errors.append(f"{label}: bad id")
            elif eid in seen_ids:
                errors.append(f"{label}: duplicate id")
            seen_ids.add(eid)
            if kind not in ELEMENT_TYPES:
                errors.append(f"{label}: unknown type {kind!r}")
                continue
            if slot not in SLOTS:
                errors.append(f"{label}: unknown slot {slot!r}")
                continue
            x, y, w, h = SLOTS[slot]
            rects.append((slot, x - w / 2, y - h / 2, x + w / 2, y + h / 2))
            strings = concrete_strings(el.get("data"))
            if len(strings) < 2:
                errors.append(f"{label}: only {len(strings)} concrete strings (need >= 2)")
            focus = el.get("focus") or []
            if not focus:
                errors.append(f"{label}: no focus targets")
            actor_ids = ({a.get("id") for a in (el.get("data") or {}).get("actors", [])}
                         if kind == "MetaphorScene" else set())
            for f in focus:
                t = f.get("t", "")
                if kind == "MetaphorScene":
                    ok = t == "scene" or (t.startswith("actor.") and t[6:] in actor_ids)
                else:
                    ok = target_ok(kind, t)
                if not ok:
                    errors.append(f"{label}: focus target {t!r} not a {kind} region")
                if not f.get("when"):
                    errors.append(f"{label}: focus target {t!r} needs a `when` hint")
                if f.get("act") and f["act"] != "reveal" and kind not in ("MetaphorScene", "QuizCard", "DanceBand", "Checklist"):
                    errors.append(f"{label}: act {f['act']!r} not supported by {kind}")
            n_elems += 1
        for a in range(len(rects)):
            for b in range(a + 1, len(rects)):
                s1, x1, y1, x2, y2 = rects[a]
                s2, u1, v1, u2, v2 = rects[b]
                ox = min(x2, u2) - max(x1, u1)
                oy = min(y2, v2) - max(y1, v1)
                if ox > 8 and oy > 8:
                    errors.append(f"block {bi}: slots {s1} and {s2} overlap ({ox:.0f}x{oy:.0f}px)")

    # anti-echo at the source: no element string may reproduce a spoken sentence
    if scr_blocks:
        for bi, blk in enumerate(blocks, 1):
            dlg = " ".join(scr_blocks[bi - 1]["dialogue"].lower().split())
            for el in blk.get("elements") or []:
                for s in concrete_strings(el.get("data")):
                    s_low = " ".join(s.lower().split())
                    if len(s_low.split()) >= 6 and s_low in dlg:
                        errors.append(
                            f"block {bi} element {el.get('id')}: string is a spoken sentence: {s[:70]!r}"
                        )

    # provenance: every stage string must be named by the block's VISUAL line OR
    # be a phrase from one of the block's recorded research sources (facsimile
    # headlines, dates, quoted passages). Nothing invented reaches the stage.
    prov_rows: list[dict] = []
    if scr_blocks:
        for bi, blk in enumerate(blocks, 1):
            visual = norm_phrase(scr_blocks[bi - 1]["visual"])
            corpus = source_corpus(blk)
            for el in blk.get("elements") or []:
                for s in concrete_strings(el.get("data")):
                    if len(norm_phrase(s)) < 2:
                        continue
                    via = provenance(s, visual, corpus)
                    if via is None:
                        errors.append(
                            f"block {bi} element {el.get('id')}: string not in VISUAL or plan_sources: {s[:70]!r}"
                        )
                    else:
                        src = None
                        if "source" in via:
                            si = int(via.split(":")[1]) if via.startswith("source:") else next(
                                si for si, c in corpus if norm_phrase(s) in c)
                            src = (blk.get("plan_sources") or [{}])[si].get("url")
                        prov_rows.append({
                            "block": bi, "element": el.get("id"), "string": s,
                            "via": via.split(":")[0], "source": src,
                        })

    # distinctness: no two non-quiz blocks may share a visual signature, and the
    # recurring Dance may appear only in the declared build/recap blocks.
    if scr_blocks and len(blocks) == len(scr_blocks):
        dance_blocks = set(plan.get("dance_blocks") or [])
        sigs: dict[tuple, int] = {}
        for bi, blk in enumerate(blocks, 1):
            els = blk.get("elements") or []
            types = tuple(e.get("type") for e in els)
            if "DanceBand" in types and dance_blocks and bi not in dance_blocks:
                errors.append(f"block {bi}: DanceBand outside the declared build/recap blocks")
            if types and all(t == "QuizCard" for t in types):
                continue  # quiz format repeats by design; content differs
            layouts = tuple((e.get("data") or {}).get("layout", "") for e in els
                            if e.get("type") == "MetaphorScene")
            actor_kinds = tuple(sorted({
                a.get("kind") for e in els if e.get("type") == "MetaphorScene"
                for a in (e.get("data") or {}).get("actors", [])
            }))
            sig = (types, layouts, actor_kinds)
            if sig in sigs:
                errors.append(f"block {bi}: visual signature duplicates block {sigs[sig]}")
            else:
                sigs[sig] = bi
        if dance_blocks:
            used = {bi for bi, b in enumerate(blocks, 1)
                    if any(e.get("type") == "DanceBand" for e in b.get("elements") or [])}
            if used != dance_blocks:
                errors.append(f"DanceBand blocks {sorted(used)} != declared {sorted(dance_blocks)}")

    if prov_rows:
        n_vis = sum(1 for r in prov_rows if r["via"] in ("visual", "visual+source"))
        n_src = sum(1 for r in prov_rows if r["via"] in ("source", "visual+source"))
        n_both = sum(1 for r in prov_rows if r["via"] == "visual+source")
        out = plan_path.parent / "out/plan-provenance.json"
        out.parent.mkdir(parents=True, exist_ok=True)
        out.write_text(json.dumps({
            "plan": plan_path.name, "strings": len(prov_rows),
            "visual_backed": n_vis, "source_backed": n_src, "both": n_both,
            "rows": prov_rows,
        }, indent=1, ensure_ascii=False), encoding="utf-8")
        print(f"provenance: {len(prov_rows)} material strings — {n_vis} in VISUAL, "
              f"{n_src} traced to researched plan_sources ({n_both} to both) -> {out}")

    # advisory: entity coverage + echo estimate from the plan strings
    report = []
    if captions and captions.exists():
        cues = parse_srt(captions)
        windows = block_windows(scr_blocks, cues) if scr_blocks else []
        for (sb, t0, t1, ov), blk in zip(windows, blocks):
            stage_txt = " ".join(concrete_strings([e.get("data") for e in blk.get("elements", [])]))
            stage_low = stage_txt.lower()
            ents = set()
            for c in ov:
                ents |= qa_entities(c["text"])
            missing = sorted(e for e in ents if e not in stage_low)
            sw = set(words_of(stage_txt))
            worst = 0.0
            for c in ov:
                cw = set(words_of(c["text"]))
                if sw:
                    worst = max(worst, len(sw & cw) / len(sw))
            report.append({
                "block": blk.get("name"), "t0": round(t0, 1), "t1": round(t1, 1),
                "elements": len(blk.get("elements") or []),
                "cues": len(ov), "entities": len(ents),
                "missing": missing, "worst_echo": round(worst, 3),
                "stage_words": len(sw),
            })

    print(f"stage plan: {len(blocks)} blocks, {n_elems} elements")
    if report:
        print(f"{'blk':>3} {'t0':>6} {'t1':>6} {'el':>2} {'cues':>4} {'ents':>4} {'words':>5} {'echo':>5}  missing")
        for i, r in enumerate(report, 1):
            print(f"{i:>3} {r['t0']:>6.1f} {r['t1']:>6.1f} {r['elements']:>2} {r['cues']:>4} "
                  f"{r['entities']:>4} {r['stage_words']:>5} {r['worst_echo']:>5.2f}  "
                  f"{', '.join(r['missing'][:8])}{'…' if len(r['missing']) > 8 else ''}")
        high_echo = [r for r in report if r["worst_echo"] > 0.6]
        for r in high_echo:
            errors.append(f"block {r['block']!r}: NARRATION ECHO {r['worst_echo']:.0%} > 60%")
    print()
    for w in warnings:
        print("WARN:", w)
    for e in errors:
        print("ERROR:", e)
    print("RESULT:", "PASS" if not errors else f"FAIL ({len(errors)} errors)")
    return 0 if not errors else 1


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--draft", type=Path, help="script.md to draft from")
    ap.add_argument("--validate", type=Path, help="stage-plan.json to validate")
    ap.add_argument("--script", type=Path, default=None)
    ap.add_argument("--captions", type=Path, default=None)
    args = ap.parse_args()
    if args.draft:
        draft(args.draft)
        return 0
    if args.validate:
        sys.exit(validate(args.validate, args.script, args.captions))
    ap.print_help()


if __name__ == "__main__":
    main()
