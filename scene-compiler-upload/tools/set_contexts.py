#!/usr/bin/env python3
"""Set/restore the per-block backdrop context strips on the upload stage plan."""
import json
import sys
from pathlib import Path

CTX = {
    1: "LAB: WEB SHELL UPLOAD · APPRENTICE",
    2: "CVE-2020-25213 · UNIT 42 · KINSING · CLOUDFLARE · CVE-2016-3714 · CVE-2018-9206",
    3: "MULTIPART POST · FILENAME · CONTENT-TYPE CHECK · STORED PATH",
    4: "ADD-HANDLER DECIDES EXECUTION",
    5: "CONTENT-TYPE: MULTIPART/FORM-DATA",
    6: "BURP REPEATER · /FILES/AVATARS/",
    7: "BURP REPEATER · CONTENT-TYPE: IMAGE/JPEG",
    8: "QUIZ · CONTENT-TYPE HEADER",
    9: "FILENAME TRAVERSAL · FILES/AVATARS",
    10: "ADD-TYPE .HTACCESS · .L33T",
    11: "EXTENSION PROBES · %00 · .PHP.JPG",
    12: "EXIFTOOL · JPEG MAGIC BYTES · /HOME/CARLOS/SECRET",
    13: "MOVE_UPLOADED_FILE · RACE WINDOW",
    14: "SVG · HTML · DOCX (WORD/EXCEL) · WEBDAV",
    15: "QUIZ · RE-ENCODE · POLYGLOT · SVG",
    16: "FOUR PASSES · EXTENSION · HEADERS · TIMING",
    17: "VERIFICATION CHECKLIST · ALLOWLIST FIX",
    18: "CONTENT-TYPE · BLACKLISTS · HANDLER DECIDES EXECUTION",
}

plan = json.loads(Path(sys.argv[1] if len(sys.argv) > 1 else "stage-plan-upload.json").read_text())
for i, b in enumerate(plan["blocks"], 1):
    b["context"] = CTX[i]
plan["standard"] = ("SCALE: one scene file per beat; 6-10 specialised components staged per block; "
                    "every beat reveals new material. Focus is word-timestamp-driven "
                    "(tools/refocus_upload2.py): the reveal is the gate the beat's words name, the cue may "
                    "point at another visible panel via focusEl.")
Path(sys.argv[1] if len(sys.argv) > 1 else "stage-plan-upload.json").write_text(
    json.dumps(plan, indent=1, ensure_ascii=False))
print(f"contexts set on {len(plan['blocks'])} blocks")
