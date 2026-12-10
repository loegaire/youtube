#!/usr/bin/env python3
"""Upload the CSRF master publicly: resumable videos.insert -> thumbnails.set
-> captions.insert -> videos.list verify. Prints the id.

Usage: push_csrf.py <video.mp4> <thumbnail.png> <captions.srt> <token.json>
Never prints tokens.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid
from pathlib import Path

VIDEO, THUMB, CAPS, TOKEN = sys.argv[1:5]
ROOT = Path(__file__).resolve().parent.parent

TITLE = ("CSRF Explained: One Hidden Form, One Cookie, One Account Taken Over "
         "(PortSwigger Labs)")

CHAPTER_LABELS = [
    "Cold open: changing wiener's email",
    "Real-world impact: pharming 2007, DoD 2018, CVE-2026-131914",
    "The Ambient Authority Loop and the mail clerk",
    "The three conditions, in order",
    "Same-site is not same-origin",
    "Walkthrough: CSRF vulnerability with no defenses",
    "Quiz 1: method-dependent token, Lax default",
    "Conditional validation: method and presence",
    "Unbound tokens and the csrfKey cookie",
    "Double submit proves nothing",
    "Random is not the same as bound",
    "Lax by default and the _method override",
    "Strict needs a same-site hop: gadgets, siblings, Referer",
    "Quiz 2: Strict cookie plus a double-submit token",
    "CSRF verification checklist",
    "Fixing CSRF by binding, not by hiding",
    "Recap: one loop, three failures",
]


def chapters():
    man = json.loads((ROOT / "out/beat-manifest.json").read_text())
    out = []
    for i, b in enumerate(man["blocks"]):
        t = int(round(b["beats"][0]["t0"]))
        out.append((t, CHAPTER_LABELS[i] if i < len(CHAPTER_LABELS) else b["block"]))
    return out


def stamp(sec):
    return f"{sec // 60}:{sec % 60:02d}"


DESCRIPTION = (
    "Cross-site request forgery is the bug where the browser volunteers your "
    "session cookie and the server treats a request you never agreed to as "
    "consent. This explainer builds the Ambient Authority Loop, separates "
    "same-site from same-origin, walks the token-bypass labs (method, presence, "
    "binding, csrfKey, double submit), then the SameSite and Referer bypasses, "
    "and closes on binding a token to one session.\n\n"
    "Real-world material: Symantec Security Response and Indiana University on "
    "drive-by pharming (February 15, 2007); HackerOne #410099, U.S. Department "
    "of Defense (September 15, 2018) and #1253462 TikTok; Mandiant's "
    "CVE-2026-131914 in Idunno.AntiCsrf, added to CISA's Known Exploited "
    "Vulnerabilities list (November 24, 2026).\n\n"
    "Sources: PortSwigger Web Security Academy CSRF track (labs and the "
    "SameSite bypass guide); Symantec press release 2007; HackerOne reports "
    "#410099 and #1253462; Corgea Research write-up of CVE-2026-131914; MDN "
    "Set-Cookie cookie prefixes and Sec-Fetch-Site; Django CSRF documentation.\n\n"
    "Chapters:\n"
    + "\n".join(f"{stamp(s)} {t}" for s, t in chapters())
    + "\n\n#csrf #websecurity #portswigger #bugbounty #samesite"
)


def tok():
    return json.load(open(TOKEN))["access_token"]


def api(method, url, body=None, ctype="application/json", raw=None):
    headers = {"Authorization": "Bearer " + tok()}
    data = None
    if raw is not None:
        data = raw
        headers["Content-Type"] = ctype
    elif body is not None:
        data = json.dumps(body).encode()
        headers["Content-Type"] = "application/json; charset=UTF-8"
    req = urllib.request.Request(url, data=data, headers=headers, method=method)
    try:
        with urllib.request.urlopen(req, timeout=1800) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def main():
    size = os.path.getsize(VIDEO)
    meta = {
        "snippet": {
            "title": TITLE[:100],
            "description": DESCRIPTION[:4900],
            "tags": ["csrf", "cross-site request forgery", "web security", "portswigger",
                     "burp suite", "samesite", "bug bounty", "explained"],
            "categoryId": "28",
        },
        "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False},
    }
    code, headers, body = api(
        "POST",
        "https://www.googleapis.com/upload/youtube/v3/videos"
        "?uploadType=resumable&part=snippet,status",
        body=meta,
    )
    if code != 200:
        sys.exit(f"session init failed HTTP {code}: {body[:400]!r}")
    loc = headers.get("Location") or headers.get("location")
    if not loc:
        sys.exit("no resumable Location header")
    req = urllib.request.Request(
        loc, data=open(VIDEO, "rb"),
        headers={"Content-Type": "video/mp4", "Content-Length": str(size)},
        method="PUT",
    )
    with urllib.request.urlopen(req, timeout=1800) as r:
        res = json.load(r)
    vid = res["id"]
    print(f"uploaded id={vid} status={res.get('status', {}).get('privacyStatus')}")

    tctype = "image/png" if THUMB.lower().endswith(".png") else "image/jpeg"
    code, _, body = api(
        "POST",
        f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={vid}&uploadType=media",
        raw=open(THUMB, "rb").read(),
        ctype=tctype,
    )
    print(f"thumbnail HTTP {code}" + ("" if code == 200 else f" {body[:300]!r}"))

    boundary = "----csrf" + uuid.uuid4().hex
    meta_json = json.dumps({"snippet": {"videoId": vid, "language": "en",
                                        "name": "English", "isDraft": False}})
    srt = open(CAPS, "rb").read()
    parts = (
        f"--{boundary}\r\nContent-Type: application/json; charset=UTF-8\r\n\r\n{meta_json}\r\n"
        f"--{boundary}\r\nContent-Type: application/octet-stream\r\n\r\n"
    ).encode() + srt + f"\r\n--{boundary}--\r\n".encode()
    code, _, body = api(
        "POST",
        "https://www.googleapis.com/upload/youtube/v3/captions?part=snippet&uploadType=multipart",
        raw=parts,
        ctype=f"multipart/related; boundary={boundary}",
    )
    print(f"captions HTTP {code}" + ("" if code in (200, 201) else f" {body[:300]!r}"))

    for attempt in range(6):
        code, _, body = api("GET", f"https://www.googleapis.com/youtube/v3/videos?part=status,snippet&id={vid}")
        if code == 200:
            item = json.loads(body)["items"][0]
            ps = item["status"]["privacyStatus"]
            print(f"verify: {vid} privacyStatus={ps} title={item['snippet']['title']!r}")
            if ps == "public":
                print(f"VIDEO_ID={vid}")
                return
        time.sleep(5)
    sys.exit("verify failed: not public")


if __name__ == "__main__":
    main()
