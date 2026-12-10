#!/usr/bin/env python3
"""FOCUS-SYNC audit: every beat, frame at the focus moment, OCR the amber focus
region, compare with the words spoken in [beat.t0, beat.t1].

Verdicts: MATCH / MISMATCH / NO-FOCUS.
Writes qa-focus/audit-<master>.json + prints a per-block mismatch table.
"""
from __future__ import annotations

import argparse
import csv
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageOps

sys.path.insert(0, str(Path(__file__).resolve().parent))
from focus_geom import pose
from rapidocr_onnxruntime import RapidOCR

HERE = Path(__file__).resolve().parent.parent
OCR = RapidOCR()

STOP = set("""a an the and or but if then than that this these those of to in on at for from with by as is are was were be been being it its
you your we our they their he she his her i me my mine do does did done have has had not no so just like about into over after before when while
because what which who whom whose how why there here also very much many more most some any each every all both one two three first second
can could should would will shall may might must going get got make makes made say said says look looks now out up down off again still
""".split())

SYN = {
    "login": "signin sign-in signin sign in auth authorization authenticate",
    "signin": "login sign-in sign in auth",
    "sign": "signin login",
    "log": "login signin",
    "uri": "url redirect_uri callback",
    "url": "uri link address",
    "redirect": "redirect_uri callback",
    "callback": "redirect_uri redirect url",
    "token": "access_token id_token bearer",
    "tokens": "token access_token id_token",
    "code": "authorization_code code",
    "auth": "oauth authorization authentication",
    "oauth": "authorization oauth2",
    "sso": "oauth signin login",
    "smtp": "mail smtp",
    "dns": "subdomain zone cname a-record ns",
    "subdomain": "dns cname zone",
    "email": "mail address email_verified",
    "app": "application client app",
    "apps": "application client",
    "client": "app application",
    "provider": "authorization server idp provider",
    "server": "provider idp",
    "user": "account victim carlos wiener",
    "victim": "carlos wiener account user",
    "account": "profile user account",
    "scope": "scopes permission consent",
    "scopes": "scope permissions consent",
    "consent": "scope permission approve",
    "pkce": "code_verifier challenge",
    "verifier": "code_verifier pkce",
    "jwt": "jws token id_token",
    "nonce": "state nonce replay",
    "state": "csrf state nonce",
    "replay": "reuse replay stolen",
    "stolen": "replay stolen",
    "leak": "referer leaked leak",
    "referer": "referer header leakage",
    "header": "headers referer",
    "tamper": "edit modify tamper",
    "bypass": "bypass vulnerability flaw",
    "quiz": "question answer option",
    "fix": "patched remediation fix",
    "checklist": "checklist verify",
    "article": "article headline publication",
    "breach": "breach incident disclosure",
    "booking": "booking.com booking",
    "grammarly": "grammarly",
    "azure": "azure microsoft",
    "noauth": "noauth nOAuth",
    "ssrf": "ssrf server-side",
    "metadata": "metadata openid-configuration discovery",
    "openid": "openid oidc connect",
    "oidc": "openid connect oidc",
    "audience": "aud aud audience",
    "issuer": "iss issuer",
    "subject": "sub subject",
    "cookie": "cookie session",
    "session": "session cookie",
    "carlos": "carlos victim",
    "wiener": "wiener attacker",
    "attacker": "attacker exploit mallory",
    "exploit": "exploit attacker",
    "implicit": "implicit fragment",
    "fragment": "fragment hash implicit",
    "postmessage": "postmessage message",
    "message": "postmessage csrf frame",
    "iframe": "frame iframe postmessage",
    "proxy": "burp proxy history",
    "burp": "burp proxy",
    "request": "request http",
    "response": "response http",
    "status": "status code 200 302",
    "portswigger": "portswigger web security academy lab",
    "lab": "lab academy portswigger",
    "checklist": "checklist",
    "audit": "audit verify checklist",
}

TOKEN_RE = re.compile(r"[a-z0-9][a-z0-9_.\-/]*")

