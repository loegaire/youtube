#!/usr/bin/env python3
"""Set the per-block masthead context line (the 27px amber chapter subtitle).

qa_coverage.py OCRs 3 frames per caption cue and fails a cue when a spoken
entity (product, CVE, source name) is not legible on screen DURING that cue.
Several sources are named early in a block while the element that carries them
(the lab card, the CISA card, the Path Walk band) is only revealed later, so the
words are staged but invisible at the sampled moment. The backdrop context line
is always on screen (it lives outside the camera node) and at 27px is OCR-legible,
exactly the role it plays in the race build. Text is plan vocabulary only
(script VISUAL lines + plan_sources records), never a new claim.

Idempotent: safe to re-run after author_plan_trav.py.
"""
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PLAN = ROOT / "stage-plan-trav.json"

CONTEXT = {
    1: "PRODUCT PHOTO -> USER REGISTRY",
    2: "CISA KEV · KNOWN EXPLOITED VULNERABILITIES · BOD 22-01",
    3: "THE PATH WALK · DOT-DOT-SLASH SEAM",
    4: "THE CANONICAL PROOF · /ETC/PASSWD",
    5: "PORTSWIGGER · WEB SECURITY ACADEMY",
    6: "PORTSWIGGER · NON-RECURSIVE STRIP · START-OF-PATH CHECK",
    7: "PORTSWIGGER · STANDARD URL ENCODING · DOUBLE ENCODING · PLATFORM QUIRKS",
    8: "PORTSWIGGER · QUIZ · TWO-RULE SANITIZER",
    9: "PORTSWIGGER · BURP PROXY · REPEATER · IMAGES FILTER · STATUS 200",
    10: "THE PATH WALK · PORTSWIGGER · WEB SHELL UPLOAD VIA PATH TRAVERSAL",
    11: "DETECTION INTUITION · IN-PLACE PAIRS · OVERSHOOT DEPTH · STATUS CODES",
    12: "VERIFICATION CHECKLIST · FOUR CHECKS",
    13: "PATH APIs · getCanonicalPath() · realpath() · OS JAILS",
    14: "PORTSWIGGER · QUIZ · CANONICALIZED PREFIX CHECK",
    15: "THE PATH WALK · RAW INPUT · ALLOWLIST · NORMALIZE · CONTAIN",
}


def main() -> None:
    plan = json.loads(PLAN.read_text(encoding="utf-8"))
    assert len(plan["blocks"]) == len(CONTEXT), (len(plan["blocks"]), len(CONTEXT))
    for bi, block in enumerate(plan["blocks"], 1):
        block["context"] = CONTEXT[bi]
    PLAN.write_text(json.dumps(plan, indent=1, ensure_ascii=False) + "\n", encoding="utf-8")
    for bi, block in enumerate(plan["blocks"], 1):
        print(f"block{bi:02d}: {block['context']}")


if __name__ == "__main__":
    main()
