#!/usr/bin/env python3
"""Synthesize the flat house-style title-card thumbnail (no captions, 1920x1080).

The project's shot 0 is a browser cold open, so there is no built title card to
extract from the master; this draws one in the same visual system: faint column
grid, masthead (mint tick + tag / SERIES 01), kicker, one huge word with a
tri-colour underline, subtitle and muted topic line.
"""
import pathlib

from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
W, H = 1920, 1080
CANVAS = (10, 13, 11)
PANEL = (17, 23, 19)
RULE = (38, 51, 43)
MINT = (140, 203, 154)
MINT_SOFT = (179, 216, 194)
AMBER = (216, 190, 115)
CORAL = (240, 120, 110)
INK = (241, 243, 238)
MUTED = (158, 168, 160)
DIM = (115, 128, 120)

FONT_DIR = "/usr/share/fonts"
MONO_XB = f"{FONT_DIR}/JetBrainsMonoNerdFontMono-ExtraBold.ttf"
MONO_B = f"{FONT_DIR}/JetBrainsMonoNerdFontMono-Bold.ttf"
MONO_M = f"{FONT_DIR}/JetBrainsMonoNerdFontMono-Medium.ttf"


def font(path, size):
    return ImageFont.truetype(path, size)


def spaced(draw, xy, text, fnt, fill, tracking=0):
    """Per-character advance so letter-spacing works with PIL."""
    x, y = xy
    for ch in text:
        draw.text((x, y), ch, font=fnt, fill=fill, anchor="ls")
        x += draw.textlength(ch, font=fnt) + tracking
    return x


def vcenter(draw, text, fnt, cy):
    """Baseline that visually centres `text` on cy (ascent-corrected)."""
    ascent, descent = fnt.getmetrics()
    bbox = draw.textbbox((0, 0), text, font=fnt, anchor="ls")
    return cy + ascent - (bbox[1] + bbox[3]) / 2


def main() -> None:
    img = Image.new("RGB", (W, H), CANVAS)
    d = ImageDraw.Draw(img)

    # faint column grid
    for x in range(0, W, 160):
        d.line([(x, 0), (x, H)], fill=(16, 21, 18), width=1)
    for y in [140, 340, 760, 940]:
        d.line([(0, y), (W, y)], fill=(15, 19, 17), width=1)

    # ---- masthead --------------------------------------------------------
    mx, my = 120, 96
    d.rectangle([mx, my - 22, mx + 8, my + 22], fill=MINT)
    tx = mx + 26
    f_tag = font(MONO_B, 26)
    for ch in "AUTHENTICATION EXPLAINED":
        d.text((tx, my), ch, font=f_tag, fill=MINT_SOFT, anchor="ls")
        tx += d.textlength(ch, font=f_tag) + 5
    d.line([(mx + 520, my - 9), (W - 320, my - 9)], fill=RULE, width=2)
    f_idx = font(MONO_M, 26)
    for ch in "SERIES / 01":
        d.text((W - 258, my), ch, font=f_idx, fill=MUTED, anchor="ls")
        break
    spaced(d, (W - 258, my), "SERIES / 01", f_idx, MUTED, 4)

    # ---- kicker ----------------------------------------------------------
    f_kick = font(MONO_B, 28)
    spaced(d, (mx, 300), "PORTSWIGGER \u00b7 14 AUTHENTICATION LABS", f_kick, DIM, 3)

    # ---- hero word (explicit baselines: PIL anchor "ls" is predictable) ---
    hero = "BROKEN AUTH"
    f_hero = font(MONO_XB, 170)
    hero_base = 566
    d.text((mx, hero_base), hero, font=f_hero, fill=INK, anchor="ls")
    hero_w = d.textlength(hero, font=f_hero)
    assert hero_w < W - mx - 560, f"hero word {hero_w:.0f}px overruns the chip column"

    # tri-colour underline directly under the hero
    uy = hero_base + 26
    seg = hero_w / 3
    d.rectangle([mx, uy, mx + seg - 8, uy + 10], fill=CORAL)
    d.rectangle([mx + seg, uy, mx + 2 * seg - 8, uy + 10], fill=MINT)
    d.rectangle([mx + 2 * seg, uy, mx + hero_w, uy + 10], fill=AMBER)

    # ---- subtitle + topic line ------------------------------------------
    f_sub = font(MONO_B, 36)
    d.text((mx, 720), "One broken link ends the whole login chain.", font=f_sub, fill=INK, anchor="ls")
    f_topic = font(MONO_M, 28)
    spaced(d, (mx, 786), "ENUMERATION \u00b7 2FA \u00b7 RESET POISONING \u00b7 LOCKOUTS", f_topic, MUTED, 2)

    # ---- right-hand state chip ------------------------------------------
    cx, top = W - 470, 300
    d.rectangle([cx, top, cx + 350, top + 270], fill=PANEL, outline=CORAL, width=2)
    d.rectangle([cx, top, cx + 10, top + 270], fill=CORAL)
    f_chip = font(MONO_B, 24)
    spaced(d, (cx + 34, top + 56), "NO CODE CRACKED", f_chip, MUTED, 2)
    f_big = font(MONO_XB, 84)
    d.text((cx + 30, top + 170), "302", font=f_big, fill=CORAL, anchor="ls")
    f_small = font(MONO_M, 22)
    spaced(d, (cx + 34, top + 228), "SESSION ISSUED", f_small, MINT_SOFT, 2)

    out = ROOT / "thumbnail.png"
    img.save(out)
    card = img.resize((320, 180), Image.Resampling.LANCZOS)
    card.save(ROOT / "thumbnail_card320.png")
    print("wrote", out, img.size)
    assert d.textlength(hero, font=f_hero) < W - mx - 560, "hero word overruns"


if __name__ == "__main__":
    main()
