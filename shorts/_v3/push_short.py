#!/usr/bin/env python3
"""Upload one produced vertical Short (public) + thumbnail + verify.

Usage: push_short.py <short_name> "<title>" "<description>" [token.json]
Appends the record to /home/thinh/proj/youtube/shorts/upload-results-v4.json.
"""
from __future__ import annotations

import json
import os
import pathlib
import sys
import time
import urllib.error
import urllib.request

SHORTS = pathlib.Path("/home/thinh/proj/youtube/shorts")
TOKEN = "/home/thinh/.hermes/cache/scratch/yt/token.json"
RESULTS = SHORTS / "upload-results-v4.json"
TAGS = ["portswigger", "web security", "bug bounty", "cybersecurity", "explained", "shorts",
        "graphql"]


def token(path=TOKEN):
    return json.load(open(path))["access_token"]


def api(method, url, body=None, ctype="application/json", raw=None):
    headers = {"Authorization": "Bearer " + token()}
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
    name, title, desc = sys.argv[1], sys.argv[2], sys.argv[3]
    d = SHORTS / name
    mp4 = d / "output" / f"{name}.mp4"
    thumb = d / "output" / "thumb.png"
    for p in (mp4, thumb):
        if not p.exists():
            sys.exit(f"missing {p}")
    size = mp4.stat().st_size
    meta = {
        "snippet": {
            "title": title[:100],
            "description": desc[:4900],
            "tags": TAGS,
            "categoryId": "28",
        },
        "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False},
    }
    code, headers, body = api("POST", "https://www.googleapis.com/upload/youtube/v3/videos"
                              "?uploadType=resumable&part=snippet,status", body=meta)
    if code != 200:
        sys.exit(f"session init failed HTTP {code}: {body[:300]!r}")
    loc = headers.get("Location") or headers.get("location")
    if not loc:
        sys.exit("no resumable Location header")
    req = urllib.request.Request(loc, data=open(mp4, "rb"),
                                 headers={"Content-Type": "video/mp4",
                                          "Content-Length": str(size)}, method="PUT")
    with urllib.request.urlopen(req, timeout=1800) as r:
        res = json.load(r)
    vid = res["id"]
    print(f"uploaded id={vid} status={res.get('status', {}).get('privacyStatus')}")
    code, _, body = api("POST", f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set"
                                f"?videoId={vid}&uploadType=media",
                        raw=thumb.read_bytes(), ctype="image/png")
    print("thumbnail HTTP", code)
    state = ""
    for _ in range(8):
        code, _, body = api("GET", f"https://www.googleapis.com/youtube/v3/videos?part=status,snippet,contentDetails&id={vid}")
        it = json.loads(body)["items"][0]
        state = f"{it['status']['privacyStatus']} {it['status']['uploadStatus']} {it['contentDetails'].get('duration')}"
        print("verify:", state)
        if it["status"]["uploadStatus"] == "processed":
            break
        time.sleep(10)
    rec = {"name": name, "video_id": vid, "url": f"https://youtu.be/{vid}", "title": title,
           "state": state, "uploaded_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())}
    rows = json.loads(RESULTS.read_text()) if RESULTS.exists() else []
    rows = [r for r in rows if r.get("name") != name] + [rec]
    RESULTS.write_text(json.dumps(rows, indent=1))
    print(f"VIDEO_ID={vid}")


if __name__ == "__main__":
    main()
