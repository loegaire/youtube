#!/usr/bin/env python3
"""FOCUS-SYNC audit: every beat, frame at the focus moment, OCR the amber focus
region, compare with the words spoken in [beat.t0, beat.t1].

REFINED VERDICT RULE (references/scene-compiler.md, FOCUS-SYNC GATE):
  MATCH    — the spoken words ARE the words/nodes inside the focus rect.
  MISMATCH — the spoken thing IS staged on the stage but somewhere else than
             the focus rect (actionable drift: re-point the cue, or the cue is
             pointing at the wrong row/node). 0 MISMATCH is the push gate.
  NO-FOCUS — nothing spoken names staged material (abstract sentence) or the
             beat draws no cue / a visual-only region. ACCEPTABLE, but every
             case is documented per beat in nofocus.md.

Two robustness fixes over the first revision:
  * OCR runs ONCE on the whole stage frame and tokens are mapped to the focus
    rect geometrically. Cropping a 800x40 amber strip and OCR-ing it standalone
    returns nothing (the detector rejects wide flat strips) — that produced 89
    false NO-FOCUS rows on a correct render.
  * Matching is substring-aware on the ORIGINAL words ("force" matches the
    stage token "bruteforce0"); stem/synonym matching alone missed it.

Writes <out>/<tag>/audit.json + audit.csv + nofocus.md, and caches per-frame OCR
in <out>/<tag>/ocr/<i>.json so verdict logic can be re-run with --reuse.
"""
from __future__ import annotations

import argparse
import csv
import difflib
import json
import re
import subprocess
import sys
from collections import Counter
from pathlib import Path

import numpy as np
from PIL import Image
from rapidocr_onnxruntime import RapidOCR

HERE = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(HERE / "tools"))
from focus_geom import pose  # noqa: E402  (same SHOTS/clamp math as stage.tsx)
_OCR = None


def get_ocr():
    """lazy per-process RapidOCR (onnxruntime sessions do not survive fork)"""
    global _OCR
    if _OCR is None:
        _OCR = RapidOCR()
    return _OCR

STOP = set("""a an the and or but if then than that this these those of to in on at for from with by as is are was were be been being it its
you your we our they their he she his her i me my mine do does did done have has had not no so just like about into over after before when while
because what which who whom whose how why there here also very much many more most some any each every all both one two three first second
can could should would will shall may might must going get got make makes made say said says look looks now out up down off again still
then them their with without within into onto over under again further once here there when where why how all any both each few more
""".split())

SYN = {
    "login": "signin sign-in auth authorization authenticate",
    "signin": "login sign-in auth",
    "uri": "url redirect_uri callback",
    "url": "uri link address",
    "redirect": "redirect_uri callback",
    "callback": "redirect_uri redirect url",
    "token": "access_token id_token bearer",
    "code": "authorization_code",
    "auth": "oauth authorization authentication",
    "oauth": "authorization oauth2",
    "smtp": "mail smtp",
    "dns": "subdomain zone cname",
    "subdomain": "dns cname zone",
    "email": "mail address",
    "app": "application client",
    "client": "app application",
    "provider": "authorization idp provider",
    "server": "provider idp server",
    "user": "account victim user",
    "victim": "account user victim",
    "account": "profile user account",
    "scope": "scopes permission consent",
    "consent": "scope permission approve",
    "pkce": "code_verifier challenge",
    "jwt": "jws token id_token",
    "nonce": "state nonce replay",
    "state": "csrf state nonce",
    "replay": "reuse replay stolen",
    "leak": "referer leaked leak",
    "query": "graphql query mutation",
    "queries": "graphql query mutations",
    "mutation": "mutation graphql query",
    "alias": "aliases alias bruteforce",
    "aliases": "alias bruteforce batching",
    "bruteforce": "brute force bruteforce aliases",
    "brute": "bruteforce force",
    "password": "passwords login credential",
    "passwords": "password credential",
    "introspection": "schema introspection __schema",
    "schema": "introspection __schema schema",
    "rate": "429 limit throttle",
    "limit": "429 rate throttle",
    "portswigger": "portswigger web security academy lab",
    "academy": "portswigger lab academy",
    "lab": "academy portswigger lab",
    "hackerone": "hackerone hacker report",
    "hacker": "hackerone hacker",
    "report": "hackerone report disclosure",
    "disclosure": "disclosure report article",
    "article": "article headline publication",
    "november": "november nov 2017",
    "cve": "cve 2024",
    "graphql": "graphql graph ql graphqi",
    "resolver": "resolver resolvers data",
    "response": "response resp",
    "request": "request req",
    "headers": "header headers",
    "cookie": "cookie session",
    "session": "session cookie",
}

