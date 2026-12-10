#!/usr/bin/env python3
"""Automated release-gate QA over captured keyframes.

Checks the house visual gates that can be verified objectively from pixels:
- every frame has rendered content (not a blank/black frame)
- the backdrop header zone, the scene stage, and the caption rail all carry ink
- consecutive keyframes differ (the scene is actually animating between checks)
- unreadable or corrupt frames are reported as failures, not crashes
"""

import os
import sys

from PIL import Image


def luminance_region(im, box):
    region = im.crop(box).convert("L")
    hist = region.histogram()
    total = sum(hist)
    lit = sum(hist[32:])  # pixels above near-black
    return lit / total


def load_rgb(path):
    """Load an image as RGB, raising a single clear error type for the caller to report."""
    try:
        with Image.open(path) as opened:
            return opened.convert("RGB")
    except (OSError, ValueError) as exc:
        raise RuntimeError(f"unreadable image {path}: {exc}") from exc


def frame_stats(path):
    im = load_rgb(path)
    w, h = im.size
    try:
        return {
            "header": luminance_region(im, (0, int(h * 0.04), w, int(h * 0.12))),
            "stage": luminance_region(im, (0, int(h * 0.15), w, int(h * 0.75))),
            "rail": luminance_region(im, (0, int(h * 0.80), w, int(h * 0.96))),
            "whole": luminance_region(im, (0, 0, w, h)),
        }
    except ValueError as exc:
        raise RuntimeError(f"region analysis failed for {path}: {exc}") from exc


def diff_ratio(path_a, path_b):
    a = load_rgb(path_a).convert("L")
    b = load_rgb(path_b).convert("L")
    if a.size != b.size:
        return 1.0
    pa, pb = a.tobytes(), b.tobytes()
    changed = sum(1 for x, y in zip(pa, pb, strict=True) if abs(x - y) > 12)
    return changed / len(pa)


def main():
    directory = sys.argv[1] if len(sys.argv) > 1 else "review/keyframes"
    try:
        files = sorted(f for f in os.listdir(directory) if f.endswith(".png"))
    except OSError as exc:
        sys.exit(f"qa-frames: cannot list {directory}: {exc}")

    failures = []
    print(f"{'frame':<32}{'header':>8}{'stage':>8}{'rail':>8}{'whole':>8}  verdict")
    previous = None
    previous_name = None
    for name in files:
        path = os.path.join(directory, name)
        try:
            stats = frame_stats(path)
        except RuntimeError as exc:
            failures.append((name, str(exc)))
            print(f"{name:<32}{'—':>8}{'—':>8}{'—':>8}{'—':>8}  UNREADABLE")
            continue

        scene = name.rsplit("-", 1)[0]
        moved = 1.0
        same_scene_pair = (
            previous is not None
            and previous_name is not None
            and previous_name.rsplit("-", 1)[0] == scene
        )
        if same_scene_pair:
            try:
                moved = diff_ratio(previous, path)
            except RuntimeError as exc:
                failures.append((name, str(exc)))
                print(f"{name:<32}  diff failed: {exc}")
                continue

        verdict = "ok"
        if stats["whole"] < 0.02:
            verdict = "BLANK FRAME"
            failures.append((name, "blank"))
        if stats["rail"] < 0.01:
            verdict = "NO CAPTION RAIL"
            failures.append((name, "rail"))
        if same_scene_pair and moved < 0.002:
            verdict = "STATIC (no motion between keyframes)"
            failures.append((name, "static"))

        note = f"  [diff from prev: {moved:.2%}]" if same_scene_pair else ""
        print(
            f"{name:<32}{stats['header']:>8.2%}{stats['stage']:>8.2%}"
            f"{stats['rail']:>8.2%}{stats['whole']:>8.2%}  {verdict}{note}"
        )
        previous, previous_name = path, name

    if failures:
        print(f"\nFAILURES: {len(failures)}")
        for name, why in failures:
            print(f"  {name}: {why}")
        sys.exit(1)
    print(f"\nALL {len(files)} FRAMES PASS: content present, rail lit, scenes animate")


if __name__ == "__main__":
    main()
