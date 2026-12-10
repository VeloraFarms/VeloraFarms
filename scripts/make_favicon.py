"""Render scripts/favicon.html and write app/favicon.ico, app/icon.png, app/apple-icon.png."""
import os, subprocess, tempfile
from pathlib import Path
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
CHROME = os.environ.get("CHROME", r"C:\Program Files\Google\Chrome\Application\chrome.exe")
html = (ROOT / "scripts" / "favicon.html").as_uri()

def shot(query: str, out: Path):
    with tempfile.TemporaryDirectory() as prof:
        subprocess.run([CHROME, "--headless=new", "--disable-gpu", "--hide-scrollbars",
                        f"--user-data-dir={prof}", "--window-size=512,512",
                        "--default-background-color=00000000", "--virtual-time-budget=6000",
                        f"--screenshot={out}", html + query], check=True, capture_output=True)

tmp = Path(tempfile.mkdtemp())
shot("", tmp / "round.png")
shot("?bg=full", tmp / "full.png")
round_ = Image.open(tmp / "round.png").convert("RGBA")
full = Image.open(tmp / "full.png").convert("RGB")

round_.save(ROOT / "app" / "icon.png")
full.resize((180, 180), Image.LANCZOS).save(ROOT / "app" / "apple-icon.png")
round_.save(ROOT / "app" / "favicon.ico", sizes=[(16, 16), (32, 32), (48, 48), (64, 64)])
print("ok", round_.size)
