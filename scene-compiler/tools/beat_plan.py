#!/usr/bin/env python3
"""Beat-plan compiler: script.md (+ captions.srt) -> beat-plan.json.

Parses the house script format:

    ## Part N — title (m:ss–m:ss)
    **[m:ss–m:ss] ZONE — name**
    VISUAL: ...
    DIRECTION: ...
    DIALOGUE: "..."

and slices the spoken words into contiguous 1.6-3.4 s beats whose boundaries
sit on clause/word gaps. Each beat carries the exact spoken text, on-screen
entities (regex + capitalised-word extraction, parity with qa_coverage.py),
a template choice, the highlight elements carried from the previous beat and a
transition. Timing is anchored to captions.srt when supplied (the script's
header timestamps are stale); otherwise the header spans are used.

Usage:
  beat_plan.py <script.md> [--captions captions.srt] [--duration 704.8]
               [--target 2.2] [--min 1.6] [--max 3.4] [--out beat-plan.json]
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from dataclasses import dataclass, field, asdict
from difflib import SequenceMatcher
from pathlib import Path

# ---------------------------------------------------------------- script parse

PART_RE = re.compile(
    r"^##\s+(Part\s+\d+)\s*[—-]\s*(.*?)\s*\((\d+):(\d+)\s*[–-]\s*(\d+):(\d+)\)\s*$"
)
BLOCK_RE = re.compile(
    r"^\*\*\[(\d+):(\d+)\s*[–-]\s*(\d+):(\d+)\]\s*([A-Z/ ]+?)\s*—\s*(.+?)\*\*\s*$"
)

STOP_CAPS = {
    # EXACTLY qa_coverage.py's stoplist — entity extraction must stay at parity
    # or the per-cue coverage gate fails on sentence-initial words.
    "the", "and", "for", "with", "that", "this", "from", "into", "your", "their",
    "http", "https", "json", "api", "url", "sql", "php", "java", "ruby", "python",
    "get", "post", "put", "patch", "unix", "linux", "windows",
}


@dataclass
class Block:
    part_no: int
    part_title: str
    zone: str
    name: str
    h0: float
    h1: float
    dialogue: str = ""
    visual: str = ""

    @property
    def part_label(self) -> str:
        return f"Part {self.part_no}"


def clock_to_s(m: str, s: str) -> float:
    return int(m) * 60 + int(s)


def parse_script(path: Path):
    parts: list[tuple[int, str, float, float]] = []
    blocks: list[Block] = []
    cur_part: tuple[int, str] | None = None
    cur_block: Block | None = None
    in_dialogue = False
    dialogue_buf: list[str] = []

    def flush_dialogue():
        nonlocal dialogue_buf, in_dialogue
        if cur_block is not None and dialogue_buf:
            cur_block.dialogue = " ".join(x.strip() for x in dialogue_buf).strip()
        dialogue_buf = []
        in_dialogue = False

    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.rstrip()
        pm = PART_RE.match(line)
        if pm:
            flush_dialogue()
            cur_block = None
            cur_part = (int(pm.group(1).split()[-1]), pm.group(2).strip())
            parts.append((cur_part[0], cur_part[1],
                          clock_to_s(pm.group(3), pm.group(4)),
                          clock_to_s(pm.group(5), pm.group(6))))
            continue
        bm = BLOCK_RE.match(line)
        if bm:
            flush_dialogue()
            if cur_part is None:
                continue
            cur_block = Block(
                part_no=cur_part[0],
                part_title=cur_part[1],
                zone=bm.group(5).strip(),
                name=bm.group(6).strip(),
                h0=clock_to_s(bm.group(1), bm.group(2)),
                h1=clock_to_s(bm.group(3), bm.group(4)),
            )
            blocks.append(cur_block)
            continue
        if cur_block is None:
            continue
        if line.startswith("VISUAL:"):
            cur_block.visual = line[len("VISUAL:"):].strip()
        elif line.startswith("DIALOGUE:"):
            rest = line[len("DIALOGUE:"):].strip()
            if rest.startswith('"'):
                rest = rest[1:]
            if rest.endswith('"'):
                rest = rest[:-1]
            dialogue_buf = [rest]
            in_dialogue = True
        elif in_dialogue and line.strip():
            dialogue_buf.append(line.strip())
    flush_dialogue()
    return parts, blocks


# -------------------------------------------------------------------- captions

def parse_srt(path: Path):
    cues = []
    text = path.read_text(encoding="utf-8", errors="replace")
    for b in re.split(r"\n\s*\n", text):
        m = re.search(
            r"(\d+):(\d+):(\d+)[,.](\d+)\s*-->\s*(\d+):(\d+):(\d+)[,.](\d+)", b)
        if not m:
            continue
        g = [int(x) for x in m.groups()]
        start = g[0] * 3600 + g[1] * 60 + g[2] + g[3] / 1000
        end = g[4] * 3600 + g[5] * 60 + g[6] + g[7] / 1000
        body = " ".join(l for l in b.splitlines()[2:] if l.strip()).strip()
        if body:
            cues.append({"start": start, "end": end, "text": body})
    return cues


def norm_word(w: str) -> str:
    return re.sub(r"[^a-z0-9]", "", w.lower())


def cue_words(cues):
    """[(norm, orig, t)] — word times linearly distributed inside each cue."""
    out = []
    for c in cues:
        words = c["text"].split()
        n = len(words)
        span = max(0.05, c["end"] - c["start"])
        for i, w in enumerate(words):
            t = c["start"] + (i + 0.5) * span / n
            out.append((norm_word(w), w, t))
    return out


# ---------------------------------------------------------------- entity regex

YEAR_RE = re.compile(r"\b(?:19|20)\d{2}\b")
CVE_RE = re.compile(r"\bCVE[ -]?\d{4}[ -]?\d{3,7}\b", re.I)
CAP_RE = re.compile(r"\b[A-Z][a-zA-Z0-9]{2,}\b")
AMOUNT_RE = re.compile(r"\$[\d,.]+|\b\d+(?:\.\d+)?%")
URL_RE = re.compile(r"https?://[^\s\"'`,)]+")
PATH_RE = re.compile(r"(?<![\w.])/(?:[A-Za-z0-9_][\w.-]*/?){1,6}")
IP_RE = re.compile(r"\b\d{1,3}(?:\.\d{1,3}){3}\b")
CODE_RE = re.compile(
    r"\b(?:[A-Za-z][A-Za-z0-9]*_[A-Za-z0-9_]+"          # snake_case
    r"|[a-z]+[A-Z][A-Za-z0-9]*"                          # camelCase
    r"|[A-Za-z]+=[A-Za-z0-9_.*-]+"                       # key=value
    r"|[A-Z]{2,}[0-9]{2,}"                               # SHA256, RFC6749
    r"|\*?\.[A-Za-z]{2,}(?:\.[A-Za-z]{2,})+"             # *.company.com
    r"|[A-Za-z]+\.[A-Za-z]+\([^)]*\))"                   # method(...)
)


def extract_entities(text: str):
    """Ordered unique concrete entities (original case), qa_coverage parity+."""
    found: list[str] = []

    def add(e: str):
        e = e.strip().strip("\"'`.,;:")
        if len(e) < 3:
            return
        low = e.lower()
        if low not in {x.lower() for x in found}:
            found.append(e)

    for m in YEAR_RE.finditer(text):
        add(m.group(0))
    for m in CVE_RE.finditer(text):
        add(re.sub(r"[ -]", "-", m.group(0).upper()))
    for m in AMOUNT_RE.finditer(text):
        add(m.group(0))
    for m in IP_RE.finditer(text):
        add(m.group(0))
    for m in URL_RE.finditer(text):
        add(m.group(0))
    for m in PATH_RE.finditer(text):
        add(m.group(0))
    for m in CODE_RE.finditer(text):
        add(m.group(0))
    for m in CAP_RE.finditer(text):
        w = m.group(0)
        if w.lower() in STOP_CAPS:
            continue
        add(w)
    return found


def strong_entities(text: str):
    """Entities that are not merely sentence-initial capitalised words."""
    strong = []
    for e in extract_entities(text):
        low = e.lower()
        if low in STOP_CAPS:
            continue
        # sentence-initial capitalised words: first word of a sentence
        m = re.search(r"(?:^|[.!?]\s+)" + re.escape(e), text)
        if m and e[0].isupper() and not re.search(r"\d", e):
            # still strong if it is a known multi-cap brand-ish token
            if not re.search(r"[a-z][A-Z]", e):
                continue
        strong.append(e)
    return strong


# ------------------------------------------------------------------ beat build

TEMPLATES = [
    "ArticleCard", "BrowserScreen", "TerminalPanel", "GraphPanel", "TimelineBand",
    "CodePanel", "ChatCard", "MailCard", "StatusTable", "QuoteBanner",
]

TRANSITION_BY_TEMPLATE = {
    "ArticleCard": "slide",
    "BrowserScreen": "swap",
    "TerminalPanel": "typewriter",
    "GraphPanel": "zoom",
    "TimelineBand": "slide",
    "CodePanel": "emphasize",
    "ChatCard": "swap",
    "MailCard": "slide",
    "StatusTable": "swap",
    "QuoteBanner": "zoom",
}


def pick_template(text: str, zone: str, visual: str, prev: str | None,
                  entity_n: int, cue_n: int, beat_i: int) -> str:
    """Content-first template choice: one dominant keyword bucket per beat.

    ArticleCard is the narrative default; concrete keyword categories override
    it; entity-poor beats fall back to QuoteBanner. A light rotation + a repeat
    penalty keep consecutive beats from looking identical.
    """
    low = text.lower()
    vis = visual.lower()
    scores = {t: 0.35 for t in TEMPLATES}
    scores["ArticleCard"] += 1.45
    scores["QuoteBanner"] -= 0.6

    buckets = [
        ("TimelineBand", r"\b(?:19|20)\d{2}\b|\b(?:january|february|march|april|may|"
                         r"june|july|august|september|october|november|december)\b|"
                         r"\b(?:disclosed|timeline)\b"),
        ("StatusTable", r"\b(?:get|post|put|patch)\s+/|/auth\b|/token\b|/reg\b|"
                        r"/oauth-linking|/\.well-known|\b302\b|\b200 ok\b|\b401\b|"
                        r"\bset-cookie\b|\breferer\b|\bstatus code\b|\bresponse row\b|"
                        r"\bauthenticate\b"),
        ("BrowserScreen", r"\burl\b|\bbrowser\b|\bfragment\b|#access_token|\bhash\b|"
                          r"\bredirect_uri\b|\bredirect\b|\bcallback\b|location\.hash|"
                          r"location\.href|\biframe\b|\bpostmessage\b|\bopenid-configuration\b"),
        ("TerminalPanel", r"\bterminal\b|\bcommand line\b|\bshell\b|\bcurl\b|\bburp\b|"
                          r"\brepeater\b|\bproxy history\b"),
        ("CodePanel", r"\bcode\b|\bfunction\b|\bresponse_type\b|\bcode_challenge\b|"
                       r"\bcode_verifier\b|\bsha256\b|\bsha two|\bjwt\b|\bidtoken\b|"
                       r"\bclient_id\b|\bemail_verified\b|\baudience\b|\bissuer\b|"
                       r"\biss\b|\baud\b|\bclaim\b|\bsignature\b|\bjson\b|\bscope=\b"),
        ("MailCard", r"\be-?mail\b|\binbox\b|\bnewsletter\b"),
        ("ChatCard", r"\bchat\b|\bmessage\b|\bconsent\b|\bconversation\b|\boption\b"),
        ("GraphPanel", r"\bmillion\b|\bhundreds\b|\bpercent\b|%|\bexposed\b|"
                       r"\bgraph\b|\bgrowth\b|\bscale\b"),
    ]
    for tmpl, pat in buckets:
        if re.search(pat, low):
            scores[tmpl] += 2.9

    # entity-rich beats favour structured data; entity-poor beats quote speech
    if cue_n <= 1:
        scores["QuoteBanner"] += 2.6
        scores["GraphPanel"] += 0.2
    elif cue_n >= 3:
        for t in ("StatusTable", "CodePanel", "TimelineBand", "GraphPanel"):
            scores[t] += 0.3
    if zone == "QUIZ CARD":
        scores["ChatCard"] += 3.2
        scores["QuoteBanner"] -= 1.6
    if zone == "FULL" and "timeline" in vis:
        scores["TimelineBand"] += 1.2

    # a stable rotation keeps neighbouring beats from looking identical
    scores[TEMPLATES[beat_i % len(TEMPLATES)]] += 0.4
    if prev is not None:
        scores[prev] -= 1.35
    ranked = sorted(TEMPLATES, key=lambda t: scores[t], reverse=True)
    return ranked[0]


def split_words(words, target=2.2, min_d=1.6, max_d=3.4):
    """Yield (start, end, [words]) segments of min_d-max_d seconds.

    `words` is [(norm, orig, t)] sorted by time. A beat ends just after its
    last word (in the pause before the next word), so boundaries never cut a
    word and short beats only occur for trailing fragments, which are merged.
    """
    if not words:
        return []
    segs = []
    i = 0
    n = len(words)
    while i < n:
        start_t = words[i][2]
        j = i
        last_clause = -1
        last_gap = -1
        while j < n:
            w = words[j][1]
            el = words[j][2] - start_t
            if re.search(r"[.,;:!?][\"')\]]?$", w) and el >= min_d:
                last_clause = j
            if j + 1 < n and words[j + 1][2] - words[j][2] >= 0.55 and el >= min_d:
                last_gap = j
            if el >= target + 0.55:
                break
            j += 1
        cut = None
        if last_clause >= 0 and (words[last_clause][2] - start_t) <= target + 0.6:
            cut = last_clause
        elif last_gap >= 0:
            cut = last_gap
        elif j >= n:
            cut = n - 1
        else:
            k = i
            while k < n and words[k][2] - start_t < target - 0.15:
                k += 1
            cut = min(max(k, i), n - 1)
        j = cut + 1
        seg = words[i:j]
        end_t = seg[-1][2] + 0.14
        if j < n:
            end_t = min(end_t, words[j][2])
        segs.append((start_t, end_t, seg))
        i = j

    # merge sub-1.4s fragments into a neighbour (keeps beats >= ~1.5 s)
    merged = []
    for seg in segs:
        if merged and (seg[1] - seg[0] < 1.4):
            ps, pe, pw = merged[-1]
            if seg[1] - ps <= max_d + 0.2:
                merged[-1] = (ps, seg[1], pw + seg[2])
                continue
        if merged and (merged[-1][1] - merged[-1][0] < 1.4) and (seg[1] - merged[-1][0] <= max_d + 0.2):
            ps, pe, pw = merged[-1]
            merged[-1] = (ps, seg[1], pw + seg[2])
            continue
        merged.append(seg)
    return merged


# --------------------------------------------------------------- plan assembly

def build_plan(script: Path, captions: Path | None, duration: float | None,
               target: float, min_d: float, max_d: float):
    parts, blocks = parse_script(script)
    if not blocks:
        raise SystemExit("no blocks parsed from script")
    cues = parse_srt(captions) if captions else []
    all_words = cue_words(cues) if cues else []
    runtime = duration
    if runtime is None:
        runtime = (cues[-1]["end"] + 0.3) if cues else blocks[-1].h1
    if not all_words:
        raise SystemExit("this compiler needs captions.srt for word timing")

    # map each dialogue word onto the caption word stream
    cap_norm = [w[0] for w in all_words]
    dialog_words: list[str] = []
    spans: list[tuple[int, int, Block]] = []   # dialogue index ranges per block
    pos = 0
    for b in blocks:
        dw = [w for w in b.dialogue.split() if norm_word(w)]
        spans.append((pos, pos + len(dw), b))
        dialog_words.extend(dw)
        pos += len(dw)
    dlg_norm = [norm_word(w) for w in dialog_words]
    sm = SequenceMatcher(None, dlg_norm, cap_norm, autojunk=False)
    d2c: dict[int, int] = {}
    for a, b, size in sm.get_matching_blocks():
        for off in range(size):
            d2c[a + off] = b + off

    beats: list[dict] = []
    prev_entities: list[str] = []
    for (d0, d1, blk) in spans:
        # caption index range for this block
        idxs = [d2c[i] for i in range(d0, d1) if i in d2c]
        if not idxs:
            continue
        c0, c1 = min(idxs), max(idxs) + 1
        words = all_words[c0:c1]
        # fill in unmatched dialogue words by interpolation
        segs = split_words(words, target, min_d, max_d)
        if not segs:
            continue
        for si, (s0, s1, sw) in enumerate(segs):
            text = " ".join(w[1] for w in sw).strip()
            if not text:
                text = blk.name
            # caption cue(s) overlapping this beat -> rail entity union, so
            # every frame of a cue carries the cue's full entity set
            cue_ents: list[str] = []
            for c in cues:
                if c["end"] > s0 + 0.02 and c["start"] < s1 - 0.02:
                    for e in extract_entities(c["text"]):
                        if e.lower() not in {x.lower() for x in cue_ents}:
                            cue_ents.append(e)
            own = extract_entities(text)
            strong = strong_entities(text)
            for e in own:
                if e.lower() not in {x.lower() for x in cue_ents}:
                    cue_ents.append(e)
            tpl = pick_template(text, blk.zone, blk.visual,
                                beats[-1]["template"] if beats else None,
                                len(strong), len(cue_ents), len(beats))
            transition = TRANSITION_BY_TEMPLATE[tpl]
            carry = []
            if beats:
                prev = {e.lower() for e in beats[-1]["entities"]}
                carry = [e for e in cue_ents if e.lower() in prev][:4]
            beat = {
                "t0": round(s0, 3),
                "t1": round(s1, 3),
                "text": text,
                "entities": cue_ents,
                "own_entities": own,
                "strong_entities": strong,
                "template": tpl,
                "highlight": carry,
                "transition": transition,
                "part": blk.part_no,
                "part_title": blk.part_title,
                "zone": blk.zone,
                "block": blk.name,
                "visual": blk.visual,
                "index": len(beats),
            }
            beats.append(beat)
            prev_entities = cue_ents

    if not beats:
        raise SystemExit("no beats produced")

    # contiguity: boundaries sit in the pause between the last word of one beat
    # and the first word of the next, so no beat swallows the following pause.
    orig = [(b["t0"], b["t1"]) for b in beats]
    for i in range(len(beats) - 1):
        midpoint = round((orig[i][1] + orig[i + 1][0]) / 2.0, 3)
        boundary = min(midpoint, round(orig[i][1] + 0.18, 3))
        beats[i]["t1"] = boundary
        beats[i + 1]["t0"] = boundary
    beats[0]["t0"] = 0.0
    beats[-1]["t1"] = float(runtime)
    # fold leftover sub-1.3s fragments into the following beat (text order kept)
    folded: list[dict] = []
    i = 0
    while i < len(beats):
        b = beats[i]
        d = b["t1"] - b["t0"]
        if d < 1.3 and i + 1 < len(beats):
            nxt = beats[i + 1]
            if nxt["t1"] - b["t0"] <= 3.6:
                nxt["t0"] = b["t0"]
                nxt["text"] = (b["text"] + " " + nxt["text"]).strip()
                for e in b["entities"]:
                    if e.lower() not in {x.lower() for x in nxt["entities"]}:
                        nxt["entities"].append(e)
                i += 1
                continue
        folded.append(b)
        i += 1
    beats = folded
    for i, b in enumerate(beats):
        b["index"] = i
    beats[0]["t0"] = 0.0
    beats[-1]["t1"] = float(runtime)
    if beats[-1]["t1"] - beats[-1]["t0"] > 3.6:
        # split the oversized tail beat into <=3.0 s hold beats
        b = beats.pop()
        cur = b["t0"]
        while runtime - cur > 0.05:
            span = min(2.6, runtime - cur)
            nb = dict(b)
            nb["t0"] = round(cur, 3)
            nb["t1"] = round(cur + span, 3)
            nb["index"] = len(beats)
            nb["highlight"] = []
            beats.append(nb)
            cur += span

    # Rebuild entity sets against the FINAL beat spans (boundary snapping and
    # fragment folding moved beats after the first pass). A beat's rail is the
    # union of every caption cue it overlaps, so any frame sampled inside a cue
    # shows that cue's full entity set.
    prev_ents: list[str] = []
    for b in beats:
        ents: list[str] = []
        for c in cues:
            if c["end"] > b["t0"] + 0.02 and c["start"] < b["t1"] - 0.02:
                for e in extract_entities(c["text"]):
                    if e.lower() not in {x.lower() for x in ents}:
                        ents.append(e)
        own = extract_entities(b["text"])
        for e in own:
            if e.lower() not in {x.lower() for x in ents}:
                ents.append(e)
        prev_low = {x.lower() for x in prev_ents}
        b["entities"] = ents
        b["own_entities"] = own
        cue_bits: list[str] = []
        for c in cues:
            if c["end"] > b["t0"] + 0.02 and c["start"] < b["t1"] - 0.02:
                if c["text"] not in cue_bits:
                    cue_bits.append(c["text"])
        b["cue_text"] = " ".join(cue_bits)
        b["strong_entities"] = strong_entities(b["text"])
        b["highlight"] = [e for e in ents if e.lower() in prev_low][:4]
        b.setdefault("cue_text", b["text"])
        prev_ents = ents
        # entity-poor beats read as a pull-quote of the spoken words
        if len(ents) <= 1 and b["template"] not in ("ChatCard", "MailCard"):
            b["template"] = "QuoteBanner"
            b["transition"] = "zoom"
    total = sum(b["t1"] - b["t0"] for b in beats)
    return {
        "script": str(script),
        "captions": str(captions) if captions else None,
        "runtime": round(float(runtime), 3),
        "target_beat_s": target,
        "beat_range_s": [min_d, max_d],
        "parts": [{"part": p[0], "title": p[1]} for p in parts],
        "beats": beats,
        "stats": {
            "beats": len(beats),
            "total_s": round(total, 3),
            "density": round(len(beats) / runtime, 3) if runtime else 0,
            "min_beat": round(min(b["t1"] - b["t0"] for b in beats), 3),
            "max_beat": round(max(b["t1"] - b["t0"] for b in beats), 3),
            "templates": {},
        },
    }


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("script")
    ap.add_argument("--captions", default=None)
    ap.add_argument("--duration", type=float, default=None)
    ap.add_argument("--target", type=float, default=1.8)
    ap.add_argument("--min", dest="min_d", type=float, default=1.6)
    ap.add_argument("--max", dest="max_d", type=float, default=3.4)
    ap.add_argument("--out", default="beat-plan.json")
    args = ap.parse_args()

    captions = Path(args.captions) if args.captions else None
    plan = build_plan(Path(args.script), captions, args.duration,
                      args.target, args.min_d, args.max_d)
    counts: dict[str, int] = {}
    for b in plan["beats"]:
        counts[b["template"]] = counts.get(b["template"], 0) + 1
    plan["stats"]["templates"] = dict(sorted(counts.items(), key=lambda kv: -kv[1]))
    out = Path(args.out)
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text(json.dumps(plan, indent=1), encoding="utf-8")
    s = plan["stats"]
    print(f"beats={s['beats']} runtime={plan['runtime']}s "
          f"density={s['density']}/s beat={s['min_beat']}-{s['max_beat']}s")
    print("templates:", ", ".join(f"{k}:{v}" for k, v in s["templates"].items()))
    print("wrote", out)


if __name__ == "__main__":
    main()