TOKEN_RE = re.compile(r"[a-z0-9][a-z0-9_.\-/]*")
WORD_RE = re.compile(r"[a-z0-9][a-z0-9_']+")


def stem(t: str) -> str:
    t = t.strip(".,;:!?()[]\"'")
    for suf in ("ing", "ed", "es", "s"):
        if len(t) > 4 and t.endswith(suf):
            return t[: -len(suf)]
    return t


def toks(s: str) -> set[str]:
    out = set()
    for m in TOKEN_RE.finditer((s or "").lower()):
        t = m.group(0).strip(".,;:!?()[]\"'")
        if len(t) >= 2 and t not in STOP:
            out.add(t)
    return out


def expand(ts: set[str]) -> set[str]:
    """token set plus stems plus synonyms (used for the legacy set-score)."""
    out = set()
    for t in ts:
        out.add(t)
        out.add(stem(t))
        if t in SYN:
            out |= toks(SYN[t])
    return out


def spoken_keys(ws: list[dict]) -> set[str]:
    return expand(set().union(*[toks(w["w"]) for w in ws]) if ws else set())


def spoken_words(ws: list[dict]) -> list[str]:
    """ordered unique content words actually spoken in the window"""
    out: list[str] = []
    for w in ws:
        for m in WORD_RE.finditer((w.get("w") or "").lower()):
            t = m.group(0).strip("'")
            t = re.sub(r"'s$", "", t)
            if len(t) >= 3 and t not in STOP and t not in out:
                out.append(t)
    return out


def found(word: str, hay: str, stems: set[str], toks_in: set[str] | None = None) -> bool:
    """does the stage text carry this spoken word?

    Four bridges, because the material is 13-17px mono type and OCR mangles it
    ('password' -> 'passwopd', 'november' -> 'novemb'):
      substring -> stem -> synonym (SYN) -> char-level fuzzy on the cue tokens.
    The fuzzy bridge is what stops a correct cue from reading as MISMATCH; it is
    tight enough (>=0.75 on tokens within 4 chars' length) not to match a
    different staged thing ('resolve' vs 'resolver' is fine, 'query' vs 'quote'
    is not)."""
    word = re.sub(r"'s$", "", word)
    if len(word) >= 3 and word in hay:
        return True
    if stem(word) in stems:
        return True
    for syn in (SYN.get(word) or "").split():
        if len(syn) >= 3 and syn in hay:
            return True
    if toks_in:
        for t in toks_in:
            if abs(len(t) - len(word)) > 4 or len(t) < 4:
                continue
            if difflib.SequenceMatcher(None, word, t).ratio() >= 0.75:
                return True
    return False


def cue_box(im: np.ndarray) -> tuple[int, int, int, int] | None:
    """Find the amber focus frame (#FFD98E family) in a full 1920x1080 frame."""
    a = im.astype(np.int16)
    r, g, b = a[:, :, 0], a[:, :, 1], a[:, :, 2]
    mask = (r > 235) & (g > 190) & (g < 240) & (b > 110) & (b < 185)
    if mask.sum() < 120:
        return None
    ys, xs = np.where(mask)
    x0, x1 = np.percentile(xs, 0.3), np.percentile(xs, 99.7)
    y0, y1 = np.percentile(ys, 0.3), np.percentile(ys, 99.7)
    if x1 - x0 < 30 or y1 - y0 < 6:
        return None
    return int(x0), int(y0), int(x1), int(y1)


def ocr_tokens(png: Path) -> list[dict]:
    """whole-FRAME OCR (1920x1080). Cropping to the stage band or to the cue
    rect starves rapidocr's detector: a wide flat strip resizes to a few pixels
    of height and yields nothing, which is what produced 89 false NO-FOCUS rows.
    Caption-band tokens are excluded later, geometrically."""
    im = Image.open(png).convert("RGB")
    tmp = png.with_suffix(".ocr.png")
    im.save(tmp)
    res, _ = get_ocr()(str(tmp))
    tmp.unlink(missing_ok=True)
    out = []
    for t in res or []:
        pts = t[0]
        xs = [float(p[0]) for p in pts]
        ys = [float(p[1]) for p in pts]
        out.append({"txt": str(t[1]), "conf": round(float(t[2]), 3),
                    "box": [min(xs), min(ys), max(xs), max(ys)]})
    return out


