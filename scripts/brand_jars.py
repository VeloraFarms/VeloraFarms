"""
Put the final Farmly Farms labels on the 9 product jar photos (3 ghee x 3 sizes).

  python scripts/brand_jars.py

Reads the plain jar photos from design/raw-images/ and the flat wrap-around
labels from design/labels/, writes labelled copies to public/images/ (same file
names, so the catalogue does not change). The whole label is wrapped round the
jar like a real wrap label: front panel facing the camera, the story and details
panels turning away at the sides, so no cut edge shows. For 1 L and 5 L the
"NET QTY 500 ml" pill is rewritten. Each label gets a real QR code in its
"QR code" box, linking to that jar's product page on the live site. The flat,
print-ready label for each size is saved to design/labels/print/<slug>.png,
with its QR code as a vector file (qr-<slug>.svg) for the printer.
The Gir and Buffalo labels are first corrected by scripts/fix_labels.py.

The hero and CTA scene photos (SCENES) get the same label, wrapped over the
blank cream band their jar already has. Only those: python scripts/brand_jars.py --scenes

Needs: pip install segno numpy pillow
"""
import math
import sys
from pathlib import Path

import numpy as np
import segno
from PIL import Image, ImageDraw, ImageFilter, ImageFont

ROOT = Path(__file__).resolve().parent.parent
RAW = ROOT / "design" / "raw-images"
LABELS = ROOT / "design" / "labels"
OUT = ROOT / "public" / "images"
PRINT = LABELS / "print"
FONTS = Path(r"C:\Windows\Fonts")


def site_url():
    """NEXT_PUBLIC_SITE_URL from .env (the live domain), so the QR codes match the site."""
    env = ROOT / ".env"
    if env.exists():
        for line in env.read_text(encoding="utf-8").splitlines():
            if line.startswith("NEXT_PUBLIC_SITE_URL="):
                return line.split("=", 1)[1].strip().strip('"').rstrip("/")
    return "https://www.farmlyproducts.com"


# label file: the "QR code" box (x0, y0, x1, y1) and the ink for the code (the label's own dark colour)
QR = {
    "buffalo": ((1499, 455, 1621, 573), (16, 27, 38)),
    "gir-cow": ((1515, 437, 1639, 552), (86, 18, 22)),
    "a2-cow": ((1497, 457, 1632, 588), (24, 66, 36)),
}

# label file: (front panel box in the flat label, pill text box, pill fill sample point, font file)
PANELS = {
    "gir-cow": ((603, 4, 1463, 758), (905, 684, 1165, 716), (893, 700), "cambriab.ttf"),
    "buffalo": ((608, 4, 1452, 758), (905, 688, 1165, 720), (888, 704), "seguisb.ttf"),
    "a2-cow": ((610, 4, 1454, 758), (905, 684, 1165, 716), (893, 700), "cambriab.ttf"),
}
# photo: (label, net qty text, ghee body box x0, y0, x1, y1 measured with a hue mask).
# The product page slug is the file name with "-ghee-" read as "-bilona-ghee-".
JARS = {
    "buffalo-ghee-500ml.png": ("buffalo", None, (309, 464, 936, 971)),
    "buffalo-ghee-1l.png": ("buffalo", "NET QTY 1 L", (299, 249, 941, 1011)),
    "buffalo-ghee-5l.png": ("buffalo", "NET QTY 5 L", (234, 316, 1020, 1075)),
    "a2-cow-ghee-500ml.png": ("a2-cow", None, (306, 468, 937, 981)),  # ghee reaches the shoulder: box starts where the glass is straight
    "a2-cow-ghee-1l.png": ("a2-cow", "NET QTY 1 L", (297, 248, 944, 1013)),
    "a2-cow-ghee-5l.png": ("a2-cow", "NET QTY 5 L", (233, 300, 1020, 1079)),
    "a2-gir-cow-ghee-500ml.png": ("gir-cow", None, (310, 536, 909, 996)),
    "a2-gir-cow-ghee-1l.png": ("gir-cow", "NET QTY 1 L", (297, 277, 938, 975)),
    "a2-gir-cow-ghee-5l.png": ("gir-cow", "NET QTY 5 L", (237, 338, 1014, 1053)),
}
# Scene photos (hero, CTA, about) whose jar already wears a blank cream label: the new label is
# wrapped over that blank band. photo: (label, net qty text, product slug, blank band x0, y0, x1, y1
# measured on the raw photo, tilt as a share of the radius: how much the band's edges rise at the sides).
SCENES = {
    "hero-desktop.png": ("a2-cow", None, "a2-cow-bilona-ghee-500ml", (1109, 376, 1492, 622), 0.1),
    "hero-mobile.png": ("a2-cow", None, "a2-cow-bilona-ghee-500ml", (327, 941, 775, 1230), 0.1),
    "cta-desktop.png": ("a2-cow", "NET QTY 1 L", "a2-cow-bilona-ghee-1l", (234, 383, 613, 673), 0.1),
    "cta-mobile.png": ("a2-cow", "NET QTY 1 L", "a2-cow-bilona-ghee-1l", (285, 995, 689, 1300), 0.1),
    # open jar, no label in the photo: the box is the glass's straight part where a label would sit.
    # Seen more from above than the others, so the band's edges rise more at the sides.
    "ghee-jar-spoon.png": ("a2-cow", None, "a2-cow-bilona-ghee-500ml", (445, 485, 1068, 885), 0.26),
}
# Things in front of the jar in a scene photo: these boxes are copied back from the raw photo.
IN_FRONT = {
    "ghee-jar-spoon.png": [(1069, 400, 1160, 660)],  # the lid leaning on the jar's right side
}
SS = 3  # supersample the warp


