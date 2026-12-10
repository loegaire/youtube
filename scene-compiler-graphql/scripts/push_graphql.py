#!/usr/bin/env python3
"""Push the GraphQL master to YouTube (resumable videos.insert + thumbnails.set)
and verify with videos.list. Absolute paths only (curl @~/ fails).

Usage: python3 scripts/push_graphql.py
"""
import json
import os
import sys
import urllib.error
import urllib.request

TOKEN = "/home/thinh/.hermes/cache/scratch/yt/token.json"
ROOT = "/home/thinh/proj/youtube/scene-compiler-graphql"
VIDEO = f"{ROOT}/output/graphql-explained.mp4"
THUMB = f"{ROOT}/output/thumbnail.png"
SRT = f"{ROOT}/captions.srt"

TITLE = ("GraphQL API Vulnerabilities Explained: One Endpoint, 100 Aliases, "
         "One Resolver (PortSwigger Labs)")

CHAPTERS = [
    (0, "Cold open: one request, one hundred aliases"),
    (31, "Real-world impact: HackerOne introspection, HackerOne SQLi, graphql-java"),
    (82, "The GraphQL Request Path (and the no-menu restaurant)"),
    (112, "Three properties, three labs"),
    (126, "Fingerprinting a GraphQL endpoint"),
    (163, "Lab: Finding a hidden GraphQL endpoint"),
    (202, "Lab: Accessing private GraphQL posts"),
    (230, "Quiz 1: what suggestions leak"),
    (260, "Introspection: the self-describing schema"),
    (298, "Lab: Accidental exposure of private GraphQL fields"),
    (331, "Suggestions are a schema oracle"),
    (353, "Lab: Bypassing GraphQL brute force protections"),
    (386, "Array batching and the one-time password"),
    (410, "Quiz 2: what actually blocks GraphQL CSRF"),
    (451, "Lab: Performing CSRF exploits over GraphQL"),
    (487, "Injection behind an argument: HackerOne report 435066"),
    (518, "Why this track stops short of SQL injection"),
    (535, "Detection checklist and the fix"),
    (563, "Recap: a menu, a door, and a resolver"),
]


def stamp(sec):
    return f"{sec // 60}:{sec % 60:02d}"


DESCRIPTION = (
    "GraphQL replaces dozens of REST routes with one endpoint and one typed "
    "schema \u2014 and that is exactly where its attack surface lives. This "
    "explainer builds The GraphQL Request Path, fingerprints a hidden endpoint "
    "with a universal query, reads a schema through introspection and Apollo's "
    "suggestions, walks all five PortSwigger Web Security Academy GraphQL labs, "
    "and closes on the resolver: every argument is an injection point until it "
    "is bound.\n\n"
    "Disclosures covered: HackerOne report #291531 (introspection leaked fields "
    "ordinary queries never returned, November 2017); HackerOne report #435066 "
    "(SQL injection in /graphql through embedded_submission_form_uuid, rated "
    "critical 10.0, fixed the same day, confirmed not exploited); "
    "CVE-2024-40094 (graphql-java before 21.5, ExecutableNormalizedFields and "
    "introspection denial of service).\n\n"
    "Sources: PortSwigger Web Security Academy GraphQL topic and its five labs "
    "(portswigger.net/web-security/graphql); HackerOne report 291531 and report "
    "435066 (hackerone.com/reports); NVD / GitHub Advisory GHSA-h9mq-f6q5-6c8m "
    "for CVE-2024-40094; Checkmarx, \u201cDidn't Notice Your Rate Limiting: "
    "GraphQL Batching Attack\u201d (21 December 2022); Imperva, \u201cGraphQL "
    "Vulnerabilities and Common Attacks: Seen in the Wild\u201d; OWASP GraphQL "
    "Cheat Sheet.\n\n"
    "Chapters:\n"
    + "\n".join(f"{stamp(s)} {t}" for s, t in CHAPTERS)
    + "\n\n#websecurity #graphql #portswigger"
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
            "tags": ["graphql", "api security", "portswigger", "introspection",
                     "aliases", "csrf", "web security", "bug bounty", "explained"],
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
    print("thumbnail HTTP", code, body[:200] if code >= 300 else b"")

    code, _, body = api(
        "GET",
        f"https://www.googleapis.com/youtube/v3/videos?part=status,snippet&id={vid}",
    )
    if code == 200:
        item = json.loads(body)["items"][0]
        print(f"verify: {vid} privacyStatus={item['status']['privacyStatus']} "
              f"title={item['snippet']['title']!r}")
    else:
        print("verify failed", code, body[:200])
    with open(f"{ROOT}/push.log", "w") as f:
        f.write(f"VIDEO_ID={vid}\n")
    print(f"VIDEO_ID={vid}")


if __name__ == "__main__":
    main()
