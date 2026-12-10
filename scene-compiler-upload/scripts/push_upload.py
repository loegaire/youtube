#!/usr/bin/env python3
"""Upload the FILE UPLOAD master publicly: resumable videos.insert ->
thumbnails.set -> captions.insert -> videos.list verify. Prints the id."""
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
TITLE = ("File Upload Vulnerabilities Explained: One PHP Shell, Six Checkpoints "
         "(PortSwigger Labs)")

manifest = json.loads((ROOT / "out/beat-manifest.json").read_text())
starts, acc = [], 0.0
for b in manifest["blocks"]:
    starts.append((int(round(acc)), b["block"]))
    acc += sum(x["t1"] - x["t0"] for x in b["beats"])
CHAPTERS = starts


def stamp(sec):
    return f"{sec // 60}:{sec % 60:02d}"


DESCRIPTION = (
    "A file upload endpoint is a parser, a filesystem path, and an execution "
    "decision. This explainer builds The Upload Pipeline — six checkpoints from "
    "multipart POST to stored path -> GET executes — and walks all seven "
    "PortSwigger Web Security Academy file-upload labs: web shell upload, "
    "Content-Type restriction bypass, path traversal, .htaccess extension "
    "blacklist bypass, obfuscated extensions and the null byte, polyglot "
    "PHP/JPEG uploads, and the race-condition window. Plus the real-world "
    "history: CVE-2020-25213 (WordPress File Manager), CVE-2016-3714 "
    "(ImageTragick) and CVE-2018-9206 (blueimp jQuery File Upload), detection "
    "probes, a verification checklist, and the fix.\n\n"
    "Sources: PortSwigger Web Security Academy file-upload topic and its seven "
    "labs; NVD CVE-2020-25213, CVE-2016-3714, CVE-2018-9206; Wordfence "
    "(1 September 2020); Cloudflare (9 May 2016); image tragick disclosure "
    "(3 May 2016).\n\n"
    "Chapters:\n"
    + "\n".join(f"{stamp(s)} {t}" for s, t in CHAPTERS)
    + "\n\n#websecurity #fileupload #portswigger #bugbounty #rce"
)


def tok():
    return json.load(open(TOKEN))["access_token"]


def safe_text(s: str) -> str:
    # The YouTube API rejects titles/descriptions containing '<' or '>' with
    # invalidDescription (the chapter line "stored path -> GET executes" did it).
    return s.replace("->", "→").replace("<", "‹").replace(">", "›")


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
            "title": safe_text(TITLE)[:100],
            "description": safe_text(DESCRIPTION)[:4900],
            "tags": ["file upload", "web security", "portswigger", "burp suite",
                     "webshell", "rce", "path traversal", "polyglot", "explained"],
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

    boundary = "----upload" + uuid.uuid4().hex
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

    for attempt in range(12):
        code, _, body = api("GET", f"https://www.googleapis.com/youtube/v3/videos?part=status,snippet&id={vid}")
        if code == 200:
            item = json.loads(body)["items"][0]
            ps = item["status"]["privacyStatus"]
            pr = item["status"].get("uploadStatus")
            print(f"verify: {vid} privacyStatus={ps} uploadStatus={pr} title={item['snippet']['title']!r}")
            if ps == "public" and pr == "processed":
                print(f"VIDEO_ID={vid}")
                return
        time.sleep(10)
    sys.exit("verify failed: not public/processed")


if __name__ == "__main__":
    main()