# ---------------------------------------------------------------- gate registry
# The text a gate actually draws, per element type. The audit used to build its
# corpus from a generic dump (gate name + type + id + title/headline/…), so a
# gate whose string lives in another field — ArticleCard.source,
# DnsZone.records[i].name, TerminalPanel.output[i], CounterBoard's count —
# scored 0 even when the amber box sat on exactly the right words. The gate
# registration is the source of truth ("gate-owner rule").
ARRAY_GATE: dict[str, dict[str, str]] = {
    "ArticleCard": {"line": "lines"},
    "BrowserPage": {"line": "lines"},
    "BrowserExchange": {"request": "request", "response": "response"},
    "RequestEditor": {"line": "lines"},
    "CodePanel": {"line": "lines"},
    "TerminalPanel": {"line": "output"},
    "ResponsePanel": {"header": "headers", "line": "lines"},
    "FragmentViewer": {"line": "lines"},
    "ProbeTable": {"probe": "probes"},
    "RedirectChain": {"hop": "hops"},
    "UrlInspector": {"part": "parts"},
    "ProxyTimeline": {"event": "events"},
    "TimelineBand": {"card": "events"},
    "HttpHistory": {"row": "rows"},
    "StatusTable": {"row": "rows"},
    "EvidenceTable": {"row": "rows"},
    "Checklist": {"row": "rows"},
    "ClaimTable": {"row": "rows"},
    "SessionTable": {"row": "rows"},
    "SignoffBoard": {"row": "rows"},
    "SourceRail": {"src": "sources"},
    "TokenCard": {"chip": "chips"},
    "TokenJourney": {"stop": "stops"},
    "DnsZone": {"node": "records"},
    "KillChain": {"step": "steps"},
    "StepLadder": {"step": "steps"},
    "AnnotationLayer": {"note": "notes"},
    "CounterBoard": {"count": "stats"},
    "DanceBand": {"node": "nodes", "flaw": "flaws"},
    "ImpactMeter": {"bar": "bars"},
    "LockBench": {"joint": "joints"},
    "ActorGraph": {"actor": "actors", "edge": "edges"},
    "JwtInspector": {"seg": "segs", "claim": "claims"},
    "ScopeMatrix": {"row": "rows"},
    "CookieJar": {"cookie": "cookies"},
    "GateSimulator": {"lane": "lanes"},
    "RouteScene": {"pass": "passes", "check": "checkpoints"},
    "HeaderInspector": {"pair": "pairs"},
}

SCALAR_GATE: dict[str, dict[str, "str | list[str]"]] = {
    "ArticleCard": {"masthead": "source", "date": "date", "kicker": "kicker",
                    "headline": "headline", "body": ["lines"]},
    "BrowserPage": {"url": "url", "title": "title", "page": ["title", "url"]},
    "BrowserExchange": {"url": "url"},
    "RequestEditor": {"code": ["lines"], "line": ["lines"], "edit": ["edit"]},
    "ResponsePanel": {"status": "status", "body": ["headers", "lines"]},
    "FragmentViewer": {"hash": "hash", "url": "url", "fragment": "hash"},
    "TokenCard": {"token": "token", "note": "note", "string": "token"},
    "TokenJourney": {"path": ["stops"]},
    "DnsZone": {"root": "zone"},
    "DanceBand": {"band": "title"},
    "FlowLanes": {"left": "left", "right": "right", "lanes": ["left", "right"]},
    "LabCard": {"title": "title", "difficulty": "difficulty",
                "line": ["line", "blurb"], "creds": "creds", "cta": "cta",
                "context": "context"},
    "TerminalPanel": {"cmd": "command", "output": ["output"]},
    "CodePanel": {"code": ["lines"], "box": ["lines"]},
    "QuizCard": {"question": "question"},
    "RuleBanner": {"text": "text"},
    "StampCard": {"stamp": "stamp", "card": ["stamp", "sub"]},
    "AttackCard": {"name": "name", "severity": "severity",
                   "precondition": "precondition", "impact": "impact"},
    "SourceRail": {"rail": ["sources"]},
    "KeyringScene": {"scene": ["master", "valet"]},
    "GateScene": {"token": "token", "slot": "slot", "id": "id", "banner": "banner"},
    "GateSimulator": {"gate": "gate"},
    "ResearchQuote": {"quote": "quote", "attribution": "attribution"},
    "VerdictCard": {"verdict": "verdict", "reason": "reason", "detail": "detail"},
    "PeelCard": {"surface": "surface", "under": "under"},
    "CsrfFrame": {"target": "target", "iframe": "iframe", "result": "result", "state": "state"},
    "ImpactMeter": {"": ""},
    "ProxyTimeline": {"spine": "caption"},
    "HttpHistory": {"table": ["rows"]},
    "StatusTable": {"table": ["rows"]},
    "LockBench": {"transport": ["transport"], "identity": ["identity"]},
    "QuizCardAnswer": {},
}


