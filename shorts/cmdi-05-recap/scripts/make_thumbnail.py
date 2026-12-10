#!/usr/bin/env python3
"""Synthesize the command-injection thumbnail: the video's own end card,
caption-free (the burned master carries a caption rail through that shot)."""
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path("/home/thinh/proj/youtube/command-injection")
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
    spaced(d, (mx + 26, my), "OS COMMAND INJECTION EXPLAINED", ImageFont.truetype(B, 26), MINT_SOFT, 5)
    d.line([(mx + 720, my - 9), (W - 320, my - 9)], fill=RULE, width=2)
    spaced(d, (W - 258, my), "SERIES / 02", ImageFont.truetype(M, 26), MUTED, 4)

    spaced(d, (mx, 300), "PORTSWIGGER · 5 LABS · BLIND CHANNELS", ImageFont.truetype(B, 28), DIM, 3)

    f_hero = ImageFont.truetype(XB, 148)
    d.text((mx, 462), "COMMAND", font=f_hero, fill=INK, anchor="ls")
    d.text((mx, 612), "INJECTION", font=f_hero, fill=INK, anchor="ls")
    w1 = d.textlength("COMMAND", font=f_hero)
    w2 = d.textlength("INJECTION", font=f_hero)
    seg = max(w1, w2) / 3
    uy = 646
    d.rectangle([mx, uy, mx + seg - 8, uy + 10], fill=CORAL)
    d.rectangle([mx + seg, uy, mx + 2 * seg - 8, uy + 10], fill=MINT)
    d.rectangle([mx + 2 * seg, uy, mx + max(w1, w2), uy + 10], fill=AMBER)

    spaced(d, (mx, 776), "YOUR PUNCTUATION IS AN ORDER", ImageFont.truetype(B, 36), MINT, 5)
    spaced(d, (mx, 842), "PORTSWIGGER WEB SECURITY ACADEMY · OS COMMAND INJECTION", ImageFont.truetype(M, 24), MUTED, 2)

    # right-hand state chip: the injected separator
    cx, top = W - 560, 428
    d.rectangle([cx, top, cx + 440, top + 250], fill=(17, 23, 19), outline=CORAL, width=2)
    d.rectangle([cx, top, cx + 12, top + 250], fill=CORAL)
    spaced(d, (cx + 38, top + 52), "USER INPUT", ImageFont.truetype(B, 22), MUTED, 2)
    f_code = ImageFont.truetype(XB, 62)
    d.text((cx + 34, top + 138), "29|whoami", font=f_code, fill=CORAL, anchor="ls")
    spaced(d, (cx + 38, top + 204), "->  peter-wiener", ImageFont.truetype(M, 22), MINT_SOFT, 1)

    out = ROOT / "thumbnail.png"
    img.save(out)
    img.resize((320, 180), Image.Resampling.LANCZOS).save(ROOT / "thumbnail_card320.png")
    print("wrote", out, img.size)


if __name__ == "__main__":
    main()
