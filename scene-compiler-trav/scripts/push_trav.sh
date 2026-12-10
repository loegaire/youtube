#!/usr/bin/env bash
# Push the path-traversal master to YouTube (resumable videos.insert +
# thumbnails.set) and verify with videos.list. Absolute paths only (curl @~/
# fails). Token comes from gog auth tokens export (see brief step 4).
set -euo pipefail
TOK_JSON=${TOK_JSON:-/home/thinh/.hermes/cache/scratch/yt-trav/token.json}
MASTER=/home/thinh/proj/youtube/path-traversal/output/path-traversal-explained.mp4
THUMB=/home/thinh/proj/youtube/path-traversal/output/thumbnail.png
TOK=$(/usr/bin/python3 -c "import json;print(json.load(open('$TOK_JSON'))['access_token'])")
SIZE=$(stat -c %s "$MASTER")

META=$(/usr/bin/python3 - <<'PY'
import json
print(json.dumps({
 "snippet": {
   "title": "Path Traversal Explained",
   "description": "Path traversal explained: how a filename becomes a path, why one unchecked join hands back /etc/passwd, and how real systems broke. Citrix ADC/Gateway CVE-2019-19781 (up to 80,000 appliances exposed, CISA KEV), Apache HTTP Server CVE-2021-41773 and CVE-2021-42013 (2.4.50 shipped an insufficient fix, 2.4.51 followed three days later), encoding and double-encoding bypasses, traversal on write inside upload sandboxes, where traversal hides in the request, detection intuition (in-place pairs, overshoot depth, status codes), indirect object keys, canonicalization before validation, OS jails, and the fix: allowlist the key, normalize and canonicalize, then confine the result. Includes PortSwigger Web Security Academy lab walkthroughs and the verification checklist. Part of the PortSwigger security explainer series.",
   "tags": ["PortSwigger", "path traversal", "directory traversal", "CVE-2019-19781", "CVE-2021-41773", "Citrix", "Apache", "web security", "explained", "file upload"],
   "categoryId": "27"
 },
 "status": {"privacyStatus": "public", "selfDeclaredMadeForKids": False}
}))
PY
)

HDRS=$(mktemp)
curl -sS -D "$HDRS" -o /tmp/yt_insert.json -X POST \
  "https://www.googleapis.com/upload/youtube/v3/videos?uploadType=resumable&part=snippet,status" \
  -H "Authorization: Bearer $TOK" \
  -H "Content-Type: application/json; charset=UTF-8" \
  -H "X-Upload-Content-Type: video/mp4" \
  -H "X-Upload-Content-Length: $SIZE" \
  --data-binary "$META"
LOC=$(awk 'BEGIN{IGNORECASE=1} /^location:/{sub(/^[Ll]ocation: /,""); sub(/\r$/,""); print}' "$HDRS")
echo "session: ${LOC:0:80}..."
[ -n "$LOC" ] || { echo "NO SESSION URL"; cat /tmp/yt_insert.json; exit 1; }

curl -sS -X PUT "$LOC" \
  -H "Content-Type: video/mp4" \
  -H "Content-Length: $SIZE" \
  --data-binary "@$MASTER" \
  -o /tmp/yt_upload.json
VID=$(/usr/bin/python3 -c "import json;d=json.load(open('/tmp/yt_upload.json'));print(d.get('id',''))")
echo "video id: $VID"
[ -n "$VID" ] || { echo "UPLOAD FAILED"; head -c 800 /tmp/yt_upload.json; exit 1; }

curl -sS -X POST "https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=$VID" \
  -H "Authorization: Bearer $TOK" \
  -H "Content-Type: image/png" \
  --data-binary "@$THUMB" \
  -o /tmp/yt_thumb.json
head -c 300 /tmp/yt_thumb.json; echo

for i in 1 2 3 4 5 6 7 8; do
  curl -sS -H "Authorization: Bearer $TOK" \
    "https://www.googleapis.com/youtube/v3/videos?part=status,snippet&id=$VID" \
    -o /tmp/yt_status.json
  ST=$(/usr/bin/python3 -c "
import json;d=json.load(open('/tmp/yt_status.json'));it=(d.get('items') or [{}])[0]
print(it.get('status',{}).get('privacyStatus',''), it.get('status',{}).get('uploadStatus',''), it.get('snippet',{}).get('title',''))")
  echo "status[$i]: $ST"
  case "$ST" in public*processed*) break;; esac
  sleep 20
done
echo "$VID" > /tmp/yt_video_id
