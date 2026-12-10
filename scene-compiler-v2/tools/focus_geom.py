#!/usr/bin/env python3
"""Map the (untransformed) cue box to the camera-transformed screen rect.

stage.tsx draws `cue` in VIEW coordinates at el.position + region, while `cam`
applies scale/position to the element. So the amber box is displaced from the
panel it means. This module reproduces the camera pose so the audit can read the
region where the intended content actually landed.
"""
from __future__ import annotations

SHOTS = {
    "wide": (1.0, 0, 0), "push-l": (1.045, -26, 4), "push-r": (1.045, 26, 4),
    "macro": (1.16, 0, 8), "top": (1.03, 0, -22), "bottom": (1.03, 0, 26),
    "drift": (1.025, 14, -8),
}


def pose(beat: dict, elements: list[dict]) -> tuple[float, float, float]:
    ids = [e["id"] for e in elements]
    visible = set(beat.get("visible") or ids) | {beat["el"]}
    macro = beat["shot"] == "macro"
    scale, dx, dy = SHOTS[beat["shot"]]
    frames = {e["id"]: e["frame"] for e in elements}
    el = frames[beat["el"]]
    if macro:
        px = max(-320, min(320, -el["x"] * scale * 0.45))
        py = max(-200, min(200, -el["y"] * scale * 0.45))
        return scale, px, py
    px, py = dx, dy
    minX = minY = float("inf")
    maxX = maxY = float("-inf")
    for sid in visible:
        f = frames[sid]
        minX = min(minX, f["x"] - f["w"] / 2)
        maxX = max(maxX, f["x"] + f["w"] / 2)
        minY = min(minY, f["y"] - f["h"] / 2)
        maxY = max(maxY, f["y"] + f["h"] / 2)
    if minX != float("inf"):
        avail = 1920 - 2 * 120
        if (maxX - minX) * scale > avail:
            scale = avail / (maxX - minX)
        loX = -960 + 120 - minX * scale
        hiX = 960 - 120 - maxX * scale
        px = max(loX, min(hiX, px)) if loX <= hiX else (loX + hiX) / 2
        loY = -520 - minY * scale
        hiY = 330 - maxY * scale
        py = max(loY, min(hiY, py)) if loY <= hiY else (loY + hiY) / 2
    return scale, px, py


def screen_rect(beat: dict, elements: list[dict], box: tuple[int, int, int, int]):
    """box = untransformed cue box in pixels. Returns transformed pixel box."""
    x0, y0, x1, y1 = box
    cx, cy = (x0 + x1) / 2 - 960, (y0 + y1) / 2 - 540
    scale, px, py = pose(beat, elements)
    sx = cx * scale + px + 960
    sy = cy * scale + py + 540
    w = (x1 - x0) * scale
    h = (y1 - y0) * scale
    return (int(sx - w / 2), int(sy - h / 2), int(sx + w / 2), int(sy + h / 2))
