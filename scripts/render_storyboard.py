import os
import shutil
import subprocess
import tempfile
from pathlib import Path

CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
PROJ = Path(r"C:\Users\董帅\.gemini\antigravity\scratch\fangdeyan-mv")
ART = Path(r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80")
HTML = PROJ / "storyboard_sheet.html"

def render(url, w, h, out_proj, out_art, budget=12000):
    with tempfile.TemporaryDirectory() as td:
        tmp_png = os.path.join(td, "out.png")
        cmd = [
            CHROME,
            "--headless=new",
            "--disable-gpu",
            f"--window-size={w},{h}",
            "--force-device-scale-factor=1",
            "--hide-scrollbars",
            f"--virtual-time-budget={budget}",
            f"--screenshot={tmp_png}",
            url,
        ]
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=120)
        if res.returncode != 0 or not os.path.exists(tmp_png):
            raise RuntimeError(f"Chrome failed ({res.returncode}): {res.stderr}")
        shutil.copyfile(tmp_png, out_proj)
        shutil.copyfile(tmp_png, out_art)
        print(f"Rendered {out_proj.name}: {w}x{h}, {os.path.getsize(out_proj)/1024:.1f} KB")

if __name__ == "__main__":
    base_uri = HTML.as_uri()
    # 1. 先出 12 个重点批判与高光镜头 1:1 超高清核检拼图 (2540 x 2322，只需 ~15 秒！)
    render(f"{base_uri}?mode=audit", 2540, 2322, PROJ / "storyboard_audit_zoom.png", ART / "storyboard_audit_zoom.png", budget=9000)
    # 2. 再出全新 v3 电影级 76 镜总览图 storyboard.png (3264 x 2956)
    render(base_uri, 3264, 2956, PROJ / "storyboard.png", ART / "storyboard.png", budget=12000)
    print("DUAL RENDER COMPLETE")
