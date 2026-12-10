#!/usr/bin/env python3
"""Scene emitter: beat-plan.json -> src/scenes/*.tsx + src/project.ts.

One scene file per ~30 s block (12-15 beats, split at part boundaries). Every
beat becomes a real shot call site: `yield* shot("bNN", (ctx) => { ... })`,
with its template data inlined and D/CAPS derived from the plan. The D records
are the beat spans, so total project duration equals the planned runtime.

Usage:
  emit_scenes.py [beat-plan.json] [--src src] [--audio /narration-real.wav]
"""
from __future__ import annotations

import argparse
import json
import math
import re
from pathlib import Path

# --------------------------------------------------------------- data shaping

KNOWN_SOURCES = [
    ("Booking", "BOOKING.COM / SALT LABS"),
    ("Microsoft", "MICROSOFT SECURITY"),
    ("Azure", "MICROSOFT AZURE AD"),
    ("Grammarly", "GRAMMARLY ENGINEERING"),
    ("Descope", "DESCOPE BLOG"),
    ("PortSwigger", "PORTSWIGGER ACADEMY"),
    ("Vidio", "VIDIO SECURITY"),
    ("Bukalapak", "BUKALAPAK ENGINEERING"),
]

MONTHS = ["january", "february", "march", "april", "may", "june", "july",
          "august", "september", "october", "november", "december"]


def sentences(text: str) -> list[str]:
    parts = re.split(r"(?<=[.!?])\s+", text.strip())
    return [p.strip() for p in parts if p.strip()]


def mmss(t: float) -> str:
    return f"{int(t // 60)}:{int(t % 60):02d}"


def code_tokens(b: dict) -> list[str]:
    out = []
    for e in b.get("entities", []) + b.get("own_entities", []):
        if re.search(r"[_=]|\.\w|/\w|\b[A-Z]{2,}\d|\b[A-Za-z]+\(", e) and len(e) >= 4:
            if e.lower() not in {x.lower() for x in out}:
                out.append(e)
    return out


def best_source(b: dict) -> str:
    for key, name in KNOWN_SOURCES:
        if any(key.lower() in e.lower() for e in b.get("entities", [])) or \
           key.lower() in b["text"].lower():
            return name
    return "SECURITY DISPATCH"


def date_entity(b: dict) -> str:
    month = next((e for e in b.get("entities", []) if e.lower() in MONTHS), "")
    texts = " ".join(b.get("entities", [])) + " " + b.get("visual", "") + " " + b.get("block", "")
    ym = re.search(r"(?:19|20)\d{2}", texts)
    if month and ym:
        return f"{month} {ym.group(0)}"
    for e in b.get("entities", []):
        if re.fullmatch(r"(?:19|20)\d{2}", e) or e.lower() in MONTHS:
            return e
    return f"PART {b['part']} · {mmss(b['t0'])}"


def quiz_options(visual: str) -> list[str]:
    if "options" not in visual.lower():
        return []
    tail = visual.split("Options:", 1)[-1]
    out = []
    for p in re.split(r"`?\s*\d\)\s*", tail):
        p = p.strip().strip("`\"',. ")
        if not p:
            continue
        out.append(re.sub(r"`+\s*$", "", p)[:170].strip())
        if len(out) == 3:
            break
    return out


