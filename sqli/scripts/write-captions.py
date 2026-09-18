#!/usr/bin/env python3
"""Generate SRT captions from audio/narration-segments.json.

The segments carry absolute start/end times on the final timeline (written by
kaggle-tts/assemble.py), so no re-derivation is needed. Long segments are split
on sentence boundaries into <= ~7s caption cues for readability.

Writes assets/captions/sqli.srt.
"""

import json
import re
import sys
from pathlib import Path
from typing import Any, NoReturn

ROOT = Path(__file__).resolve().parents[1]
MAX_CUE = 7.0


def die(msg: str) -> NoReturn:
    print(f"write-captions: {msg}", file=sys.stderr)
    sys.exit(1)


def load_manifest() -> Any:
    path = ROOT / "audio" / "narration-segments.json"
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        die(f"missing {path} (run kaggle-tts/assemble.py first)")
    except json.JSONDecodeError as e:
        die(f"invalid JSON in {path}: {e}")


def stamp(value: float) -> str:
    if not isinstance(value, (int, float)) or value < 0:
        die(f"bad timestamp {value!r} in narration-segments.json")
    try:
        hours = int(value // 3600)
        minutes = int(value % 3600 // 60)
    except (TypeError, ValueError):
        die(f"bad timestamp {value!r} in narration-segments.json")
    seconds = value % 60
    return f"{hours:02d}:{minutes:02d}:{seconds:06.3f}".replace(".", ",")


def split_cue(text: str, start: float, end: float):
    """Split one segment into sentence-aligned cues <= MAX_CUE seconds.

    Sentence end times are interpolated proportionally to character length,
    which is accurate enough for caption readability.
    """
    dur = end - start
    sentences = [
        s.strip()
        for s in re.findall(r"[^.!?]+[.!?]+(?:\s|$)|[^.!?]+$", text)
        if s.strip()
    ]
    if len(sentences) <= 1 or dur <= MAX_CUE:
        return [(start, end, text.strip())]

    total_len = sum(len(s) for s in sentences)
    cues = []
    cur_s = start
    cur_text = []
    cur_len = 0
    for i, s in enumerate(sentences):
        cur_text.append(s)
        cur_len += len(s)
        cur_end = start + (cur_len / total_len) * dur
        remaining = len(sentences) - i - 1
        # emit when this cue is long enough and more sentences remain
        if cur_end - cur_s > MAX_CUE and remaining > 0:
            cues.append((cur_s, cur_end, " ".join(cur_text)))
            cur_s = cur_end
            cur_text, cur_len = [], 0
    if cur_text:
        cues.append((cur_s, end, " ".join(cur_text)))
    return cues


def main() -> None:
    manifest = load_manifest()
    rows = []
    index = 0
    for entry in manifest:
        try:
            start, end, text = entry["start"], entry["end"], entry["text"]
        except (KeyError, TypeError) as e:
            die(f"bad entry {entry!r}: {e}")
        if not isinstance(text, str) or not text.strip():
            die(f"entry {entry.get('id', '?')} has empty text")
        for cs, ce, ctext in split_cue(text, start, end):
            index += 1
            rows += [str(index), f"{stamp(cs)} --> {stamp(ce)}", ctext, ""]
    out = ROOT / "assets" / "captions" / "sqli.srt"
    out.parent.mkdir(parents=True, exist_ok=True)
    out.write_text("\n".join(rows), encoding="utf-8")
    print(f"wrote {out} ({index} cues)")


if __name__ == "__main__":
    main()
