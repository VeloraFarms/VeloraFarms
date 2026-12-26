"""
Build the website logo files from the master artwork design/logo/farmly-logo.jpg.

  python scripts/make_logo.py

Writes public/images/logo.png (transparent, trimmed) and the browser icons
app/favicon.ico, app/icon.png, app/apple-icon.png (the cow's head: the full logo
is unreadable at 16 px). Needs: pip install numpy pillow
"""
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
CREAM = (253, 250, 243)  # --color-cream-50
HEAD = (424, 104, 704, 384)  # square round the cow's head in the master

src = Image.open(ROOT / "design" / "logo" / "farmly-logo.jpg").convert("RGB")
a = np.asarray(src).astype(np.float32)
paper = np.median(a[:40].reshape(-1, 3), axis=0)
dist = np.abs(a - paper).max(axis=2)

# The paper: flood from the page's corner, so white inside the artwork (ribbon text, milk drop) stays.
near = Image.fromarray(np.where(dist < 16, 255, 0).astype(np.uint8), "L").copy()
ImageDraw.floodfill(near, (0, 0), 128)
bg = np.asarray(near) == 128

# Next to the paper, edge pixels are a mix of ink and paper: make them part-transparent and take the paper out.
band = np.asarray(Image.fromarray((bg * 255).astype(np.uint8), "L").filter(ImageFilter.MaxFilter(5))) > 0
alpha = np.where(band, np.clip((dist - 6) / 90, 0, 1), 1.0)
alpha[bg & (dist < 8)] = 0
rgb = np.clip((a - paper * (1 - alpha[..., None])) / np.maximum(alpha, 0.05)[..., None], 0, 255)
logo = Image.fromarray(np.dstack([rgb, alpha * 255]).round().astype(np.uint8), "RGBA")
box = logo.getchannel("A").point(lambda v: 255 if v > 40 else 0).getbbox()
logo = logo.crop(box)
logo.save(ROOT / "public" / "images" / "logo.png", optimize=True)

head = Image.new("RGB", (HEAD[2] - HEAD[0],) * 2, CREAM)
cut = Image.open(ROOT / "public" / "images" / "logo.png")
head.paste(cut, (box[0] - HEAD[0], box[1] - HEAD[1]), cut)
head = head.resize((512, 512), Image.LANCZOS)
mask = Image.new("L", (2048, 2048), 0)
ImageDraw.Draw(mask).rounded_rectangle((0, 0, 2047, 2047), 448, fill=255)
tile = head.convert("RGBA")
tile.putalpha(mask.resize((512, 512), Image.LANCZOS))
tile.resize((256, 256), Image.LANCZOS).save(ROOT / "app" / "icon.png", optimize=True)
tile.save(ROOT / "app" / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
head.resize((180, 180), Image.LANCZOS).save(ROOT / "app" / "apple-icon.png", optimize=True)
print("logo", logo.size, "box", box)