def template_data(b: dict) -> dict:
    text = b["text"]
    sents = sentences(text)
    ents = b.get("entities", [])
    zone = b["zone"]
    block = b["block"]
    tokens = code_tokens(b)
    tpl = b["template"]

    if tpl == "ArticleCard":
        csents = sentences(b.get("cue_text") or text)
        title = csents[0] if csents else text
        prose = [re.sub(r"[`]", "", x) for x in sentences(b.get("visual", ""))[:2]]
        body = csents[1:] if len(csents) > 1 else (prose or [block, f"{zone} · {b['part_title']}"])
        if len(title) > 82:
            title = title[:79].rsplit(" ", 1)[0] + "…"
        return {
            "source": best_source(b),
            "kicker": block,
            "title": title,
            "body": body,
            "date": date_entity(b),
        }

    if tpl == "BrowserScreen":
        url = None
        for e in ents:
            if e.startswith("http"):
                url = e
                break
            if re.match(r"^/[A-Za-z0-9_]", e):
                url = "https://blog.example.com" + e
                break
        if not url:
            url = "https://blog.example.com/auth?response_type=token"
        page = block if block else zone
        return {"url": url, "pageTitle": page, "lines": sents or [text]}

    if tpl == "TerminalPanel":
        cmd = tokens[0] if tokens else "curl -s https://oauth-server/reg"
        if cmd.startswith("http"):
            cmd = "curl -s " + cmd
        extra = [re.sub(r"[`]", "", x)[:120] for x in sentences(b.get("visual", ""))[:2]]
        return {
            "title": block or "proxy shell",
            "prompt": "wiener@blog:~$" if "wiener" in text.lower() else "analyst@lab:~$",
            "command": cmd,
            "output": (sents[:2] + extra)[:4] or [text],
        }

    if tpl == "GraphPanel":
        years = [e for e in ents if re.fullmatch(r"(?:19|20)\d{2}", e)]
        labels = years[:7] or ["Mar", "Jun", "Oct", "2024", "2025", "2026", "2027"]
        base = [0.08, 0.16, 0.28, 0.42, 0.58, 0.76, 0.94]
        shift = (b["index"] * 7) % 9
        risky = [min(0.97, v + 0.04 * ((i + shift) % 3)) for i, v in enumerate(base)]
        return {
            "kind": "exposed accounts" if re.search(r"million|exposed|accounts", text, re.I)
                    else block,
            "caption": text[:150],
            "labels": labels,
            "series": [
                {"label": "valid sessions", "color": "#8CCB9A", "points": base},
                {"label": "takeovers", "color": "#F0786E", "points": risky},
            ],
        }

    if tpl == "TimelineBand":
        year = re.search(r"(?:19|20)\d{2}", b.get("visual", "") + " " + block)
        month = next((e for e in ents if e.lower() in MONTHS), "")
        date = (month + " " + (year.group(0) if year else "")).strip() or date_entity(b)
        short = block.split(":")[0][:34]
        brand = next((e for e in ents if e in ("Booking", "Microsoft", "Azure",
                                               "Grammarly", "Vidio", "Bukalapak",
                                               "Descope", "Salt")), "")
        evs = [{
            "date": date,
            "label": (short + (f" · {brand}" if brand else ""))[:40],
            "sub": text[:110],
            "active": True,
        }]
        for cand in (("June", "nOAuth / Azure AD", "unverified email merge"),
                     ("October", "cross-app replay", "missing client_id check")):
            if cand[0].lower() not in date.lower():
                evs.append({"date": cand[0], "label": cand[1], "sub": cand[2], "active": False})
        return {"caption": text[:170], "events": evs[:3]}

    if tpl == "CodePanel":
        lines = []
        lines.append({"spans": [{"t": "// " + text[:96], "c": "#738078"}]})
        lines.append({"spans": [
            {"t": "const token = ", "c": "#8CCB9A"},
            {"t": "req.body.token;", "c": "#B3D8C2"},
        ]})
        if tokens:
            for tk in tokens[:3]:
                lines.append({"spans": [
                    {"t": "assert(", "c": "#8CCB9A"},
                    {"t": tk, "c": "#FFD98E"},
                    {"t": ");", "c": "#8CCB9A"},
                ]})
        else:
            lines.append({"spans": [
                {"t": "verify(idToken, jwks, { aud, iss })", "c": "#B3D8C2"},
            ]})
        lines.append({"spans": [
            {"t": "// " + block[:80], "c": "#738078"},
        ]})
        return {
            "title": block or "callback handler",
            "language": "typescript",
            "lines": lines,
            "boxed": tokens[0] if tokens else "token",
        }

    if tpl == "ChatCard":
        opts = quiz_options(b.get("visual", ""))
        name = next((e for e in ents if e[:1].isupper()), "provider")
        msgs = []
        who = "them"
        for i, s in enumerate(sents[:3]):
            msgs.append({
                "who": who,
                "name": name if who == "them" else "wiener",
                "text": s,
                "time": mmss(b["t0"] + i),
            })
            who = "me" if who == "them" else "them"
        if not msgs:
            msgs = [{"who": "them", "name": name, "text": text, "time": mmss(b["t0"])}]
        return {"app": "OAuth Connect", "channel": block or zone, "messages": msgs,
                "options": opts}

    if tpl == "MailCard":
        sender = next((e for e in ents if e[:1].isupper()), "OAuth Provider")
        addr = re.sub(r"[^a-z0-9]+", "-", sender.lower()).strip("-") or "provider"
        return {
            "from": sender,
            "fromAddr": f"no-reply@{addr}.example",
            "subject": (sents[0] if sents else block)[:74],
            "preview": sents[1:4] or [block, text],
            "date": date_entity(b),
            "badge": "UNVERIFIED" if "unverified" in text.lower() else "",
        }

    if tpl == "StatusTable":
        paths = [e for e in ents if e.startswith("/")]
        paths += [p for p in re.findall(r"/[A-Za-z0-9_.-]+", b.get("visual", ""))
                  if p not in paths]
        if not paths:
            paths = ["/auth", "/token"]
        status = "302" if re.search(r"redirect|leak|302|open redirect", text, re.I) else \
                 "401" if re.search(r"fail|missing|reject|denied", text, re.I) else "200"
        rows = []
        for i, p in enumerate(paths[:3]):
            method = "POST" if re.search(r"post|authenticate|token", text, re.I) else "GET"
            rows.append({
                "method": method,
                "path": p,
                "status": status if i == 0 else ("200" if status == "302" else status),
                "note": (sents[i] if i < len(sents) else block)[:46],
            })
        return {"caption": text[:160], "rows": rows}

    # QuoteBanner — prefer the full caption cue so the pull-quote reads whole
    quote = b.get("cue_text") or text
    if len(quote) > 260:
        quote = quote[:257].rsplit(" ", 1)[0] + "…"
    return {
        "quote": quote,
        "attribution": f"{zone} · {block}",
        "kicker": f"Part {b['part']}",
    }