def draw_qr(flat, label, url):
    """A real QR code in the label's "QR code" box: same box, the old words replaced by the code."""
    (x0, y0, x1, y1), ink = QR[label]
    a = np.asarray(flat).astype(int)
    paper = tuple(int(v) for v in np.median(a[y0 + 4 : y0 + 10, x0 + 6 : x1 - 6].reshape(-1, 3), axis=0))
    d = ImageDraw.Draw(flat)
    d.rectangle((x0 + 3, y0 + 3, x1 - 3, y1 - 3), fill=paper)
    qr = make_qr(url)
    n = qr.symbol_size(border=0)[0]
    side = min(x1 - x0, y1 - y0) - 20  # a light margin inside the box is the quiet zone
    big = 12  # draw sharp, then scale to the box
    code = Image.new("RGB", (n * big, n * big), paper)
    cd = ImageDraw.Draw(code)
    for r, row in enumerate(qr.matrix):
        for c, dark in enumerate(row):
            if dark:
                cd.rectangle((c * big, r * big, (c + 1) * big - 1, (r + 1) * big - 1), fill=ink)
    code = code.resize((side, side), Image.LANCZOS)
    flat.paste(code, (round((x0 + x1 - side) / 2), round((y0 + y1 - side) / 2)))
    return qr, ink


def make_qr(url):
    return segno.make(url, error="m", micro=False)


def label_art(label, qty, url):
    """The flat label with its NET QTY and QR code set, and the x of its front panel's centre."""
    flat = Image.open(LABELS / f"{label}.png").convert("RGB")
    box, text_box, sample, font_file = PANELS[label]
    if qty:
        a = np.asarray(flat).astype(int)
        x0, y0, x1, y1 = text_box
        fill = tuple(int(v) for v in np.median(a[sample[1] - 3 : sample[1] + 4, sample[0] - 3 : sample[0] + 4].reshape(-1, 3), axis=0))
        # text colour: the brightest pixels of the old text
        region = a[y0:y1, x0:x1].reshape(-1, 3)
        lum = region.sum(1)
        ink = tuple(int(v) for v in np.median(region[lum >= np.percentile(lum, 97)], axis=0))
        # size the font so the old text would have filled the box, then centre the new text
        ref = "NET QTY 500 ml"
        size = 10
        while ImageFont.truetype(str(FONTS / font_file), size + 1).getbbox(ref)[2] <= (x1 - x0) - 4:
            size += 1
        font = ImageFont.truetype(str(FONTS / font_file), size)
        d = ImageDraw.Draw(flat)
        d.rectangle((x0 - 6, y0 - 4, x1 + 6, y1 + 4), fill=fill)
        cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
        d.text((cx, cy), qty, font=font, fill=ink, anchor="mm")
    draw_qr(flat, label, url)
    return flat, (box[0] + box[2]) / 2


