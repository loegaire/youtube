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
from pathlib import Path

import numpy as np
from PIL import Image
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


def spoken_keys(ws: list[dict]) -> set[str]:
    return expand(set().union(*[toks(w["w"]) for w in ws]) if ws else set())


def cue_box(png: Path) -> tuple[int, int, int, int] | None:
    """Find the amber focus frame (#FFD98E family) in a full 1920x1080 frame."""
    im = np.asarray(Image.open(png).convert("RGB")).astype(np.int16)
    r, g, b = im[:, :, 0], im[:, :, 1], im[:, :, 2]
    mask = (r > 235) & (g > 190) & (g < 240) & (b > 110) & (b < 185)
    if mask.sum() < 60:
        return None
    ys, xs = np.where(mask)
    # trim outliers: take 0.5/99.5 percentiles
    x0, x1 = np.percentile(xs, 0.3), np.percentile(xs, 99.7)
    y0, y1 = np.percentile(ys, 0.3), np.percentile(ys, 99.7)
    if x1 - x0 < 40 or y1 - y0 < 20:
        return None
    return int(x0), int(y0), int(x1), int(y1)


def ocr(png: Path, box: tuple[int, int, int, int], up: int = 2) -> tuple[str, float]:
    im = Image.open(png).convert("RGB")
    x0, y0, x1, y1 = box
    pad = 4
    crop = im.crop((max(0, x0 - pad), max(0, y0 - pad),
                    min(im.width, x1 + pad), min(im.height, y1 + pad)))
    if crop.width < 30 or crop.height < 16:
        return "", 0.0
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
    ap.add_argument("--min-score", type=float, default=0.34)
    args = ap.parse_args()

    master = Path(args.master)
    man = json.loads(Path(args.manifest).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    outdir = Path(args.out) / args.tag
    outdir.mkdir(parents=True, exist_ok=True)

    beats = []
    for bi, blk in enumerate(man["blocks"], 1):
        for b in blk["beats"]:
            beats.append({"block": bi, **b})

    # per-beat fast-seek capture
    times = [round(b["t0"] + 0.58 * (b["t1"] - b["t0"]), 3) for b in beats]
    frames = outdir / "frames"
    frames.mkdir(exist_ok=True)
    for old in frames.glob("*.png"):
        old.unlink()
    got = {}
    for i, t in enumerate(times):
        png = frames / f"f_{i:06d}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-ss", f"{t:.3f}", "-i", str(master),
                        "-frames:v", "1", "-y", str(png)], check=True)
        if png.exists():
            got[i] = png

    rows = []
    for i, (b, t) in enumerate(zip(beats, times)):
        png = got.get(i)
        if png is None:
            rows.append({**{k: b[k] for k in ("id", "t0", "t1", "el", "reveal", "focus", "shot")},
                         "block": b["block"], "cap": b.get("cap", ""), "t": t,
                         "ocr": "", "conf": 0.0, "score": 0.0, "verdict": "NO-FRAME"})
            continue
        box = cue_box(png)
        ws = [w for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
        said = " ".join(w["w"] for w in ws)
        want = spoken_keys(ws)
        if box is None:
            rows.append({**{k: b[k] for k in ("id", "t0", "t1", "el", "reveal", "focus", "shot")},
                         "block": b["block"], "cap": b.get("cap", ""), "t": t, "said": said,
                         "ocr": "", "conf": 0.0, "score": 0.0, "verdict": "NO-FOCUS"})
            continue
        txt, conf = ocr(png, box)
        have = expand(toks(txt))
        hit = want & have
        # score: fraction of the distinctive spoken keys covered, capped at 4
        denom = max(1, min(len(want), 4))
        score = min(1.0, len(hit) / denom)
        if len(txt) < 6:
            verdict = "NO-FOCUS"
        elif score >= args.min_score:
            verdict = "MATCH"
        else:
            verdict = "MISMATCH"
        rows.append({**{k: b[k] for k in ("id", "t0", "t1", "el", "reveal", "focus", "shot")},
                     "block": b["block"], "cap": b.get("cap", ""), "t": t, "said": said,
                     "ocr": txt, "box": box, "conf": round(conf, 3),
                     "hits": sorted(hit), "score": round(score, 2), "verdict": verdict})

    (outdir / "audit.json").write_text(json.dumps({"master": str(master), "rows": rows}, indent=1, ensure_ascii=False))
    with (outdir / "audit.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["block", "id", "t0", "t1", "el", "reveal", "shot", "said", "ocr", "hits", "score", "verdict"])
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