# ------------------------------------------------------------------- emit

def ts(x) -> str:
    return json.dumps(x, ensure_ascii=False)


def group_scenes(beats: list[dict], target_s: float = 32.0, max_n: int = 16):
    """Split each Part into ceil(duration/target) balanced blocks (12-15 beats).

    Even splitting avoids 1-4 beat leftovers at part tails; no scene crosses a
    part boundary, and every block lands near the ~30 s target.
    """
    parts: list[list[dict]] = []
    cur: list[dict] = []
    for b in beats:
        if cur and b["part"] != cur[-1]["part"]:
            parts.append(cur)
            cur = []
        cur.append(b)
    if cur:
        parts.append(cur)

    scenes = []
    for pb in parts:
        total = sum(b["t1"] - b["t0"] for b in pb)
        n = max(1, min(round(total / target_s), max_n, len(pb)))
        # boundaries at equal duration divisions, snapped to the nearest beat
        bounds = [0]
        acc = 0.0
        k = 1
        cum = []
        for b in pb:
            acc += b["t1"] - b["t0"]
            cum.append(acc)
        for k in range(1, n):
            want = total * k / n
            idx = min(range(len(pb)), key=lambda i: abs(cum[i] - want))
            idx = max(idx, bounds[-1])
            bounds.append(idx)
        bounds.append(len(pb))
        for a, z in zip(bounds[:-1], bounds[1:]):
            if z > a:
                scenes.append(pb[a:z])

    # no block may run >34 s or carry >15 beats (viewer fatigue / shot budget)
    out = []
    queue = list(scenes)
    while queue:
        grp = queue.pop(0)
        dur = grp[-1]["t1"] - grp[0]["t0"]
        if (dur > 34.0 or len(grp) > 15) and len(grp) >= 4:
            half = 0
            acc = 0.0
            for i, b in enumerate(grp):
                acc += b["t1"] - b["t0"]
                if acc >= dur / 2:
                    half = i + 1
                    break
            half = max(2, min(len(grp) - 2, half))
            queue[:0] = [grp[:half], grp[half:]]
        else:
            out.append(grp)
    return out


def scene_header(idx: int, total: int, beats: list[dict], audio: str) -> str:
    part = beats[0]["part"]
    lines = [
        f"// GENERATED by tools/emit_scenes.py — beat block {idx + 1}/{total}, "
        f"{len(beats)} beats, Part {part}. Do not hand-edit.",
        'import { Node, makeScene2D } from "@motion-canvas/2d";',
        'import { createSignal } from "@motion-canvas/core";',
        "import {",
        "  Backdrop,",
        "  BeatRunner,",
        "  BeatStage,",
        "  CaptionRail,",
        "  type BeatCtx,",
        "  type BeatData,",
        '} from "../components";',
        "",
    ]
    return "\n".join(lines)


