#!/usr/bin/env python3
"""Synthesize the GraphQL title-card thumbnail (1920x1080, caption-free).

House style: flat canvas + faint column grid, masthead (mint tick + tag left,
`SERIES / 11` right, rule), kicker, one huge word with a tri-colour underline,
subtitle, muted topic line, plus the recurring GraphQL Request Path chip.
"""
import pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path("/home/thinh/proj/youtube/scene-compiler-graphql")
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
    spaced(d, (mx + 26, my), "GRAPHQL API EXPLAINED", ImageFont.truetype(B, 26), MINT_SOFT, 5)
    d.line([(mx + 590, my - 9), (W - 320, my - 9)], fill=RULE, width=2)
    spaced(d, (W - 258, my), "SERIES / 11", ImageFont.truetype(M, 26), MUTED, 4)

    spaced(d, (mx, 300), "PORTSWIGGER · FIVE GRAPHQL LABS", ImageFont.truetype(B, 28), DIM, 3)

    f_hero = ImageFont.truetype(XB, 176)
    d.text((mx, 470), "GRAPHQL", font=f_hero, fill=INK, anchor="ls")
    hero_w = d.textlength("GRAPHQL", font=f_hero)
    seg = hero_w / 3
    uy = 520
    d.rectangle([mx, uy, mx + seg - 8, uy + 10], fill=CORAL)
    d.rectangle([mx + seg, uy, mx + 2 * seg - 8, uy + 10], fill=MINT)
    d.rectangle([mx + 2 * seg, uy, mx + hero_w, uy + 10], fill=AMBER)

    spaced(d, (mx, 660), "ONE ENDPOINT · ONE SCHEMA · MANY OPERATIONS",
           ImageFont.truetype(B, 36), MINT, 4)
    spaced(d, (mx, 730), "INTROSPECTION · ALIASES · CSRF · RESOLVER ARGUMENTS",
           ImageFont.truetype(M, 24), MUTED, 2)

    # the recurring GraphQL Request Path chip
    cx, top = W - 700, 220
    d.rectangle([cx, top, cx + 560, top + 400], fill=(17, 23, 19), outline=AMBER, width=2)
    d.rectangle([cx, top, cx + 12, top + 400], fill=AMBER)
    spaced(d, (cx + 38, top + 48), "THE GRAPHQL REQUEST PATH", ImageFont.truetype(B, 22), MUTED, 2)
    chain = [("query + variables", MINT_SOFT), ("/graphql  one endpoint", AMBER),
             ("validate against schema", AMBER), ("resolver", MINT_SOFT), ("database", CORAL)]
    for i, (lbl, col) in enumerate(chain):
        y = top + 96 + i * 56
        d.rectangle([cx + 34, y - 22, cx + 520, y + 18], outline=col, width=1)
        d.text((cx + 46, y + 8), lbl, font=ImageFont.truetype(M, 22), fill=col, anchor="ls")
        if i < len(chain) - 1:
            d.line([(cx + 276, y + 18), (cx + 276, y + 34)], fill=MUTED, width=1)
    d.text((cx + 34, top + 372), "__schema · suggestions", font=ImageFont.truetype(XB, 32), fill=AMBER, anchor="ls")

    out = ROOT / "output/thumbnail.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)
    print(out, img.size)


if __name__ == "__main__":
    main()
