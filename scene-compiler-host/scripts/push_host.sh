#!/usr/bin/env bash
# Push the HTTP Host header master to YouTube (resumable videos.insert +
# thumbnails.set) and verify with videos.list. Absolute paths only.
# Token: gog auth tokens export tqt27072006@gmail.com --out .../token.json
set -euo pipefail
TOK_JSON=${TOK_JSON:-/home/thinh/.hermes/cache/scratch/yt/token.json}
MASTER=${MASTER:-/home/thinh/proj/youtube/scene-compiler-host/output/http-host-header-explained.mp4}
THUMB=${THUMB:-/home/thinh/proj/youtube/scene-compiler-host/output/thumbnail.png}
TOK=$(/usr/bin/python3 -c "import json;print(json.load(open('$TOK_JSON'))['access_token'])")
SIZE=$(stat -c %s "$MASTER")
MD5=$(md5sum "$MASTER" | cut -d' ' -f1)
echo "master $MASTER ($SIZE bytes, md5 $MD5)"

META=$(/usr/bin/python3 - <<'PY'
import json
CH = [
 (0, "Cold open: carlos's password reset"),
 (26, "Real-world impact: WordPress, Dell iDRAC, TYPO3"),
 (75, "The Routing Stack and the apartment mailroom"),
 (102, "Host is input, not identity"),
 (121, "The absolute URL is the vulnerability"),
 (153, "Walkthrough: basic password reset poisoning"),
 (186, "Quiz 1: a validated Host and a forwarded one"),
 (217, "Host header authentication bypass"),
 (251, "Routing-based SSRF into the intranet"),
 (281, "Absolute URIs and connection state"),
 (310, "Dangling markup in the reset email"),
 (349, "Cache poisoning via ambiguous requests"),
 (378, "Kettle's 2018 cache poisoning: three real sites"),
 (409, "Quiz 2: filling the cache"),
 (440, "Host header verification checklist"),
 (471, "Fixing the stack, hop by hop"),
 (505, "Recap: one string picks the door"),
]
def stamp(s):
    return f"{s // 60}:{s % 60:02d}"
DESC = (
 "The HTTP Host header is mandatory in HTTP/1.1 and client-controlled: nothing "
 "validates it by default. This explainer builds the Routing Stack — browser, "
 "CDN cache, load balancer, back-end virtual host — and shows how one header "
 "string decides which door the request opens. It walks the seven PortSwigger "
 "Web Security Academy host-header labs: basic password reset poisoning, "
 "poisoning via dangling markup, authentication bypass, routing-based SSRF, "
 "SSRF via flawed request parsing, host validation bypass via connection state, "
 "and web cache poisoning via ambiguous requests. Real-world cases: WordPress "
 "CVE-2017-8295, Dell iDRAC CVE-2021-21510, TYPO3-CORE-SA-2021-015, CWE-640, "
 "and James Kettle's Practical Web Cache Poisoning (9 August 2018) across "
 "Red Hat, unity3d.com and GoodHire with Varnish, Cloudflare and HubSpot caches. "
 "Closes with the verification checklist and the fix: relative URLs, a "
 "configured canonical base URL, Host allowlists (Django ALLOWED_HOSTS), no "
 "X-Forwarded-Host support, upstream-domain whitelists and internal vhosts kept "
 "off public servers.\n\n"
 "Sources: PortSwigger Web Security Academy — HTTP Host header attacks; NVD "
 "CVE-2017-8295; Dell iDRAC CVE-2021-21510; TYPO3-CORE-SA-2021-015; James "
 "Kettle, \u201cPractical Web Cache Poisoning\u201d (PortSwigger Research, 9 "
 "August 2018).\n\nChapters:\n"
 + "\n".join(f"{stamp(s)} {t}" for s, t in CH)
 + "\n\n#websecurity #httphostheader #portswigger"
)
print(json.dumps({
 "snippet": {
   "title": "HTTP Host Header Explained: One Header Picks the Door (PortSwigger Labs)",
   "description": DESC[:4900],
   "tags": ["PortSwigger", "HTTP Host header", "host header injection", "password reset poisoning",
            "web cache poisoning", "SSRF", "authentication bypass", "Burp Suite", "web security",
            "explained"],
   "categoryId": "27"
 },
 "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}
}))
PY
)

HDRS=$(mktemp)
curl -sS -D "$HDRS" -o /tmp/yt_insert_host.json -X POST \
  "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status" \
  -H "Authorization: Bearer $TOK" \
  -H "Content-Type: application/json; charset=UTF-8" \
  -H "X-Upload-Content-Type: video/mp4" \
  -H "X-Upload-Content-Length: $SIZE" \
  --data-binary "$META"
LOC=$(awk 'BEGIN{IGNORECASE=1} /^location:/{sub(/^[Ll]ocation: /,""); sub(/\r$/,""); print}' "$HDRS")
echo "session: ${LOC:0:80}..."
[ -n "$LOC" ] || { echo "NO SESSION URL"; cat /tmp/yt_insert_host.json; exit 1; }

curl -sS -X PUT "$LOC" \
  -H "Content-Type: video/mp4" \
  -H "Content-Length: $SIZE" \
  --data-binary "@$MASTER" \
  -o /tmp/yt_upload_host.json
VID=$(/usr/bin/python3 -c "import json;d=json.load(open('/tmp/yt_upload_host.json'));print(d.get('id',''))")
echo "video id: $VID"
[ -n "$VID" ] || { echo "UPLOAD FAILED"; head -c 800 /tmp/yt_upload_host.json; exit 1; }

curl -sS -X POST "https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=$VID" \
  -H "Authorization: Bearer $TOK" \
  -H "Content-Type: image/png" \
  --data-binary "@$THUMB" \
  -o /tmp/yt_thumb_host.json
echo -n "thumbnail HTTP body: "; head -c 300 /tmp/yt_thumb_host.json; echo

for i in 1 2 3 4 5 6 7 8 9; do
  curl -sS -H "Authorization: Bearer $TOK" \
    "https://www.googleapis.com/youtube/v3/videos?part=status,snippet,contentDetails&id=$VID" \
    -o /tmp/yt_status_host.json
  ST=$(/usr/bin/python3 -c "
import json;d=json.load(open('/tmp/yt_status_host.json'));it=(d.get('items') or [{}])[0]
print(it.get('status',{}).get('privacyStatus',''), it.get('status',{}).get('uploadStatus',''),
      it.get('snippet',{}).get('publishedAt',''), repr(it.get('snippet',{}).get('title','')),
      it.get('contentDetails',{}).get('duration',''))")
  echo "status[$i]: $ST"
  case "$ST" in public*processed*) break;; esac
  sleep 20
done
echo "$VID" > /tmp/yt_video_id_host
echo "VIDEO_ID=$VID"