def blur(a, radius):
    """Gaussian blur of a 0..1 float array (2-D). 8-bit precision is enough for light and shadow."""
    im = Image.fromarray((np.clip(a, 0, 1) * 255).round().astype(np.uint8), "L")
    return np.asarray(im.filter(ImageFilter.GaussianBlur(radius))).astype(np.float32) / 255.0


def wrap_on_jar(photo, art, body, seed=0, band=None):
    """body: the ghee body box (label placed and sized from it).
    band: (x0, y0, x1, y1, tilt share) of a blank label already on the jar; the label covers it exactly."""
    flat, front_x = art
    aspect = flat.width / flat.height
    if band:
        lx0, ly0, lx1, ly1, tilt_share = band
        cx = (lx0 + lx1) / 2
        R = (lx1 - lx0) / 2 + 2  # just past the paper's edge so no cream shows
        hb = (ly1 - ly0) + 6  # 3 px over the blank band at top and bottom
        top = ly0 - 3
        tilt = tilt_share * R
    else:
        bx0, by0, bx1, by1 = body
        bw, bh = bx1 - bx0, by1 - by0
        cx, cy = (bx0 + bx1) / 2, (by0 + by1) / 2
        R = bw / 2 + 6  # out to the glass, a little past the ghee
        # band height: tall enough that the label reaches round past the sides (half the jar and a bit), at most 80% of the body
        hb = min(max(0.6 * bh, math.pi * R * 1.08 / aspect), 0.8 * bh)
        tilt = 0.15 * R  # top and bottom edges curve like the lid: the jar is seen a little from above
        top = cy - hb / 2 + 0.03 * bh
    k = flat.width / (hb * aspect)  # label pixels per pixel of arc on the jar
    left = min(math.pi / 2, front_x / k / R)
    right = min(math.pi / 2, (flat.width - front_x) / k / R)

    M = 14  # room around the label for its shadow
    ox0, ox1 = int(math.floor(cx - R)) - M, int(math.ceil(cx + R)) + M
    oy0, oy1 = int(math.floor(top - tilt)) - M, int(math.ceil(top + hb)) + M
    W, H = ox1 - ox0, oy1 - oy0

    # sample grid (supersampled) in photo coordinates
    xs = np.linspace(ox0, ox1, W * SS, endpoint=False) + 0.5 / SS
    ys = np.linspace(oy0, oy1, H * SS, endpoint=False) + 0.5 / SS
    X, Y = np.meshgrid(xs, ys)
    u = (X - cx) / R
    phi = np.arcsin(np.clip(u, -1, 1))
    ax = front_x + phi * R * k
    ay = (Y - top + tilt * (1 - np.cos(phi))) / hb * flat.height
    inside = (np.abs(u) < 0.995) & (phi >= -left) & (phi <= right) & (ay >= 0) & (ay <= flat.height - 1)

    src = np.asarray(flat).astype(np.float32) / 255.0
    # the sides squeeze many label pixels into one: soften the label first so they do not shimmer
    src_soft = np.asarray(flat.filter(ImageFilter.GaussianBlur(2.5))).astype(np.float32) / 255.0
    axc = np.clip(ax, 0, flat.width - 1.001)
    ayc = np.clip(ay, 0, flat.height - 1.001)
    x0i, y0i = np.floor(axc).astype(int), np.floor(ayc).astype(int)
    fx, fy = (axc - x0i)[..., None], (ayc - y0i)[..., None]

    def sample(img):
        return (
            img[y0i, x0i] * (1 - fx) * (1 - fy)
            + img[y0i, x0i + 1] * fx * (1 - fy)
            + img[y0i + 1, x0i] * (1 - fx) * fy
            + img[y0i + 1, x0i + 1] * fx * fy
        )

    squeeze = np.clip((np.abs(phi) - 0.9) / 0.5, 0, 1)[..., None]
    c = sample(src) * (1 - squeeze) + sample(src_soft) * squeeze
    # where the jar turns away the label gets darker
    shade = (0.45 + 0.55 * np.cos(phi) ** 0.6)[..., None]
    rgba = np.dstack([c * shade, inside.astype(np.float32)])
    lab = Image.fromarray((rgba * 255).round().astype(np.uint8), "RGBA").resize((W, H), Image.LANCZOS)
    lab = np.asarray(lab).astype(np.float32) / 255.0
    c, A = lab[..., :3], lab[..., 3]
    # laminated sheen: a soft band on the left where the glass catches the light, a thin one on the right
    sheen = 0.2 * np.exp(-(((phi + 0.62) / 0.2) ** 2)) + 0.08 * np.exp(-(((phi - 0.95) / 0.06) ** 2))
    sheen = Image.fromarray((sheen * 255).round().astype(np.uint8), "L").resize((W, H), Image.LANCZOS)
    sheen = np.asarray(sheen).astype(np.float32) / 255.0

    P = np.asarray(photo).astype(np.float32)[oy0:oy1, ox0:ox1] / 255.0
    lum = P @ np.array([0.299, 0.587, 0.114], np.float32)

    # 1. the photo's own light: broad brighter and darker areas carry onto the label
    broad = blur(lum, 40)
    light = np.clip((broad / max(np.median(broad), 1e-3)) ** 0.45, 0.85, 1.1)[..., None]
    # 2. matte print: inks never reach pure black, colours sit a little warm like the photo
    c = c * 0.93 + 0.035
    c = c * light * np.array([1.0, 0.975, 0.94], np.float32)
    # 3. glass reflections pass over the label: the photo's long bright streaks, not the ghee's grain
    streak = blur(lum, 3) - blur(lum, 30)
    spec = np.clip((streak - 0.03) / 0.18, 0, 1) ** 1.3
    spec = np.maximum(blur(spec, 2.5) * 0.7, sheen)
    c = 1 - (1 - c) * (1 - spec[..., None])
    # 4. paper edge: a thin darker rim just inside the top and bottom cut
    inner = blur(A, 2.2)
    rim = np.clip((1 - inner) * 2.2, 0, 1) * A
    c = c * (1 - 0.35 * rim[..., None])
    # 5. grain, so the label is not cleaner than the photo
    rng = np.random.default_rng(seed)
    c = c + rng.normal(0, 0.012, c.shape[:2]).astype(np.float32)[..., None]
    c = np.clip(c, 0, 1)

    # soft contact shadow on the glass, a little below the label
    shifted = np.zeros_like(A)
    shifted[3:, :] = A[:-3, :]
    shadow = blur(shifted, 5) * 0.3 * (1 - A)
    base = P * (1 - shadow[..., None])

    a = blur(A, 0.7)[..., None]
    out = base * (1 - a) + c * a
    res = np.asarray(photo).astype(np.float32) / 255.0
    res[oy0:oy1, ox0:ox1] = out
    # match the photo's softness
    img = Image.fromarray((np.clip(res, 0, 1) * 255).round().astype(np.uint8), "RGB")
    soft = img.crop((ox0, oy0, ox1, oy1)).filter(ImageFilter.GaussianBlur(0.45))
    img.paste(soft, (ox0, oy0))
    return img


