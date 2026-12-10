"""Find the blank cream label box on each jar photo (prints x0 y0 x1 y1)."""
import sys
import numpy as np
from PIL import Image

RAW = sys.argv[1]

# rough boxes (x0, y0, x1, y1) around each label, from eyeballing the photos
ROUGH = {
    "hero-desktop.png": (1080, 340, 1520, 650),
    "hero-mobile.png": (300, 900, 800, 1260),
    "cta-desktop.png": (205, 345, 640, 700),
    "cta-mobile.png": (255, 955, 715, 1330),
    "product-cow-500g.png": (310, 415, 950, 870),
    "product-cow-1kg.png": (330, 335, 945, 860),
    "product-buffalo-1kg.png": (330, 335, 945, 860),
    "product-cow-5kg.png": (235, 475, 1040, 920),
    "jar-cream-bg.png": (180, 380, 1060, 990),
}


def find(name):
    im = np.asarray(Image.open(f"{RAW}/{name}").convert("RGB")).astype(int)
    x0, y0, x1, y1 = ROUGH[name]
    sub = im[y0:y1, x0:x1]
    r, g, b = sub[..., 0], sub[..., 1], sub[..., 2]
    # cream paper: bright, low saturation, slightly warm (ghee is high-sat yellow)
    mask = (r > 150) & (g > 135) & (b > 95) & ((r - b) < 95) & (r >= g - 8)
    cols = np.where(mask.mean(axis=0) > 0.4)[0]
    rows = np.where(mask.mean(axis=1) > 0.4)[0]
    return (x0 + cols.min(), y0 + rows.min(), x0 + cols.max() + 1, y0 + rows.max() + 1)


if __name__ == "__main__":
    for n in ROUGH:
        print(n, *find(n))
