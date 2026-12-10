#!/usr/bin/env python3
"""DELETE a video (replacing a published short). Usage: del_video.py <id> [<id>...]"""
import json, sys, urllib.request, urllib.error

TOKEN = "/home/thinh/.hermes/cache/scratch/tqt27-token.json"
t = json.load(open(TOKEN))["access_token"]
for vid in sys.argv[1:]:
    req = urllib.request.Request(
        f"https://www.googleapis.com/youtube/v3/videos?id={vid}",
        headers={"Authorization": "Bearer " + t},
        method="DELETE",
    )
    try:
        with urllib.request.urlopen(req) as r:
            print(f"{vid}: HTTP {r.status}")
    except urllib.error.HTTPError as e:
        print(f"{vid}: HTTP {e.code} {e.read()[:200]!r}")