def emit_scene(idx: int, total: int, beats: list[dict], out: Path, audio: str) -> str:
    keys = [f"b{i:02d}" for i in range(len(beats))]
    D = {k: round(b["t1"] - b["t0"], 3) for k, b in zip(keys, beats)}
    CAPS = {k: b["text"] for k, b in zip(keys, beats)}
    payload = []
    for b in beats:
        bb = {key: b[key] for key in (
            "t0", "t1", "text", "entities", "own_entities", "strong_entities",
            "template", "highlight", "transition", "part", "part_title", "zone",
            "block", "index", "cue_text")}
        # the full VISUAL paragraph is only needed to parse quiz options
        vis = b.get("visual", "")
        bb["visual"] = vis if "options" in vis.lower() else vis[:200]
        bb["data"] = template_data(b)
        payload.append(bb)

    part = beats[0]["part"]
    name = f"{idx + 1:02d}-part{part}-{'abcdefghijklmnop'[idx % 16]}.tsx"
    body = [scene_header(idx, total, beats, audio)]
    body.append("const D: Record<string, number> = " + ts(D) + ";")
    body.append("")
    body.append("const CAPS: Record<string, string> = " + ts(CAPS) + ";")
    body.append("")
    body.append("const BEATS: BeatData[] = [")
    for bb in payload:
        body.append("  " + ts(bb) + ",")
    body.append("];")
    body.append("")
    body.append("export default makeScene2D(function* (view) {")
    body.append("  const clock = createSignal(0);")
    body.append("  const cap = new CaptionRail();")
    body.append("  const stage = new Node({});")
    body.append("  view.add(")
    body.append("    <>")
    body.append(f"      <Backdrop tag=\"Part {part}\" index=\"{idx + 1:02d} / {total:02d}\" series=\"OAUTH EXPLAINED\" />")
    body.append("      {stage}")
    body.append("      {cap}")
    body.append("    </>,")
    body.append("  );")
    body.append("  const runner = new BeatRunner(stage, cap, clock, D, CAPS);")
    body.append("  const shot = (id: string, body: (ctx: BeatCtx) => void) => runner.shot(id, body);")
    body.append("")
    body.append("});")
    shots = []
    for local_i, (k, b) in enumerate(zip(keys, beats)):
        shots.append(
            f'  yield* shot("{k}", (ctx) => {{ ctx.mount(<BeatStage beat={{BEATS[{local_i}]}} />); '
            f'ctx.transition("{b["transition"]}"); }});'
        )
    # insert shots before the closing line
    close_at = body.index("});")
    body = body[:close_at] + shots + body[close_at:]
    text = "\n".join(body) + "\n"
    (out / name).write_text(text, encoding="utf-8")
    return name


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("plan", nargs="?", default="beat-plan.json")
    ap.add_argument("--src", default="src")
    ap.add_argument("--audio", default="/narration-real.wav")
    args = ap.parse_args()

    plan = json.loads(Path(args.plan).read_text(encoding="utf-8"))
    beats = plan["beats"]
    src = Path(args.src)
    scenes_dir = src / "scenes"
    scenes_dir.mkdir(parents=True, exist_ok=True)
    for old in scenes_dir.glob("*.tsx"):
        old.unlink()

    groups = group_scenes(beats)
    names = []
    for i, grp in enumerate(groups):
        names.append(emit_scene(i, len(groups), grp, scenes_dir, args.audio))

    imports = "\n".join(
        f'import s{i + 1:02d} from "./scenes/{name[:-4]}?scene";'
        for i, name in enumerate(names)
    )
    project = (
        '// GENERATED by tools/emit_scenes.py — do not hand-edit.\n'
        'import { makeProject } from "@motion-canvas/core";\n'
        + imports + "\n\n"
        "export default makeProject({\n"
        f"  scenes: [{', '.join(f's{i + 1:02d}' for i in range(len(names)))}],\n"
        f'  audio: "{args.audio}",\n'
        "});\n"
    )
    (src / "project.ts").write_text(project, encoding="utf-8")

    total_d = sum(b["t1"] - b["t0"] for b in beats)
    durs = [g[-1]["t1"] - g[0]["t0"] for g in groups]
    print(f"scenes={len(groups)} beats={len(beats)} total={total_d:.2f}s "
          f"density={len(beats) / plan['runtime']:.3f}/s")
    print(f"scene duration min/avg/max = {min(durs):.1f}/{sum(durs)/len(durs):.1f}/{max(durs):.1f}s")
    print(f"beats/scene min/avg/max = {min(len(g) for g in groups)}/"
          f"{sum(len(g) for g in groups)/len(groups):.1f}/{max(len(g) for g in groups)}")
    print("wrote", src / "project.ts", "and", len(names), "scene files")


if __name__ == "__main__":
    main()
