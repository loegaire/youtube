#!/usr/bin/env python3
"""Camera-pose replication for the v4 beat engine (src/components/stage.tsx).

`pose()` returns the exact (scale, px, py) the scene applies to the element
camera for a beat, so a region's screen rect can be computed outside the
browser:

    screen_x = (el.frame.x + reg.x) * scale + px      (+960 for pixel x)
    screen_y = (el.frame.y + reg.y) * scale + py      (+540 for pixel y)

Validated against out/focus-rects.json (probe dump of real scene builds).
"""
from __future__ import annotations

SHOTS = {
    "wide": (1.0, 0, 0),
    "push-l": (1.045, -26, 4),
    "push-r": (1.045, 26, 4),
    "macro": (1.07, 0, 8),
    "top": (1.03, 0, -22),
    "bottom": (1.03, 0, 26),
    "drift": (1.025, 14, -8),
}
MARGIN_X = 120
TOP = -520
BOTTOM = 330


def pose(block: dict, beat: dict) -> tuple[float, float, float]:
    elements = block["elements"]
    by_id = {e["id"]: e for e in elements}
    el = by_id[beat["el"]]
    scale, dx, dy = SHOTS[beat.get("shot", "wide")]
    macro = beat.get("shot") == "macro"
    if macro:
        scale = 1.16
        px = max(-320, min(320, -el["frame"]["x"] * scale * 0.45))
        py = max(-200, min(200, -el["frame"]["y"] * scale * 0.45))
        return scale, px, py
    visible = set(beat.get("visible") or [e["id"] for e in elements])
    visible.add(beat["el"])
    px, py = dx, dy
    xs0 = [by_id[i]["frame"]["x"] - by_id[i]["frame"]["w"] / 2 for i in visible if i in by_id]
    xs1 = [by_id[i]["frame"]["x"] + by_id[i]["frame"]["w"] / 2 for i in visible if i in by_id]
    ys0 = [by_id[i]["frame"]["y"] - by_id[i]["frame"]["h"] / 2 for i in visible if i in by_id]
    ys1 = [by_id[i]["frame"]["y"] + by_id[i]["frame"]["h"] / 2 for i in visible if i in by_id]
    if xs0:
        minx, maxx, miny, maxy = min(xs0), max(xs1), min(ys0), max(ys1)
        avail = 1920 - 2 * MARGIN_X
        if (maxx - minx) * scale > avail:
            scale = avail / (maxx - minx)
        lo, hi = -960 + MARGIN_X - minx * scale, 960 - MARGIN_X - maxx * scale
        px = max(lo, min(hi, px)) if lo <= hi else (lo + hi) / 2
        lo, hi = TOP - miny * scale, BOTTOM - maxy * scale
        py = max(lo, min(hi, py)) if lo <= hi else (lo + hi) / 2
    return scale, px, py


def screen_rect(block: dict, beat: dict, reg: dict, el_id: str | None = None) -> dict:
    """Region rect in 1920x1080 pixels (content space, camera applied).

    `el_id` lets the caller ask for a region on the focus element when the beat
    reveals a different one (focusEl)."""
    el = next(e for e in block["elements"] if e["id"] == (el_id or beat["el"]))
    scale, px, py = pose(block, beat)
    cx = (el["frame"]["x"] + reg["x"]) * scale + px + 960
    cy = (el["frame"]["y"] + reg["y"]) * scale + py + 540
    return {"cx": cx, "cy": cy, "w": reg["w"] * scale, "h": reg["h"] * scale,
            "scale": scale, "cam": [px, py]}
