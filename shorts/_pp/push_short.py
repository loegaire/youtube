#!/usr/bin/env python3
"""Upload one Short publicly: resumable videos.insert + thumbnail + status verify.

Usage: push_short.py <video.mp4> "<title>" <thumb.png|jpg> [token.json]
Prints the video id and its privacyStatus. Never prints tokens.
"""
import json, os, sys, time, urllib.request, urllib.error

TOKEN = sys.argv[4] if len(sys.argv) > 4 else "/home/thinh/.hermes/cache/scratch/tqt27-token.json"


def token():
    d = json.load(open(TOKEN))
    return d["access_token"]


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
        with urllib.request.urlopen(req, timeout=600) as r:
            return r.status, dict(r.headers), r.read()
    except urllib.error.HTTPError as e:
        return e.code, dict(e.headers), e.read()


def main():
    video, title, thumb = sys.argv[1], sys.argv[2], sys.argv[3]
    size = os.path.getsize(video)
    meta = {
        "snippet": {
            "title": title[:100],
            "description": f"{title}. Full explainer: see the channel. #Shorts",
            "tags": ["security", "cybersecurity", "explained"],
            "categoryId": "28",
        },
        "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False},
    }
    # 1. resumable session
    code, headers, body = api(
        "POST",
        "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status",
        body=meta,
    )
    if code != 200:
        sys.exit(f"session init failed HTTP {code}: {body[:400]!r}")
    loc = headers.get("Location") or headers.get("location")
    if not loc:
        sys.exit("no resumable Location header")

    # 2. PUT bytes (absolute path, single shot)
    headers = {"Content-Type": "video/mp4", "Content-Length": str(size)}
    req = urllib.request.Request(loc, data=open(video, "rb"), headers=headers, method="PUT")
    try:
        with urllib.request.urlopen(req, timeout=1800) as r:
            res = json.load(r)
    except urllib.error.HTTPError as e:
        sys.exit(f"upload PUT failed HTTP {e.code}: {e.read()[:400]!r}")
    vid = res["id"]
    print(f"uploaded id={vid} status={res.get('status', {}).get('privacyStatus')}")

    # 3. thumbnail
    tctype = "image/png" if thumb.lower().endswith(".png") else "image/jpeg"
    code, _, body = api(
        "POST",
        f"https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId={vid}&uploadType=media",
        raw=open(thumb, "rb").read(),
        ctype=tctype,
    )
    print(f"thumbnail HTTP {code}" + ("" if code == 200 else f" {body[:200]!r}"))

    # 4. verify public
    for attempt in range(6):
        code, _, body = api("GET", f"https://www.googleapis.com/youtube/v3/videos?part=status,processingDetails&id={vid}")
        if code == 200:
            st = json.loads(body)["items"][0]["status"]
            print(f"status={st.get('privacyStatus')} upload={st.get('uploadStatus')} embeddable={st.get('embeddable')}")
            if st.get("privacyStatus") == "public":
                print(f"OK {vid} https://youtube.com/shorts/{vid}")
                return
        time.sleep(5)
    sys.exit(f"verification failed for {vid}")


if __name__ == "__main__":
    main()