def in_box(tok: dict, box: tuple[int, int, int, int], pad: int = 8) -> bool:
    x0, y0, x1, y1 = box
    b = tok["box"]
    # overlap fraction of the token's area inside the padded focus rect. 0.35
    # (not 0.5): a 39px row rect straddles a 15px line of type, and a token that
    # only half-clears the border still belongs to the framed row.
    ix = max(0.0, min(b[2], x1 + pad) - max(b[0], x0 - pad))
    iy = max(0.0, min(b[3], y1 + pad) - max(b[1], y0 - pad))
    area = max(1.0, (b[2] - b[0]) * (b[3] - b[1]))
    return (ix * iy) / area >= 0.35


def owner_of(cx: float, cy: float, elements: list[dict], scale: float,
             px: float, py: float, margin: int = 50) -> str | None:
    """Which element's body owns this SCREEN pixel? Panel chrome (the strip at an
    element's top: title + status chips) is excluded by `margin`, because chrome
    is not a reveal gate — words that only appear in a panel header are not
    "staged by another gate"."""
    if not scale:
        return None
    sx = (cx - 960 - px) / scale
    sy = (cy - 540 - py) / scale
    for e in elements:
        f = e["frame"]
        if abs(sx - f["x"]) <= f["w"] / 2 and (f["y"] - f["h"] / 2 + margin) <= sy <= (f["y"] + f["h"] / 2):
            return e["id"]
    return None


