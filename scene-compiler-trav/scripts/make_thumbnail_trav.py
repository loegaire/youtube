#!/usr/bin/env python3
"""Synthesize the Path Traversal title-card thumbnail (1920x1080, caption-free).

House style (SKILL.md step 9): flat canvas + faint column grid, masthead (mint
tick + tag left, `SERIES / NN` right, rule), kicker, one huge word with a
tri-colour underline, subtitle, muted topic line, plus a small recurring
Path-Walk chip. Text is path-traversal plan material only.
"""
import pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path("/home/thinh/proj/youtube/scene-compiler-trav")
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
    spaced(d, (mx + 26, my), "PATH TRAVERSAL EXPLAINED", ImageFont.truetype(B, 26), MINT_SOFT, 5)
    d.line([(mx + 610, my - 9), (W - 320, my - 9)], fill=RULE, width=2)
    spaced(d, (W - 258, my), "SERIES / 08", ImageFont.truetype(M, 26), MUTED, 4)

    spaced(d, (mx, 300), "PORTSWIGGER · SIX PATH TRAVERSAL LABS", ImageFont.truetype(B, 28), DIM, 3)

    f_hero = ImageFont.truetype(XB, 176)
    d.text((mx, 470), "TRAVERSAL", font=f_hero, fill=INK, anchor="ls")
    hero_w = d.textlength("TRAVERSAL", font=f_hero)
    seg = hero_w / 3
    uy = 520
    d.rectangle([mx, uy, mx + seg - 8, uy + 10], fill=CORAL)
    d.rectangle([mx + seg, uy, mx + 2 * seg - 8, uy + 10], fill=MINT)
    d.rectangle([mx + 2 * seg, uy, mx + hero_w, uy + 10], fill=AMBER)

    spaced(d, (mx, 660), "DOT-DOT-SLASH · ONE UNCHECKED JOIN · THE WHOLE DISK",
           ImageFont.truetype(B, 34), MINT, 3)
    spaced(d, (mx, 730), "CITRIX CVE-2019-19781 · APACHE 2.4.50 · /ETC/PASSWD · NORMALIZE FIRST",
           ImageFont.truetype(M, 22), MUTED, 2)

    # the recurring Path Walk chip
    cx, top = W - 640, 240
    d.rectangle([cx, top, cx + 500, top + 340], fill=(17, 23, 19), outline=CORAL, width=2)
    d.rectangle([cx, top, cx + 12, top + 340], fill=CORAL)
    spaced(d, (cx + 38, top + 50), "THE PATH WALK", ImageFont.truetype(B, 22), MUTED, 2)
    for i, (lbl, col) in enumerate([("1. base   /var/www/images", MINT_SOFT),
                                    ("2. join   base + filename", AMBER),
                                    ("3. input  ../../../etc/passwd", CORAL)]):
        d.text((cx + 36, top + 118 + i * 52), lbl, font=ImageFont.truetype(M, 20), fill=col, anchor="ls")
    d.text((cx + 36, top + 300), "ESCAPED ROOT", font=ImageFont.truetype(XB, 40), fill=CORAL, anchor="ls")

    out = ROOT / "output/thumbnail.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)
    print(out, img.size)


if __name__ == "__main__":
    main()
