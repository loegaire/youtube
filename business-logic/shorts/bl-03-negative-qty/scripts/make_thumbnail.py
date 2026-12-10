#!/usr/bin/env python3
"""Synthesize the release thumbnail card (house flat-title style, cf. dom/output/thumbnail.png).

The master has no built cold-open title card (shot 0 opens on the jacket/balance
metaphor), so the thumbnail is synthesized in the same flat system per the
pipeline recipe: masthead + rule, one huge word, tri-colour underline, subtitle,
muted topic line, faint column grid, near-black canvas, no captions.

Usage: python3 scripts/make_thumbnail.py [out.png]
"""
import pathlib
import sys

from PIL import Image, ImageDraw, ImageFont

W, H = 1920, 1080
CANVAS = "#0A0D0B"
GRID = "#151C18"
RULE = "#26332B"
INK = "#F1F3EE"
MUTED = "#9EA8A0"
DIM = "#738078"
MINT = "#8CCB9A"
AMBER = "#D8BE73"
CORAL = "#F0786E"
SOFT = "#B3D8C2"

FONT_DIR = pathlib.Path("/usr/share/fonts")
XB = str(FONT_DIR / "JetBrainsMonoNerdFont-ExtraBold.ttf")
MD = str(FONT_DIR / "JetBrainsMonoNerdFont-Medium.ttf")
RG = str(FONT_DIR / "JetBrainsMonoNerdFont-Regular.ttf")

HERO = "$0.01"
KICKER = "the price the client sent"
SUB = "Business Logic Vulnerabilities \u2014 Explained"
TOPIC = "PRICES \u00b7 QUANTITIES \u00b7 WORKFLOWS \u00b7 RACE WINDOWS"


def spaced(draw, xy, text, font, fill, spacing, align="left"):
    """Mono text with manual letter spacing (PIL has none)."""
    advance = font.getlength("M") + spacing
    width = advance * len(text) - spacing
    x, y = xy
    if align == "center":
        x -= width / 2
    elif align == "right":
        x -= width
    for ch in text:
        draw.text((x, y), ch, font=font, fill=fill, anchor="ls")
        x += advance
    return width


def main() -> None:
    out = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else "thumbnail.png")
    im = Image.new("RGB", (W, H), CANVAS)
    d = ImageDraw.Draw(im)

    # faint column grid
    for x in (192, 576, 960, 1344, 1728):
        d.line([(x, 0), (x, H)], fill=GRID, width=1)

    # masthead
    d.rectangle([110, 52, 118, 78], fill=MINT)
    spaced(d, (130, 78), "BUSINESS LOGIC", ImageFont.truetype(MD, 26), MUTED, 6)
    spaced(d, (1810, 78), "BUSINESS LOGIC EXPLAINED / 02", ImageFont.truetype(RG, 24), DIM, 4, "right")
    d.line([(110, 96), (1810, 96)], fill=RULE, width=2)

    # hero word — sized to the ~1180 px measure
    hero_font = ImageFont.truetype(XB, 320)
    for size in range(340, 200, -4):
        f = ImageFont.truetype(XB, size)
        if f.getlength(HERO) + 2 * 18 * len(HERO) <= 1240:
            hero_font = f
            break
    spaced(d, (W / 2, 520), HERO, hero_font, INK, 18, "center")

    # tri-colour underline
    y = 588
    x = W / 2 - (210 + 22 + 216 + 22 + 216) / 2
    for width, color in ((210, CORAL), (216, MINT), (216, AMBER)):
        d.rectangle([x, y, x + width, y + 7], fill=color)
        x += width + 22

    # kicker + subtitle + topic
    spaced(d, (W / 2, 660), KICKER, ImageFont.truetype(RG, 28), DIM, 4, "center")
    d.text((W / 2, 722), SUB, font=ImageFont.truetype(MD, 46), fill=SOFT, anchor="mm")
    spaced(d, (W / 2, 790), TOPIC, ImageFont.truetype(RG, 26), DIM, 6, "center")

    im.save(out)
    small = im.resize((320, 180), Image.Resampling.LANCZOS)
    small.save(str(out).replace(".png", "-320.png"))
    print(out)


if __name__ == "__main__":
    main()
