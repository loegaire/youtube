#!/usr/bin/env python3
"""Synthesize the prototype-pollution thumbnail: the video's own end card,
caption-free (the burned master carries a caption rail through that shot)."""
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path("/home/thinh/proj/youtube/prototype-pollution")
W, H = 1920, 1080
CANVAS = (10, 13, 11)
RULE = (38, 51, 43)
MINT = (140, 203, 154)
MINT_SOFT = (179, 216, 194)
AMBER = (216, 190, 115)
CORAL = (240, 120, 110)
INK = (241, 243, 238)
MUTED = (158, 168, 160)
DIM = (115, 128, 120)

MONO_XB = "/usr/share/fonts/JetBrainsMonoNerdFontMono-ExtraBold.ttf"
MONO_B = "/usr/share/fonts/JetBrainsMonoNerdFontMono-Bold.ttf"
MONO_M = "/usr/share/fonts/JetBrainsMonoNerdFontMono-Medium.ttf"


def spaced(draw, xy, text, fnt, fill, tracking=0):
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill, anchor="ls")
        x += draw.textlength(ch, font=fnt) + tracking
    return x


def main() -> None:
    img = Image.new("RGB", (W, H), CANVAS)
    d = ImageDraw.Draw(img)

    for x in range(0, W, 160):
        d.line([(x, 0), (x, H)], fill=(16, 21, 18), width=1)
    for y in (140, 340, 820, 960):
        d.line([(0, y), (W, y)], fill=(15, 19, 17), width=1)

    # masthead
    mx, my = 120, 96
    d.rectangle([mx, my - 22, mx + 8, my + 22], fill=MINT)
    f_tag = ImageFont.truetype(MONO_B, 26)
    spaced(d, (mx + 26, my), "PROTOTYPE POLLUTION EXPLAINED", f_tag, MINT_SOFT, 5)
    d.line([(mx + 700, my - 9), (W - 320, my - 9)], fill=RULE, width=2)
    f_idx = ImageFont.truetype(MONO_M, 26)
    spaced(d, (W - 258, my), "SERIES / 06", f_idx, MUTED, 4)

    # kicker
    f_kick = ImageFont.truetype(MONO_B, 28)
    spaced(d, (mx, 300), "PORTSWIGGER · 10 LABS · CLIENT + SERVER", f_kick, DIM, 3)

    # hero, two lines
    hero1, hero2 = "PROTOTYPE", "POLLUTION"
    f_hero = ImageFont.truetype(MONO_XB, 168)
    d.text((mx, 470), hero1, font=f_hero, fill=INK, anchor="ls")
    d.text((mx, 626), hero2, font=f_hero, fill=INK, anchor="ls")
    w1 = d.textlength(hero1, font=f_hero)
    w2 = d.textlength(hero2, font=f_hero)

    # tri-colour rule under the longest line
    uy = 660
    seg = max(w1, w2) / 3
    d.rectangle([mx, uy, mx + seg - 8, uy + 10], fill=CORAL)
    d.rectangle([mx + seg, uy, mx + 2 * seg - 8, uy + 10], fill=MINT)
    d.rectangle([mx + 2 * seg, uy, mx + max(w1, w2), uy + 10], fill=AMBER)

    f_sub = ImageFont.truetype(MONO_B, 36)
    spaced(d, (mx, 790), "ONE BAD KEY REWRITES EVERY OBJECT", f_sub, MINT, 5)
    f_foot = ImageFont.truetype(MONO_M, 24)
    spaced(d, (mx, 856), "PORTSWIGGER WEB SECURITY ACADEMY · PROTOTYPE POLLUTION", f_foot, MUTED, 2)

    # right-hand state chip: the injected level
    cx, top = W - 560, 452
    d.rectangle([cx, top, cx + 440, top + 250], fill=(17, 23, 19), outline=CORAL, width=2)
    d.rectangle([cx, top, cx + 12, top + 250], fill=CORAL)
    f_chip = ImageFont.truetype(MONO_B, 22)
    spaced(d, (cx + 38, top + 52), "INJECTED LEVEL", f_chip, MUTED, 2)
    f_code = ImageFont.truetype(MONO_XB, 46)
    d.text((cx + 34, top + 132), "__proto__", font=f_code, fill=CORAL, anchor="ls")
    f_small = ImageFont.truetype(MONO_M, 22)
    spaced(d, (cx + 38, top + 200), "{ isAdmin: true }", f_small, MINT_SOFT, 1)

    out = ROOT / "thumbnail.png"
    img.save(out)
    img.resize((320, 180), Image.Resampling.LANCZOS).save(ROOT / "thumbnail_card320.png")
    print("wrote", out, img.size)


if __name__ == "__main__":
    main()
