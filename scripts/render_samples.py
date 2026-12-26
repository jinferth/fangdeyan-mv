import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path
from PIL import Image

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
SAMPLES_DIR = Path(r"C:\Users\董帅\.gemini\antigravity\scratch\fangdeyan-mv\style_samples")

def render_one(stem: str):
    html_path = SAMPLES_DIR / f"{stem}.html"
    dst_png = SAMPLES_DIR / f"{stem}.png"
    with tempfile.TemporaryDirectory() as td:
        tmp_png = os.path.join(td, f"{stem}.png")
        url = html_path.as_uri()
        cmd = [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            "--window-size=1920,1080",
            "--force-device-scale-factor=1",
            "--hide-scrollbars",
            "--virtual-time-budget=2000",
            f"--screenshot={tmp_png}",
            url,
        ]
        r = subprocess.run(cmd, capture_output=True, text=True, timeout=60)
        if not os.path.exists(tmp_png):
            print(f"[ERROR] {stem}: screenshot not created (rc={r.returncode})")
            print(r.stderr[:500])
            sys.exit(1)
        shutil.copyfile(tmp_png, dst_png)
    im = Image.open(dst_png)
    cols = im.getcolors(maxcolors=256)
    col_str = str(len(cols)) if cols else ">256"
    print(f"[OK] {dst_png.name}: size={im.size}, unique_colors={col_str}")

if __name__ == "__main__":
    targets = sys.argv[1:] if len(sys.argv) > 1 else ["style1_pixel", "style2_collage", "style3_crayon"]
    for t in targets:
        render_one(t)
