#!/usr/bin/env bash
# Replace the live oauth master: delete gkBAGl18TuY, upload the focus-synced
# re-render with the same metadata + thumbnail, verify with videos.list.
set -euo pipefail
TOK_JSON=/home/thinh/.hermes/cache/scratch/yt/token.json
OLD=gkBAGl18TuY
MASTER=/home/thinh/proj/youtube/oauth/output/oauth-explained.mp4
THUMB=/home/thinh/proj/youtube/oauth/output/thumbnail.png
TOK=$(/usr/bin/python3 -c "import json;print(json.load(open('$TOK_JSON'))['access_token'])")

echo "== delete $OLD =="
CODE=$(curl -sS -o /tmp/yt_del.json -w "%{http_code}" -X DELETE \
  -H "Authorization: Bearer $TOK" "https://www.googleapis.com/youtube/v3/videos?id=$OLD")
echo "delete HTTP $CODE"
curl -sS -H "Authorization: Bearer $TOK" \
  "https://www.googleapis.com/youtube/v3/videos?part=status&id=$OLD" -o /tmp/yt_gone.json
/usr/bin/python3 - <<'PY'
import json
d = json.load(open('/tmp/yt_gone.json'))
print("videos.list after delete: items =", len(d.get("items") or []))
PY

SIZE=$(stat -c %s "$MASTER")
META=$(/usr/bin/python3 - <<'PY'
import json
print(json.dumps({
 "snippet": {
   "title": "OAuth Authentication Explained",
   "description": "OAuth 2.0 authentication vulnerabilities explained: what OAuth actually delegates (authorization, not authentication), the login dance, implicit flow vs Authorization Code with PKCE, redirect_uri and fragment leaks, account-takeover chains (unverified email, subdomain takeover, forced linking), SSRF via OpenID dynamic client registration, a PortSwigger lab walkthrough, the verification checklist, and the fix. Part of the security explainer series.",
   "tags": ["PortSwigger", "OAuth", "OpenID Connect", "PKCE", "explained", "web security", "authorization"],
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

curl -sS -X PUT "$LOC" -H "Content-Type: video/mp4" -H "Content-Length: $SIZE" \
  --data-binary "@$MASTER" -o /tmp/yt_upload.json
VID=$(/usr/bin/python3 -c "import json;d=json.load(open('/tmp/yt_upload.json'));print(d.get('id',''))")
echo "video id: $VID"
[ -n "$VID" ] || { echo "UPLOAD FAILED"; head -c 800 /tmp/yt_upload.json; exit 1; }

curl -sS -X POST "https://www.googleapis.com/upload/youtube/v3/thumbnails/set?videoId=$VID" \
  -H "Authorization: Bearer $TOK" -H "Content-Type: image/png" \
  --data-binary "@$THUMB" -o /tmp/yt_thumb.json
head -c 200 /tmp/yt_thumb.json; echo

for i in 1 2 3 4 5 6 7 8 9 10; do
  curl -sS -H "Authorization: Bearer $TOK" \
    "https://www.googleapis.com/youtube/v3/videos?part=status,snippet,contentDetails&id=$VID" \
    -o /tmp/yt_status.json
  ST=$(/usr/bin/python3 -c "
import json;d=json.load(open('/tmp/yt_status.json'));it=(d.get('items') or [{}])[0]
print(it.get('status',{}).get('privacyStatus',''), it.get('status',{}).get('uploadStatus',''), it.get('snippet',{}).get('title',''), it.get('contentDetails',{}).get('duration',''))")
  echo "status[$i]: $ST"
  case "$ST" in public*processed*) break;; esac
  sleep 20
done
echo "$VID" > /tmp/yt_video_id
