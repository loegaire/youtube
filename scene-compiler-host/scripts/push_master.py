#!/usr/bin/env python3
"""Upload the Race Conditions master publicly: resumable videos.insert ->
thumbnails.set -> captions.insert -> videos.list verify. Prints the id.

Usage: push_master.py <video.mp4> <thumbnail.png> <captions.srt> <token.json>
Never prints tokens.
"""
import json
import os
import sys
import time
import urllib.error
import urllib.request
import uuid

VIDEO, THUMB, CAPS, TOKEN = sys.argv[1:5]
TITLE = ("Race Conditions Explained: One Coupon, Twenty Requests, One Cart Row "
         "(PortSwigger Labs)")

CHAPTERS = [
    (0, "Cold open — the $1,337 jacket"),
    (27, "Real-world impact: Poloniex, Starbucks, GitLab"),
    (69, "The Dual-Lane State Box and TOCTOU"),
    (97, "Why sequential scanners miss it"),
    (115, "Limit overruns: coupons, votes, gift cards, rate limits"),
    (147, "Beating network jitter: single-packet attack"),
    (194, "Walkthrough: Limit overrun race conditions lab"),
    (229, "Quiz 1: single-packet delivery"),
    (258, "Substates and single-endpoint races"),
    (299, "Multi-endpoint races and connection warming"),
    (341, "Partial construction and timestamp tokens"),
    (375, "Detection: Predict, Probe, Prove"),
    (413, "Verification checklist"),
    (444, "Fixing the root cause"),
    (492, "Quiz 2: auditing the transaction"),
    (524, "Recap"),
]


def stamp(sec):
    return f"{sec // 60}:{sec % 60:02d}"


DESCRIPTION = (
    "A race condition happens when concurrent requests interleave across shared "
    "data where the application assumed one request would finish before the next "
    "began. This explainer builds the Dual-Lane State Box, walks the six "
    "PortSwigger Web Security Academy race-condition labs, and closes the "
    "check-to-write gap with atomic SQL, row locks, unique constraints and "
    "idempotency keys.\n\n"
    "Sources: James Kettle, \u201cSmashing the state machine: the true potential of "
    "web race conditions\u201d (PortSwigger Research, 9 August 2023); PortSwigger "
    "Web Security Academy race-condition labs; Poloniex withdrawal incident "
    "post (bitcointalk.org, 4 March 2014); Egor Homakov, \u201cHacking Starbucks "
    "for unlimited coffee\u201d (Sakurity, 21 May 2015); NVD CVE-2022-4037.\n\n"
    "Chapters:\n"
    + "\n".join(f"{stamp(s)} {t}" for s, t in CHAPTERS)
    + "\n\n#websecurity #raceconditions #portswigger"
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
            "tags": ["race condition", "web security", "portswigger", "burp suite",
                     "single-packet attack", "toctou", "bug bounty", "explained"],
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

    # captions.insert (multipart/related; simple upload for a small SRT)
    boundary = "----race" + uuid.uuid4().hex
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
