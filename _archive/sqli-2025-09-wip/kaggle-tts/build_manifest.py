#!/usr/bin/env python3
"""Build the sqli narration manifest for the Kaggle VoxCPM2 batch kernel.

Derives one speech segment per scene from script.md's Narration sections,
matches them to src/data/beats.ts ids, and screens the text for the
VoxCPM2 lone-symbol failure mode (single-char or ultra-short code tokens
trip the model's internal assert — replace with speakable word forms).

Writes kaggle-tts/manifest/segments.json.
"""

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPT = ROOT / "script.md"
BEATS = ROOT / "src" / "data" / "beats.ts"
OUT = ROOT / "kaggle-tts" / "manifest" / "segments.json"

# Spoken replacements for symbols/short tokens that break VoxCPM2 or read badly.
SPOKEN_FORMS = {
    "'": "quote",
    '"': "quote",
    "''": "empty string",
    "||": "double pipe",
    "--": "dash dash",
    ";": "semicolon",
    "=": "equals",
    "1=1": "one equals one",
    "' or 1=1 --": "quote or one equals one dash dash",
    "admin' --": "admin quote dash dash",
    "ad'||'min';": "A D quote double pipe quote M I N quote semicolon",
    "admin';": "admin quote semicolon",
    "' union": "quote union",
    "SELECT": "select",
    "username=''": "username equals empty string",
    "--' AND password=''": "dash dash quote and password equals empty string",
    "$user": "dollar user",
    "$pass": "dollar pass",
    "printf": "print-eff",
    "printf(buf)": "print-eff of buf",
    "%n": "percent N",
    "0x404060": "hex four zero four zero six zero",
    "?": "question mark",
    "···": "dot dot dot",
}


def screen_text(text: str) -> str:
    """Replace lone symbols and backticked short tokens with speakable forms."""

    # Backticked single-char or short code tokens: `e`, `h`, `'`, `||` …
    def backtick_repl(match: re.Match) -> str:
        token = match.group(1)
        spoken = SPOKEN_FORMS.get(token)
        if spoken:
            return spoken
        if len(token) <= 3 and not token.isalpha():
            return SPOKEN_FORMS.get(token, "symbol")
        return token

    text = re.sub(r"`([^`]+)`", backtick_repl, text)
    # Payload strings that survived backtick stripping
    text = text.replace("' or 1=1 --", SPOKEN_FORMS["' or 1=1 --"])
    text = text.replace("admin' --", SPOKEN_FORMS["admin' --"])
    text = text.replace("ad'||'min';", SPOKEN_FORMS["ad'||'min';"])
    text = text.replace("admin';", SPOKEN_FORMS["admin';"])
    text = text.replace("username=''", SPOKEN_FORMS["username=''"])
    text = text.replace("1=1", SPOKEN_FORMS["1=1"])
    # Em-dashes and typographic punctuation that TTS reads awkwardly.
    # A spaced em-dash mid-sentence becomes a comma pause; a leading one
    # (appositive like "the fix — almost insulting") must not leave "fix ,".
    text = re.sub(r"\s+—\s+", ", ", text)
    text = text.replace("—", ", ")
    text = text.replace("–", ", ")
    text = re.sub(r"\s+,", ",", text)
    text = re.sub(r"-{2,}", "", text)  # stray dash runs from code fences in headings
    text = re.sub(r"\s+", " ", text).strip()
    return text


def extract_narrations(script_text: str) -> list[dict]:
    """Pull each '### Narration' block with its scene id from script.md."""
    scenes = re.split(r"^## ", script_text, flags=re.MULTILINE)
    narrations = []
    for scene in scenes:
        id_match = re.match(r"([\d:]+) — (.+?)$", scene.split("\n")[0])
        title = id_match.group(2).strip() if id_match else scene.split("\n")[0]
        narr = re.search(
            r"^### Narration\s*\n(.*?)(?=\n## |\Z)",
            scene,
            flags=re.DOTALL | re.MULTILINE,
        )
        if narr:
            text = narr.group(1).strip()
            if text:
                narrations.append({"title": title, "text": text})
    return narrations


def beat_ids() -> list[str]:
    src = BEATS.read_text()
    return re.findall(r"^\s+id: ['\"]([\w-]+)['\"]", src, flags=re.MULTILINE)


def main() -> None:
    script_text = SCRIPT.read_text()
    narrations = extract_narrations(script_text)
    ids = beat_ids()
    if len(narrations) != len(ids):
        print(
            f"scene count mismatch: script.md has {len(narrations)} narration blocks, "
            f"beats.ts has {len(ids)} ids",
            file=sys.stderr,
        )
        for i, n in enumerate(narrations):
            print(f"  narration {i}: {n['title'][:60]}", file=sys.stderr)
        sys.exit(1)

    segments = []
    for sid, narration in zip(ids, narrations, strict=True):
        spoken = screen_text(narration["text"])
        words = len(spoken.split())
        segments.append(
            {
                "id": sid,
                "title": narration["title"],
                "words": words,
                "est_seconds": round(words / 2.8, 1),  # ~168 wpm target
                "text": spoken,
            }
        )

    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(json.dumps(segments, indent=2) + "\n")
    total = sum(s["est_seconds"] for s in segments)
    print(f"wrote {OUT} — {len(segments)} segments, ~{total:.0f}s estimated speech")
    for seg in segments:
        print(
            f"  {seg['id']:<14} {seg['words']:>3}w  ~{seg['est_seconds']:>5}s  {seg['text'][:70]}..."
        )


if __name__ == "__main__":
    main()
