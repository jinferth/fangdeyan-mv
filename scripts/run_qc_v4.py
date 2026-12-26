import http.server
import pathlib
import shutil
import socketserver
import subprocess
import tempfile
import threading

PROJ = pathlib.Path(r"C:\Users\董帅\.gemini\antigravity\scratch\fangdeyan-mv")
ART = pathlib.Path(r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80")
CHROME = r"C:\Program Files\Google\Chrome\Application\chrome.exe"


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(PROJ), **kwargs)

    def log_message(self, fmt, *args):
        return


def main():
    srv = socketserver.ThreadingTCPServer(("127.0.0.1", 0), QuietHandler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    tmp = pathlib.Path(tempfile.mkdtemp(prefix="agy_qc_v4_"))
    batches = ("photos",)
    procs = []
    try:
        for b in batches:
            out_png = PROJ / f"qc_v4_{b}.png"
            udir = tmp / b
            udir.mkdir(parents=True, exist_ok=True)
            url = f"http://127.0.0.1:{port}/mv_engine_v4.html?mode=qc&batch={b}"
            p = subprocess.Popen(
                [CHROME, "--headless=new", "--disable-gpu", "--no-sandbox", "--hide-scrollbars",
                 "--no-first-run", "--virtual-time-budget=8000",
                 f"--user-data-dir={udir}", "--window-size=2400,1720",
                 f"--screenshot={out_png}", url],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
            )
            procs.append((b, out_png, p))
        for b, out_png, p in procs:
            p.wait()
            shutil.copy2(out_png, ART / out_png.name)
            print(f"QC {b}: {out_png.stat().st_size} bytes", flush=True)
    finally:
        srv.shutdown()
        shutil.rmtree(tmp, ignore_errors=True)


if __name__ == "__main__":
    main()