def brand_scenes(site):
    for file, (label, qty, slug, box, tilt) in SCENES.items():
        art = label_art(label, qty, f"{site}/products/{slug}")
        photo = Image.open(RAW / file).convert("RGB")
        img = wrap_on_jar(photo, art, None, seed=len(file), band=(*box, tilt))
        for keep in IN_FRONT.get(file, []):
            img.paste(photo.crop(keep), keep[:2])
        img.save(OUT / file, optimize=True)
        print("labelled", file, "->", f"{site}/products/{slug}")


def main():
    site = site_url()
    brand_scenes(site)
    if "--scenes" in sys.argv:
        return
    PRINT.mkdir(exist_ok=True)
    for file, (label, qty, body) in JARS.items():
        slug = file.removesuffix(".png").replace("-ghee-", "-bilona-ghee-")
        art = label_art(label, qty, f"{site}/products/{slug}")
        art[0].save(PRINT / f"{slug}.png", optimize=True)
        # the same code as a vector file for the printer, in the label's ink
        ink = "#%02x%02x%02x" % QR[label][1]
        make_qr(f"{site}/products/{slug}").save(PRINT / f"qr-{slug}.svg", scale=10, border=4, dark=ink, light=None)
        photo = Image.open(RAW / file).convert("RGB")
        wrap_on_jar(photo, art, body, seed=len(file)).save(OUT / file, optimize=True)
        print("labelled", file, "->", f"{site}/products/{slug}")


if __name__ == "__main__":
    main()
