#!/usr/bin/env python3
"""Synthesize the OAuth title-card thumbnail (1920x1080, caption-free)."""
import pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path("/home/thinh/proj/youtube/oauth")
W, H = 1920, 1080
CANVAS, RULE = (10, 13, 11), (38, 51, 43)
MINT, MINT_SOFT, AMBER, CORAL = (140, 203, 154), (179, 216, 194), (216, 190, 115), (240, 120, 110)
INK, MUTED, DIM = (241, 243, 238), (158, 168, 160), (115, 128, 120)
XB = "/usr/share/fonts/JetBrainsMonoNerdFontMono-ExtraBold.ttf"
B = "/usr/share/fonts/JetBrainsMonoNerdFontMono-Bold.ttf"
M = "/usr/share/fonts/JetBrainsMonoNerdFontMono-Medium.ttf"


def spaced(d, xy, text, fnt, fill, tr=0):
    x, y = xy
    for ch in text:
        d.text((x, y), ch, font=fnt, fill=fill, anchor="ls")
        x += d.textlength(ch, font=fnt) + tr


def main() -> None:
    img = Image.new("RGB", (W, H), CANVAS)
    d = ImageDraw.Draw(img)
    for x in range(0, W, 160):
        d.line([(x, 0), (x, H)], fill=(16, 21, 18), width=1)
    for y in (140, 340, 820, 960):
        d.line([(0, y), (W, y)], fill=(15, 19, 17), width=1)

    mx, my = 120, 96
    d.rectangle([mx, my - 22, mx + 8, my + 22], fill=MINT)
    spaced(d, (mx + 26, my), "OAUTH EXPLAINED", ImageFont.truetype(B, 26), MINT_SOFT, 5)
    d.line([(mx + 470, my - 9), (W - 320, my - 9)], fill=RULE, width=2)
    spaced(d, (W - 258, my), "SERIES / 05", ImageFont.truetype(M, 26), MUTED, 4)

    spaced(d, (mx, 300), "PORTSWIGGER · SIX OAUTH LABS", ImageFont.truetype(B, 28), DIM, 3)

    f_hero = ImageFont.truetype(XB, 190)
    d.text((mx, 470), "OAUTH", font=f_hero, fill=INK, anchor="ls")
    hero_w = d.textlength("OAUTH", font=f_hero)
    seg = hero_w / 3
    uy = 520
    d.rectangle([mx, uy, mx + seg - 8, uy + 10], fill=CORAL)
    d.rectangle([mx + seg, uy, mx + 2 * seg - 8, uy + 10], fill=MINT)
    d.rectangle([mx + 2 * seg, uy, mx + hero_w, uy + 10], fill=AMBER)

    spaced(d, (mx, 660), "EVERY FLAW IS ONE BROKEN HANDOFF", ImageFont.truetype(B, 36), MINT, 4)
    spaced(d, (mx, 730), "PERMISSION · NOT IDENTITY · PKCE · EXACT REDIRECT URI",
           ImageFont.truetype(M, 24), MUTED, 2)

    # the state chip: the broken handoff
    cx, top = W - 600, 250
    d.rectangle([cx, top, cx + 480, top + 300], fill=(17, 23, 19), outline=CORAL, width=2)
    d.rectangle([cx, top, cx + 12, top + 300], fill=CORAL)
    spaced(d, (cx + 38, top + 56), "THE OAUTH DANCE", ImageFont.truetype(B, 22), MUTED, 2)
    for i, (lbl, col) in enumerate([("authorize", MINT_SOFT), ("provider", AMBER), ("code / token", CORAL)]):
        d.text((cx + 36, top + 108 + i * 46), lbl, font=ImageFont.truetype(M, 26), fill=col, anchor="ls")
    d.text((cx + 36, top + 262), "BROKEN", font=ImageFont.truetype(XB, 40), fill=CORAL, anchor="ls")

    out = ROOT / "thumbnail.png"
    img.save(out)
    img.resize((320, 180), Image.Resampling.LANCZOS).save(ROOT / "thumbnail_card320.png")
    print("wrote", out, img.size)


if __name__ == "__main__":
    main()