def _extract_job(job) -> None:
    """module-level OCR worker (Pool cannot pickle a closure)"""
    frames, outdir, i = job
    frames, outdir = Path(frames), Path(outdir)
    png = frames / f"f_{i:06d}.png"
    cache = outdir / "ocr" / f"{i:06d}.json"
    if not png.exists():
        cache.write_text(json.dumps({"tokens": [], "box": None, "missing": True}))
        return
    im = np.asarray(Image.open(png).convert("RGB"))
    cache.write_text(json.dumps({"tokens": ocr_tokens(png), "box": cue_box(im)}))


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("master")
    ap.add_argument("--manifest", default=str(HERE / "out/beat-manifest.json"))
    ap.add_argument("--words", default=str(HERE / "out/words.json"))
    ap.add_argument("--out", default=str(HERE / "qa-focus"))
    ap.add_argument("--tag", default="cur")
    ap.add_argument("--min-score", type=float, default=0.34)
    ap.add_argument("--at", type=float, default=0.80, help="fraction of the beat window to capture")
    ap.add_argument("--reuse", action="store_true", help="reuse cached per-frame OCR")
    ap.add_argument("--workers", type=int, default=4, help="OCR worker processes")
    args = ap.parse_args()

    master = Path(args.master)
    man = json.loads(Path(args.manifest).read_text())
    words = json.loads(Path(args.words).read_text())["words"]
    outdir = Path(args.out) / args.tag
    outdir.mkdir(parents=True, exist_ok=True)
    (outdir / "ocr").mkdir(exist_ok=True)
    frames = outdir / "frames"
    frames.mkdir(exist_ok=True)

    beats = []
    for bi, blk in enumerate(man["blocks"], 1):
        elw = {e["id"]: e for e in blk["elements"]}
        for b in blk["beats"]:
            beats.append({"block": bi, "elw": elw, **b})

    times = [round(b["t0"] + args.at * (b["t1"] - b["t0"]), 3) for b in beats]
    fps_src = 30

    def cache_of(i: int) -> Path:
        return outdir / "ocr" / f"{i:06d}.json"

    todo = [i for i in range(len(beats)) if not args.reuse or not cache_of(i).exists()]
    if not args.reuse:
        for old in frames.glob("*.png"):
            old.unlink()

    # ONE decode pass for every needed frame (274 single-seek ffmpeg calls were
    # ~2 min of process spawn alone, and each one decoded from the nearest keyframe)
    need_frames = [i for i in todo if not (frames / f"f_{i:06d}.png").exists()]
    if need_frames:
        # ffmpeg's select expression parser dies on ~274 terms (Cannot allocate
        # memory), so batch the eq() list and decode the file once per batch.
        BATCH = 40
        for start in range(0, len(need_frames), BATCH):
            part = sorted(need_frames[start:start + BATCH])
            sel = "+".join(f"eq(n\\,{int(round(times[i] * fps_src))})" for i in part)
            # -fps_mode passthrough is REQUIRED: without it ffmpeg duplicates each
            # selected frame across the VFR gap to the next one, so the per-beat
            # frames become runs of identical copies (274 beats -> 7 distinct
            # frames) and the whole audit measures the wrong picture.
            subprocess.run(["ffmpeg", "-v", "error", "-i", str(master),
                            "-vf", f"select={sel}", "-fps_mode", "passthrough",
                            "-y", str(frames / "sel_%06d.png")], check=True)
            for k, i in enumerate(part, 1):
                src = frames / f"sel_{k:06d}.png"
                if src.exists():
                    src.replace(frames / f"f_{i:06d}.png")
        print(f"captured {len(need_frames)} frames")

    def extract(i: int) -> None:  # noqa: F811 (kept for the serial path)
        _extract_job((str(frames), str(outdir), i))

    if todo:
        if args.workers > 1 and len(todo) > 8:
            from multiprocessing import Pool
            with Pool(args.workers) as pool:
                pool.map(_extract_job, [(str(frames), str(outdir), i) for i in todo],
                         chunksize=4)
        else:
            for i in todo:
                extract(i)
        print(f"ocr done for {len(todo)} frames")

    rows = []
    for i, (b, t) in enumerate(zip(beats, times)):
        png = frames / f"f_{i:06d}.png"
        data = json.loads(cache_of(i).read_text())
        if png.exists():
            # cheap re-detect: cue_color geometry is re-measured every run so a
            # box-detection fix never needs the 274-frame OCR repeated
            data["box"] = cue_box(np.asarray(Image.open(png).convert("RGB")))
        rows.append({"i": i, "beat": b, "t": t, "png": png, **data})

    # ---- verdicts -----------------------------------------------------------
    out = []
    for r in rows:
        b = r["beat"]
        ws = [w for w in words if b["t0"] <= (w["start"] + w["end"]) / 2 < b["t1"]]
        said = " ".join(w["w"] for w in ws)
        spoken = spoken_words(ws)
        toks_all = [{"txt": tk["txt"], "box": tk["box"]} for tk in r["tokens"]]
        # stage = everything above the caption rail (y<880); the rail repeats the
        # spoken words by design and must not count as staged material.
        stage_tokens = [tk for tk in toks_all if tk["box"][3] < 895]
        stage_tok = set().union(*[toks(tk["txt"]) for tk in stage_tokens]) if stage_tokens else set()
        stage_stems = {stem(x) for x in stage_tok} | stage_tok
        box = r["box"]
        if box is None:
            inside_txt, inside_toks = "", []
        else:
            inb = [tk for tk in toks_all if in_box(tk, box)]
            inside_txt = re.sub(r"\s+", " ", " ".join(tk["txt"] for tk in inb)).lower()
            inside_toks = [tk["txt"] for tk in inb]
        # "another GATE stages it better": tokens that live in a DIFFERENT
        # element's body (panel chrome excluded). Chrome-only occurrences
        # (a header that says "1 request", the backdrop context line) do not
        # make the cue wrong — they make the sentence visually abstract.
        elements = list(b["elw"].values())
        scale, px, py = pose(b, elements)
        focus_id = b.get("focusEl") or b.get("el")
        other = [tk for tk in stage_tokens if box is None or not in_box(tk, box)]
        other = [tk for tk in other
                 if (o := owner_of((tk["box"][0] + tk["box"][2]) / 2,
                                   (tk["box"][1] + tk["box"][3]) / 2,
                                   elements, scale, px, py)) is not None and o != focus_id]
        other_txt = re.sub(r"\s+", " ", " ".join(tk["txt"] for tk in other)).lower()
        other_tok = set().union(*[toks(tk["txt"]) for tk in other]) if other else set()
        other_stems = {stem(x) for x in other_tok} | other_tok
        inside_tok = toks(inside_txt)
        i_stems = {stem(x) for x in inside_tok} | inside_tok
        hit_in = [w for w in spoken if found(w, inside_txt, i_stems, inside_tok)]
        hit_out = [w for w in spoken if w not in hit_in
                   and found(w, other_txt, other_stems, other_tok)]
        denom = max(1, min(len(spoken), 4))
        score = min(1.0, len(hit_in) / denom)
        # "materially better" = the outside target explains MORE of the sentence
        # than the cue does. A stray word staged elsewhere (a panel title that
        # repeats "100") must not demote a cue that already frames the noun.
        better_outside = len(hit_out) > len(hit_in)

        if not spoken:
            verdict = "NO-FOCUS"
            reason = "abstract: no content word spoken"
        elif box is None:
            verdict = "MISMATCH" if better_outside else "NO-FOCUS"
            reason = ("cue absent while %r is staged" % hit_out[:3]) if better_outside else "no cue drawn (visual-only beat)"
        elif score >= args.min_score or (hit_in and not better_outside):
            verdict = "MATCH"
            reason = ""
        elif better_outside:
            verdict = "MISMATCH"
            reason = "spoken %r staged OUTSIDE the cue" % hit_out[:4]
        else:
            verdict = "NO-FOCUS"
            reason = "spoken words not staged (abstract sentence)"

        # fallback suspicion: cue as large as the element frame (missing region)
        spec = b["elw"].get(b.get("focusEl") or b.get("el"))
        fb = False
        if box and spec:
            fw, fh = spec["frame"]["w"], spec["frame"]["h"]
            fb = abs((box[2] - box[0]) - (fw - 20)) < 45 and abs((box[3] - box[1]) - (fh - 20)) < 45
        out.append({"block": b["block"], "id": b["id"], "t0": b["t0"], "t1": b["t1"],
                    "el": b["el"], "focusEl": b.get("focusEl"), "focus": b["focus"],
                    "reveal": b["reveal"], "shot": b["shot"], "t": r["t"], "said": said,
                    "spoken": spoken, "box": box, "box_ocr": inside_txt[:400],
                    "hits_in": hit_in, "hits_out": hit_out, "score": round(score, 2),
                    "fallback_suspect": fb, "verdict": verdict, "reason": reason})

    (outdir / "audit.json").write_text(json.dumps({"master": str(master), "rows": out},
                                                  indent=1, ensure_ascii=False))
    with (outdir / "audit.csv").open("w", newline="") as f:
        w = csv.DictWriter(f, fieldnames=["block", "id", "t0", "t1", "el", "focusEl", "focus",
                                          "reveal", "shot", "said", "box_ocr", "hits_in",
                                          "hits_out", "score", "fallback_suspect", "verdict", "reason"])
        w.writeheader()
        for r in out:
            w.writerow({**{k: r.get(k) for k in w.fieldnames}})

    c = Counter(r["verdict"] for r in out)
    print(f"BEATS {len(out)}  " + "  ".join(f"{k}={c[k]}" for k in
          ("MATCH", "MISMATCH", "NO-FOCUS")))
    fb = [r for r in out if r["fallback_suspect"]]
    print(f"FALLBACK-SUSPECT (cue == whole element): {len(fb)}")
    per = {}
    for r in out:
        if r["verdict"] == "MISMATCH":
            per.setdefault(r["block"], []).append(r["id"])
    for bi in sorted(per):
        print(f"  B{bi:02d}: {len(per[bi])} mismatch: {','.join(per[bi])}")
    for r in out:
        if r["verdict"] == "MISMATCH":
            print(f"    {r['id']} t={r['t']:.2f} el={r['focusEl'] or r['el']}/{r['focus']}"
                  f" said={r['said'][:70]!r} in={r['box_ocr'][:60]!r} out={r['hits_out'][:3]}")

    # ---- documentation: NO-FOCUS per beat --------------------------------
    nf = [r for r in out if r["verdict"] == "NO-FOCUS"]
    lines = ["# NO-FOCUS beats (documented, acceptable)", "",
             f"master: `{master}`  beats: {len(out)}  NO-FOCUS: {len(nf)}", "",
             "| beat | block | t | spoken words | reason | cue |",
             "|---|---|---|---|---|---|"]
    for r in nf:
        lines.append(f"| {r['id']} | {r['block']:02d} | {r['t']:.2f} | "
                     f"{' '.join(r['spoken'][:8]) or '—'} | {r['reason']} | "
                     f"{'yes' if r['box'] else 'no'} |")
    (outdir / "nofocus.md").write_text("\n".join(lines) + "\n")
    print(f"NO-FOCUS documented -> {outdir / 'nofocus.md'}")


if __name__ == "__main__":
    main()
