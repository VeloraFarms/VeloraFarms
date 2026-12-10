"""
Print the Velora Farms label onto the blank labels of the AI jar photos.

  python scripts/label_jars.py

Reads originals from design/raw-images/, writes labelled copies to
public/images/ (same file names, so the page code does not change).
Label artwork: scripts/jar-label.html, rendered with headless Chrome.
The art is wrapped around the jar (cylinder warp) and multiplied onto the
paper so the photo's own light and shadow stay on the label.
"""
import math
import os
import subprocess
import sys
import tempfile
import urllib.parse
from pathlib import Path

import numpy as np
from PIL import Image, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "design" / "raw-images"
OUT = ROOT / "public" / "images"
TEMPLATE = ROOT / "scripts" / "jar-label.html"
CHROME = os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
SCALE = 3  # render art at 3x, then downsample (crisper text)

COW = "A2 DESI COW GHEE"
# file: (label box x0, y0, x1, y1 from scripts/find_labels.py, name, weight, animal)
JARS = {
    "hero-desktop.png": ((1109, 376, 1492, 622), COW, "500 g", "cow"),
    "hero-mobile.png": ((327, 941, 772, 1230), COW, "500 g", "cow"),
    "cta-desktop.png": ((234, 384, 588, 672), COW, "1 kg", "cow"),
    "cta-mobile.png": ((285, 995, 663, 1299), COW, "1 kg", "cow"),
    "product-cow-500g.png": ((340, 458, 922, 834), COW, "500 g", "cow"),
    "product-cow-1kg.png": ((359, 382, 917, 825), COW, "1 kg", "cow"),
    "product-buffalo-1kg.png": ((359, 381, 917, 827), "PURE BUFFALO GHEE", "1 kg", "buffalo"),
    "product-cow-5kg.png": ((267, 535, 1010, 886), COW, "5 kg", "cow"),
}


def render_art(w, h, name, weight, animal, tmp):
    qs = urllib.parse.urlencode({"name": name, "weight": weight, "animal": animal})
    url = TEMPLATE.as_uri() + "?" + qs
    out = Path(tmp) / f"art-{w}x{h}-{abs(hash(qs))}.png"
    subprocess.run(
        [
            CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
            f"--user-data-dir={Path(tmp) / 'chrome'}",
            "--default-background-color=00000000",
            f"--window-size={w},{h}", "--virtual-time-budget=10000",
            f"--screenshot={out}", url,
        ],
        check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL,
    )
    art = Image.open(out).convert("RGBA")
    if art.size != (w, h):  # headless Chrome may clamp tiny windows
        art = art.crop((0, 0, w, h))
    return np.asarray(art).astype(np.float32) / 255.0


def cylinder_warp(art, theta_max=math.radians(62)):
    """Flat art -> as seen printed on a cylinder, viewed from the front."""
    h, w = art.shape[:2]
    u = np.linspace(-1, 1, w)
    t = np.arcsin(u * math.sin(theta_max)) / theta_max  # art coordinate in [-1, 1]
    x = (t + 1) / 2 * (w - 1)
    x0 = np.floor(x).astype(int)
    x1 = np.clip(x0 + 1, 0, w - 1)
    f = (x - x0)[None, :, None]
    warped = art[:, x0] * (1 - f) + art[:, x1] * f
    # ink fades a little where the jar turns away
    shade = np.clip(np.cos(np.arcsin(u * math.sin(theta_max))) ** 0.35, 0, 1)
    warped[..., 3] *= shade[None, :]
    return warped


def main():
    if not Path(CHROME).exists():
        sys.exit(f"Chrome not found at {CHROME} (set CHROME env var)")
    with tempfile.TemporaryDirectory() as tmp:
        for file, ((x0, y0, x1, y1), name, weight, animal) in JARS.items():
            bw, bh = x1 - x0, y1 - y0
            art = render_art(bw * SCALE, bh * SCALE, name, weight, animal, tmp)
            art = cylinder_warp(art)
            art_img = Image.fromarray((art * 255).round().astype(np.uint8), "RGBA")
            art_img = art_img.resize((bw, bh), Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.35))
            a = np.asarray(art_img).astype(np.float32) / 255.0

            photo = Image.open(RAW / file).convert("RGB")
            px = np.asarray(photo).astype(np.float32) / 255.0
            region = px[y0:y1, x0:x1]
            ink, alpha = a[..., :3], a[..., 3:4]
            # multiply blend: paper texture and lighting show through the ink
            px[y0:y1, x0:x1] = region * (1 - alpha) + region * ink * alpha
            Image.fromarray((px * 255).round().astype(np.uint8), "RGB").save(OUT / file, optimize=True)
            print("labelled", file)


if __name__ == "__main__":
    main()