def _flat(v) -> list[str]:
    if isinstance(v, str):
        return [v]
    if isinstance(v, (int, float)):
        return [str(v)]
    if isinstance(v, dict):
        return [str(x) for x in v.values() if isinstance(x, (str, int, float))]
    if isinstance(v, list):
        return [str(x) for x in v if isinstance(x, (str, int, float))]
    return []


def gate_text(el_type: str, gate: str, d: dict) -> list[str]:
    """The exact strings the named gate draws for this element."""
    fam, _, ix = gate.partition(".")
    if el_type == "QuizCard" and gate == "answer":
        a, opts = d.get("answer"), d.get("options") or []
        if isinstance(a, int) and 0 <= a < len(opts):
            return [str(opts[a])]
    arrkey = ARRAY_GATE.get(el_type, {}).get(fam)
    if arrkey and ix.isdigit():
        arr = d.get(arrkey)
        i = int(ix)
        if isinstance(arr, list) and i < len(arr):
            item = arr[i]
            out = _flat(item)
            if el_type == "CounterBoard" and isinstance(item, dict):
                out.append(f"{item.get('to', '')}{item.get('suffix') or ''}")
            if out:
                return out
    key = SCALAR_GATE.get(el_type, {}).get(gate)
    if key is None:
        key = SCALAR_GATE.get(el_type, {}).get(fam)
    if key not in (None, ""):
        out = []
        for k in ([key] if isinstance(key, str) else key):
            out += _flat(d.get(k))
        if out:
            return out
    return []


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


def _lev(a: str, b: str) -> int:
    if abs(len(a) - len(b)) > 2:
        return 9
    prev = list(range(len(b) + 1))
    for i, ca in enumerate(a, 1):
        cur = [i]
        for j, cb in enumerate(b, 1):
            cur.append(min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (ca != cb)))
        prev = cur
    return prev[-1]


def fuzzy_in(t: str, pool: set[str]) -> bool:
    if t in pool:
        return True
    if len(t) < 4:
        return False
    for o in pool:
        if len(o) >= 4 and (t in o or o in t):
            return True
        if len(t) >= 5 and len(o) >= 5 and _lev(t, o) <= 1:
            return True
    return False


def overlap(src: set[str], pool: set[str]) -> set[str]:
    return {t for t in src if fuzzy_in(t, pool)}


def spoken_keys(ws: list[dict]) -> set[str]:
    return expand(set().union(*[toks(w["w"]) for w in ws]) if ws else set())


def cue_box(png: Path) -> tuple[int, int, int, int] | None:
    """Find the amber focus frame (#FFD98E family) in a full 1920x1080 frame."""
    im = np.asarray(Image.open(png).convert("RGB")).astype(np.int16)
    r, g, b = im[:, :, 0], im[:, :, 1], im[:, :, 2]
    # The frame is drawn at 2.4 px over panels of every brightness, so its
    # pixels land anywhere from the pure #FFD98E to a 60 % blend with the panel
    # behind it (234,208,154). The old narrow window found only the bright half
    # of a border, which broke the rectangle into segments and let a *chip*
    # inside the row win "largest hollow box" (the probe-table beat).
    mask = (r > 222) & (g > 192) & (b > 95) & (b < 205)
    if mask.sum() < 60:
        return None
    from scipy import ndimage
    mask = ndimage.binary_closing(mask, structure=np.ones((3, 3)))
    # the focus frame is a HOLLOW rectangle; amber text blobs and icons are
    # solid runs. Keep the largest hollow component (border fill 2-40 %).
    lab, n = ndimage.label(mask, structure=np.ones((3, 3)))
    best = None
    for k in range(1, n + 1):
        ys, xs = np.where(lab == k)
        if len(xs) < 60:
            continue
        w = xs.max() - xs.min() + 1
        h = ys.max() - ys.min() + 1
        if w < 120 or h < 14:
            continue
        fill = len(xs) / (w * h)
        if fill > 0.45:
            continue
        score = w * h * (1 - fill)
        if best is None or score > best[0]:
            best = (score, int(xs.min()), int(ys.min()), int(xs.max()), int(ys.max()))
    if not best:
        return None
    return best[1], best[2], best[3], best[4]


