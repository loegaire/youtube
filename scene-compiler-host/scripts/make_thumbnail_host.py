#!/usr/bin/env python3
"""Synthesize the HTTP Host Header title-card thumbnail (1920x1080)."""
import pathlib
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path("/home/thinh/proj/youtube/scene-compiler-host")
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
    spaced(d, (mx + 26, my), "HTTP HOST HEADER EXPLAINED", ImageFont.truetype(B, 26), MINT_SOFT, 5)
    d.line([(mx + 760, my - 9), (W - 320, my - 9)], fill=RULE, width=2)
    spaced(d, (W - 258, my), "SERIES / 13", ImageFont.truetype(M, 26), MUTED, 4)

    spaced(d, (mx, 300), "PORTSWIGGER · SEVEN HOST HEADER LABS", ImageFont.truetype(B, 28), DIM, 3)

    f_hero = ImageFont.truetype(XB, 210)
    d.text((mx, 500), "HOST", font=f_hero, fill=INK, anchor="ls")
    hero_w = d.textlength("HOST", font=f_hero)
    seg = hero_w / 3
    uy = 552
    d.rectangle([mx, uy, mx + seg - 8, uy + 10], fill=CORAL)
    d.rectangle([mx + seg, uy, mx + 2 * seg - 8, uy + 10], fill=MINT)
    d.rectangle([mx + 2 * seg, uy, mx + hero_w, uy + 10], fill=AMBER)

    spaced(d, (mx, 700), "ONE HEADER · ANY DOMAIN · ACCOUNT TAKEOVER",
           ImageFont.truetype(B, 38), MINT, 4)
    spaced(d, (mx, 772), "PASSWORD RESET · CACHE POISONING · SSRF · AUTH BYPASS",
           ImageFont.truetype(M, 24), MUTED, 2)

    # the recurring Routing Stack chip
    cx, top = W - 760, 220
    d.rectangle([cx, top, cx + 610, top + 420], fill=(17, 23, 19), outline=AMBER, width=2)
    d.rectangle([cx, top, cx + 12, top + 420], fill=AMBER)
    spaced(d, (cx + 38, top + 44), "THE ROUTING STACK", ImageFont.truetype(B, 22), MUTED, 2)
    nodes = ["Browser", "Host: shop.example.com", "CDN cache", "Load balancer",
             "Back-end vhost", "Absolute URL"]
    for i, n in enumerate(nodes):
        y = top + 92 + i * 50
        col = CORAL if i == 1 else MINT_SOFT
        d.rectangle([cx + 34, y - 16, cx + 60, y + 10], outline=col, width=2)
        d.text((cx + 76, y), f"{i + 1}  {n}", font=ImageFont.truetype(M, 21), fill=col, anchor="ls")
    d.text((cx + 38, top + 396), "CLIENT-CONTROLLED", font=ImageFont.truetype(XB, 30), fill=CORAL, anchor="ls")

    out = ROOT / "output/thumbnail.png"
    out.parent.mkdir(parents=True, exist_ok=True)
    img.save(out)
    print(out, img.size)


if __name__ == "__main__":
    main()
