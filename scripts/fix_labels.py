"""
Fix the text the ChatGPT label artwork got wrong.

A2 Gir Cow, story panel:
  - tagline "Ghar jaisa, desi swaad." (the A2 Cow line) -> "Gir ki shaan, bilona ki pehchaan."
  - "raised in the Gir region of Gujarat" -> our farm in Kemthal, Aligarh
  - "FAMILY FARM · GIR, GUJARAT" -> "FAMILY FARM · KEMTHAL, ALIGARH"
Buffalo, details panel:
  - BEST FOR (the A2 Cow uses) -> "Halwa, laddoos, parathas and deep-flavoured cooking."

  python scripts/fix_labels.py

Reads design/labels/<name>-original.png, writes design/labels/<name>.png.
Then run scripts/brand_jars.py to put them on the jar photos.
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
LABELS = ROOT / "design" / "labels"
FONTS = Path(r"C:\Windows\Fonts")
CREAM = (250, 233, 200)
GOLD = (232, 178, 70)

PARAGRAPH = (
    "Made from the A2 milk of pure Gir cows raised on our family farm in Kemthal, Aligarh, "
    "using the traditional bilona method. Rich, golden and full of natural goodness, "
    "just like the ghee made in Indian homes for generations."
)


def erase(a, box):
    """Paint the light text and lines in a box with the maroon around them (keeps the paper's shading)."""
    x0, y0, x1, y1 = box
    region = a[y0:y1, x0:x1]
    lum = region.mean(2)
    mask = (lum > 95).astype(np.float32)
    mask = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).filter(ImageFilter.MaxFilter(7))) / 255.0
    keep = 1 - mask
    num = np.dstack([np.asarray(Image.fromarray((region[..., i] * keep).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))) for i in range(3)]).astype(np.float32)
    den = np.asarray(Image.fromarray((keep * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(18))).astype(np.float32)[..., None] / 255.0
    bg = num / np.maximum(den, 1e-3)
    out = region * keep[..., None] + bg * mask[..., None]
    a[y0:y1, x0:x1] = out


def fit(text, file, max_w, start):
    size = start
    while size > 8 and ImageFont.truetype(str(FONTS / file), size).getlength(text) > max_w:
        size -= 1
    return ImageFont.truetype(str(FONTS / file), size)


def wrap(text, font, max_w):
    lines, line = [], ""
    for word in text.split():
        trial = f"{line} {word}".strip()
        if font.getlength(trial) <= max_w:
            line = trial
        else:
            lines.append(line)
            line = word
    return lines + [line]


def spaced(d, cx, y, text, font, track, fill):
    """Centred text with letter spacing (track px between letters)."""
    widths = [font.getlength(ch) for ch in text]
    total = sum(widths) + track * (len(text) - 1)
    x = cx - total / 2
    for ch, w in zip(text, widths):
        d.text((x, y), ch, font=font, fill=fill, anchor="lm")
        x += w + track
    return total


def fix_gir():
    a = np.asarray(Image.open(LABELS / "gir-cow-original.png").convert("RGB")).astype(np.float32)
    cx = 333  # centre of the story panel
    erase(a, (70, 92, 590, 156))  # tagline
    erase(a, (80, 184, 580, 332))  # paragraph
    erase(a, (80, 678, 585, 720))  # bottom line with its dashes
    img = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)

    tag = "Gir ki shaan, bilona ki pehchaan."
    d.text((cx, 124), tag, font=fit(tag, "georgiab.ttf", 470, 40), fill=CREAM, anchor="mm")

    for size in range(22, 15, -1):
        font = ImageFont.truetype(str(FONTS / "segoeuii.ttf"), size)
        lines = wrap(PARAGRAPH, font, 445)
        lh = round(size * 1.3)
        if len(lines) * lh <= 140:
            break
    y = 258 - (len(lines) - 1) * lh / 2
    for line in lines:
        d.text((cx, y), line, font=font, fill=CREAM, anchor="mm")
        y += lh

    foot = "FAMILY FARM · KEMTHAL, ALIGARH"
    font = ImageFont.truetype(str(FONTS / "seguisb.ttf"), 20)
    track = 2.2
    while sum(font.getlength(c) for c in foot) + track * (len(foot) - 1) > 380:
        font = ImageFont.truetype(str(FONTS / "seguisb.ttf"), font.size - 1)
    total = spaced(d, cx, 698, foot, font, track, CREAM)
    for side in (-1, 1):
        x_in = cx + side * (total / 2 + 14)
        d.line((x_in, 698, x_in + side * 42, 698), fill=GOLD, width=2)

    img.save(LABELS / "gir-cow.png", optimize=True)
    print("wrote gir-cow.png")


def fix_buffalo():
    a = np.asarray(Image.open(LABELS / "buffalo-original.png").convert("RGB")).astype(np.float32)
    erase(a, (1490, 163, 2002, 224))  # BEST FOR text (keeps the heading and its rule)
    img = Image.fromarray(a.clip(0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    font = ImageFont.truetype(str(FONTS / "seguisb.ttf"), 22)
    lines = wrap("Halwa, laddoos, parathas and deep-flavoured cooking.", font, 476)
    for i, line in enumerate(lines):
        d.text((1499, 179 + i * 26), line, font=font, fill=(246, 236, 220), anchor="lm")
    img.save(LABELS / "buffalo.png", optimize=True)
    print("wrote buffalo.png")


def main():
    fix_gir()
    fix_buffalo()


if __name__ == "__main__":
    main()