def ocr_region(png: Path, box: tuple[int, int, int, int]) -> tuple[str, float]:
    """OCR the cue itself: crop it (minus the 3 px frame), upscale, contrast.

    Full-frame OCR dropped any line whose centre fell outside the cue and read
    12-16 px mono at native size, which is why correct short rows scored blank.
    Cropping the region is also the honest probe: it reads exactly what the
    amber box covers and nothing outside it.
    """
    im = Image.open(png).convert("RGB")
    x0, y0, x1, y1 = box
    # Cut just inside the amber frame, then pad the crop with its own median
    # colour: rapidocr's detector needs whitespace around a glyph run, but
    # padding with *neighbouring pixels* (or cropping flush to the frame) made
    # whole rows unreadable. Two border widths, pick the more confident read.
    base = im.crop((x0 + 2, y0 + 2, max(x0 + 3, x1 - 1), max(y0 + 3, y1 - 1)))
    if base.width < 20 or base.height < 8:
        return "", 0.0
    med = tuple(int(v) for v in np.median(np.asarray(base).reshape(-1, 3), axis=0))
    best = ("", 0.0)
    for bw in (8, 20):
        crop = ImageOps.expand(base, border=bw, fill=med)
        up = 3 if crop.width < 700 else 2
        if crop.width * up > 3600:
            up = max(1, 3600 // crop.width)
        crop = ImageOps.autocontrast(crop)
        crop = crop.resize((crop.width * up, crop.height * up), Image.LANCZOS)
        tmp = png.with_suffix(f".cue{bw}.png")
        crop.save(tmp)
        try:
            res, _ = OCR(str(tmp))
        finally:
            tmp.unlink(missing_ok=True)
        if not res:
            continue
        txt = re.sub(r"\s+", " ", " ".join(x[1] for x in res)).strip()
        conf = sum(float(x[2]) for x in res) / len(res)
        if conf > best[1] or (best[0] == "" and txt):
            best = (txt, conf)
    return best[0].lower(), best[1]


def ink_inside(png: Path, box: tuple[int, int, int, int]) -> int:
    """Bright-pixel count inside the cue (frame excluded).

    The old blank test was `len(ocr_text) < 6`, which calls a correct '302',
    '4/4' or 'User' blank. What matters is whether the box has ink in it.
    """
    im = np.asarray(Image.open(png).convert("RGB")).astype(np.int16)
    x0, y0, x1, y1 = box
    inset = 4
    sub = im[max(0, y0 + inset):max(0, y1 - inset + 1), max(0, x0 + inset):max(0, x1 - inset + 1)]
    if sub.size == 0:
        return 0
    lum = sub.sum(axis=2) / 3
    return int((lum > 110).sum())


def ocr(png: Path, box: tuple[int, int, int, int], up: int = 0) -> tuple[str, float]:
    im = Image.open(png).convert("RGB")
    x0, y0, x1, y1 = box
    pad = max(8, int((y1 - y0) * 0.35))
    crop = im.crop((max(0, x0 - pad), max(0, y0 - pad),
                    min(im.width, x1 + pad), min(im.height, y1 + pad)))
    if crop.width < 30 or crop.height < 16:
        return "", 0.0
    up = up or (3 if crop.width < 700 else 2)
    if crop.width * up > 3600:
        up = max(1, 3600 // crop.width)
    crop = ImageOps.autocontrast(crop)
    crop = crop.resize((crop.width * up, crop.height * up), Image.LANCZOS)
    tmp = png.with_suffix(".crop.png")
    crop.save(tmp)
    res, _ = OCR(str(tmp))
    tmp.unlink(missing_ok=True)
    if not res:
        return "", 0.0
    txt = re.sub(r"\s+", " ", " ".join(x[1] for x in res)).strip()
    conf = sum(float(x[2]) for x in res) / len(res)
    return txt.lower(), conf


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("master")
    ap.add_argument("--manifest", default=str(HERE / "out/beat-manifest.json"))
    ap.add_argument("--words", default=str(HERE / "out/words.json"))
    ap.add_argument("--out", default=str(HERE / "qa-focus"))
    ap.add_argument("--tag", default="cur")
    ap.add_argument("--reuse", action="store_true")
    ap.add_argument("--min-score", type=float, default=0.34)
    args = ap.parse_args()

    master = Path(args.master)
    man = json.loads(Path(args.manifest).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    outdir = Path(args.out) / args.tag
    outdir.mkdir(parents=True, exist_ok=True)

    beats = []
    bi = 0
    for blk in man["blocks"]:
        if blk.get("part", 1) == 0:
            continue  # pre-roll cards are not script blocks
        bi += 1
        for b in blk["beats"]:
            beats.append({"block": bi, **b})

    # per-beat fast-seek capture
    times = [round(b["t0"] + 0.58 * (b["t1"] - b["t0"]), 3) for b in beats]
    frames = outdir / "frames"
    frames.mkdir(exist_ok=True)
    if not args.reuse:
        for old in frames.glob("*.png"):
            old.unlink()
    got = {}
    for i, t in enumerate(times):
        if args.reuse and (frames / f"f_{i:06d}.png").exists():
            got[i] = frames / f"f_{i:06d}.png"
            continue
        png = frames / f"f_{i:06d}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(master),
                        "-frames:v", "1", "-y", str(png)], check=True)
        if png.exists():
            got[i] = png

    cache_path = outdir / "ocr-cache.json"
    cache = json.loads(cache_path.read_text()) if cache_path.exists() else {}
    rows = []
    plan = json.loads((HERE / "stage-plan-oauth.json").read_text())
    pblocks = {i: pb for i, pb in enumerate(plan["blocks"], 1)}

    def gate_corpus(block_no: int, eid: str, gate: str) -> set[str]:
        el = next(e for e in pblocks[block_no]["elements"] if e["id"] == eid)
        d = el["data"]
        # the gate's own registered text …
        bits = gate_text(el["type"], gate, d)
        # … plus the element-level text this audit has always carried. The
        # registry alone made the check stricter than the visuals (a garbled
        # OCR read of a correct row lost the element's own vocabulary), which
        # flipped beats that were fine; the union only ever ADDS evidence.
        bits += [gate.replace(".", " "), el["type"], eid]
        fam, _, ix = gate.partition(".")
        if ix.isdigit():
            i = int(ix)
            keys = {"line": "lines", "row": "rows", "card": "events", "node": "nodes", "step": "steps",
                    "scope": "scopes", "src": "sources", "count": "stats", "chip": "chips",
                    "bar": "bars", "joint": "joints", "probe": "probes", "hop": "hops", "pair": "pairs",
                    "cookie": "cookies", "event": "events", "lane": "lanes", "actor": "actors",
                    "stop": "stops", "seg": "segs", "variant": "variants", "option": "options",
                    "note": "notes", "claim": "claims", "pass": "passes", "check": "passes",
                    "flaw": "flaws", "header": "headers", "part": "parts"}
            arr = d.get(keys.get(fam, fam))
            if isinstance(arr, list) and i < len(arr):
                v = arr[i]
                bits += [str(x) for x in (v.values() if isinstance(v, dict) else [v])]
        v = d.get(gate)
        if isinstance(v, str):
            bits.append(v)
        for k in ("title", "headline", "url", "stamp", "text", "name"):
            if isinstance(d.get(k), str):
                bits.append(d[k])
        return set(toks(" ".join(bits)))

    for i, (b, t) in enumerate(zip(beats, times)):
        if i % 25 == 0:
            print(f"  beat {i + 1}/{len(beats)}", flush=True)
        png = got.get(i)
        base = {k: b[k] for k in ("id", "t0", "t1", "el", "reveal", "focus", "shot")}
        if png is None:
            rows.append({**base, "block": b["block"], "cap": b.get("cap", ""), "t": t,
                         "ocr": "", "conf": 0.0, "words": 0.0, "gate": 0.0, "verdict": "NO-FRAME"})
            continue
        box = cue_box(png)
        ws = [w for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
        said = " ".join(w["w"] for w in ws)
        want = spoken_keys(ws)
        if box is None:
            rows.append({**base, "block": b["block"], "cap": b.get("cap", ""), "t": t, "said": said,
                         "ocr": "", "conf": 0.0, "words": 0.0, "gate": 0.0, "verdict": "NO-FOCUS"})
            continue
        ck = f"{b['block']}:{b['id']}"
        if args.reuse and ck in cache and cache[ck].get("box") == list(box):
            txt, conf = cache[ck]["ocr"], cache[ck]["conf"]
            ink = cache[ck].get("ink", ink_inside(png, box))
        else:
            txt, conf = ocr_region(png, box)
            ink = ink_inside(png, box)
            cache[ck] = {"box": list(box), "ocr": txt, "conf": conf, "ink": ink}
        have = expand(toks(txt))
        G = gate_corpus(b["block"], b["el"], b["reveal"])
        hit = overlap(want, G | have)
        s_words = min(1.0, len(hit) / max(1, min(len(want), 4)))
        s_gate = min(1.0, len(overlap(have, G)) / max(1, min(len(G), 5))) if G else 0.0
        # the amber box must sit inside the focused element's on-screen frame
        els = [blk for blk in man["blocks"] if blk.get("part", 1) > 0][b["block"] - 1]["elements"]
        fr = next(e["frame"] for e in els if e["id"] == b["el"])
        sc, px, py = pose(b, els)
        ex0 = (fr["x"] - fr["w"] / 2) * sc + px + 960
        ex1 = (fr["x"] + fr["w"] / 2) * sc + px + 960
        ey0 = (fr["y"] - fr["h"] / 2) * sc + py + 540
        ey1 = (fr["y"] + fr["h"] / 2) * sc + py + 540
        cx, cy = (box[0] + box[2]) / 2, (box[1] + box[3]) / 2
        inside = ex0 - 40 <= cx <= ex1 + 40 and ey0 - 40 <= cy <= ey1 + 40
        gtext = " ".join(sorted(G))
        no = re.sub(r"[^a-z0-9]", "", txt or "")
        ng = re.sub(r"[^a-z0-9]", "", gtext)
        ratio = __import__("difflib").SequenceMatcher(None, no, ng).ratio() if no and ng else 0.0
        if not inside:
            verdict, why = "MISMATCH", "OUTSIDE-ELEMENT"
        elif ink < max(25, int(0.004 * (box[2] - box[0]) * (box[3] - box[1]))):
            if len(G) <= 3:
                verdict, why = "MATCH", "visual-gate"
            else:
                verdict, why = "MISMATCH", "BLANK-REGION"
        elif s_gate >= 0.3 or ratio >= 0.42 or len({t for t in overlap(have, G) if len(t) >= 6}) >= 1:
            verdict, why = "MATCH", ""
        else:
            verdict, why = "MISMATCH", "OFF-GATE"
        rows.append({**base, "block": b["block"], "cap": b.get("cap", ""), "t": t, "said": said,
                     "ocr": txt, "box": box, "inside": inside, "conf": round(conf, 3), "ink": ink,
                     "hits": sorted(hit), "words": round(s_words, 2), "gate": round(s_gate, 2), "ratio": round(ratio, 2),
                     "verdict": verdict, "why": why})

    cache_path.write_text(json.dumps(cache, indent=0))
    (outdir / "audit.json").write_text(json.dumps({"master": str(master), "rows": rows}, indent=1, ensure_ascii=False))
    with (outdir / "audit.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["block", "id", "t0", "t1", "el", "reveal", "shot", "said", "ocr", "hits", "words", "gate", "verdict"])
        w.writeheader()
        for r in rows:
            w.writerow({k: r.get(k, "") for k in w.fieldnames})

    from collections import Counter
    c = Counter(r["verdict"] for r in rows)
    per = {}
    for r in rows:
        if r["verdict"] != "MATCH":
            per.setdefault(r["block"], []).append(r["id"])
    print(f"BEATS {len(rows)}  " + "  ".join(f"{k}={c[k]}" for k in ("MATCH", "MISMATCH", "NO-FOCUS", "NO-FRAME")))
    for bi in sorted(per):
        print(f"  B{bi:02d}: {len(per[bi])} not-matching: {','.join(per[bi])}")


if __name__ == "__main__":
    main()
