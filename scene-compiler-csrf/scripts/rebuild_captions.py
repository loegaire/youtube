#!/usr/bin/env python3
"""Rebuild captions.srt from REAL whisper word times (no planned-time clamp).

build_audio_csrf.py timed every cue as `s0 = max(planned_start, word_start-0.1)`.
The planned_start came from a word-count apportionment inside a block, so a
sentence whose actual delivery is faster than the apportionment starts its cue
late - measured up to 2.1 s on this narration (block 5: voice says "A different
port breaks origin" at 152.5 s, cue appeared at 154.3 s). The beats downstream
inherit the cue times, which is what the focus audit caught (a beat's words
arrived before its highlight).

This pass re-times each EXISTING cue from the whisper word starts, keeping the
cue TEXTS and their block windows from out/audio-plan.json. Writes
captions.srt (backup captions-planned.srt) and prints the per-cue shift.
"""
from __future__ import annotations

import json
import re
import shutil
import sys
from difflib import SequenceMatcher
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "tools"))
from stage_plan import parse_srt, norm  # noqa: E402


def fmt(t: float) -> str:
    ms = int(round(t * 1000))
    h, ms = divmod(ms, 3600_000)
    m, ms = divmod(ms, 60_000)
    s, ms = divmod(ms, 1000)
    return f"{h:02d}:{m:02d}:{s:02d},{ms:03d}"


def wrap(text: str, width: int = 42) -> str:
    out, line = [], ""
    for w in text.split():
        if line and len(line) + 1 + len(w) > width:
            out.append(line)
            line = w
        else:
            line = f"{line} {w}".strip()
    if line:
        out.append(line)
    return "\n".join(out)


def main() -> None:
    cues = parse_srt(ROOT / "captions.srt")
    words = json.loads((ROOT / "out/words.json").read_text())["words"]
    blocks = json.loads((ROOT / "out/audio-plan.json").read_text())["blocks"]
    total = json.loads((ROOT / "out/audio-plan.json").read_text())["total"]

    # cue -> block window (by current cue midpoint)
    def block_of(t: float):
        for b in blocks:
            if b["t0"] <= t < b["t1"]:
                return b
        return blocks[-1]

    dlg = []
    for c in cues:
        for w in c["text"].split():
            dlg.append((w, c))
    wh = [(norm(x["w"]), x) for x in words]
    sm = SequenceMatcher(None, [norm(w) for w, _ in dlg], [x[0] for x in wh], autojunk=False)
    anchor = {}
    for a, b, size in sm.get_matching_blocks():
        for off in range(size):
            anchor[a + off] = b + off
    idx = sorted(anchor)
    times = []
    for i, (w, _c) in enumerate(dlg):
        if i in anchor:
            times.append(wh[anchor[i]][1]["start"])
        else:
            prev = max((j for j in idx if j < i), default=None)
            nxt = min((j for j in idx if j > i), default=None)
            if prev is None and nxt is None:
                times.append(0.0)
            elif prev is None:
                times.append(wh[anchor[nxt]][1]["start"] - 0.18 * (nxt - i))
            elif nxt is None:
                times.append(wh[anchor[prev]][1]["start"] + 0.18 * (i - prev))
            else:
                ta = wh[anchor[prev]][1]["start"]
                tb = wh[anchor[nxt]][1]["start"]
                times.append(ta + (tb - ta) * (i - prev) / (nxt - prev))

    new, k, prev_end = [], 0, 0.0
    shifts = []
    for c in cues:
        n = len(c["text"].split())
        ts = times[k:k + n]
        k += n
        b = block_of((c["start"] + c["end"]) / 2)
        s0 = max(prev_end + 0.04 if prev_end else 0.0, b["t0"], ts[0] - 0.10)
        s1 = min(b["t1"], ts[-1] + 0.55)
        if s1 - s0 < 0.9:
            s1 = s0 + 0.9
        new.append({"start": s0, "end": s1, "text": c["text"]})
        shifts.append(round(s0 - c["start"], 2))
        prev_end = s1
    # final pass: no overlap, keep every cue >=0.5 s
    for i in range(len(new) - 1):
        if new[i]["end"] > new[i + 1]["start"] - 0.04:
            new[i]["end"] = max(new[i]["start"] + 0.5, new[i + 1]["start"] - 0.04)
    new[-1]["end"] = min(new[-1]["end"], total)

    shutil.copy(ROOT / "captions.srt", ROOT / "captions-planned.srt")
    (ROOT / "captions.srt").write_text(
        "\n".join(f"{i}\n{fmt(x['start'])} --> {fmt(x['end'])}\n{wrap(x['text'])}\n"
                  for i, x in enumerate(new, 1)), encoding="utf-8")
    big = sorted(((abs(d), i, d) for i, d in enumerate(shifts)), reverse=True)[:10]
    print(f"cues={len(new)} first={new[0]['start']:.2f} last_end={new[-1]['end']:.2f}")
    for a, i, d in big:
        print(f"  cue {i+1:02d} {new[i]['start']:7.2f} shift {d:+.2f}  {new[i]['text'][:54]!r}")


if __name__ == "__main__":
    main()
