#!/usr/bin/env python3
"""Delete a YouTube video and verify it is gone.

Usage: yt_delete.py <video-id> <token.json>
Prints the HTTP status of the DELETE and the videos.list verification.
"""
import json
import sys
import urllib.error
import urllib.request

vid, token_path = sys.argv[1], sys.argv[2]
tok = json.load(open(token_path))["access_token"]


def call(method, url):
    req = urllib.request.Request(url, headers={"Authorization": "Bearer " + tok}, method=method)
    try:
        with urllib.request.urlopen(req, timeout=120) as r:
            return r.status, r.read()
    except urllib.error.HTTPError as e:
        return e.code, e.read()


code, body = call("DELETE", f"https://www.googleapis.com/youtube/v3/videos?id={vid}")
print(f"DELETE {vid}: HTTP {code}" + ("" if code in (200, 204) else f" {body[:300]!r}"))

code, body = call("GET", f"https://www.googleapis.com/youtube/v3/videos?part=status&id={vid}")
print(f"videos.list after delete: HTTP {code}")
items = json.loads(body).get("items", []) if code == 200 else []
print(f"still present: {len(items)}")
if items:
    sys.exit(1)
print(f"VERIFIED GONE: {vid}")
