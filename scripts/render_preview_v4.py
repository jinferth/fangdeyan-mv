"""
Milestone 2 8-Second 1080p30 Animated Preview Stream Renderer (Zero Temp PNGs)
4 CPU Headless Chrome workers (isolated --user-data-dir + stall watchdog)
+ HTTP/1.1 Keep-Alive + MJPEG q=0.97 -> FFmpeg image2pipe (H.264 High CRF 17 + AAC 320k).
"""
import http.server
import pathlib
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse

PROJECT_DIR = pathlib.Path(r"C:\Users\董帅\.gemini\antigravity\scratch\fangdeyan-mv")
ARTIFACT_DIR = pathlib.Path(r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80")
AUDIO_SRC = ARTIFACT_DIR / ".user_uploaded" / "uploaded_media_1798125738811.flac"
CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
OUT_MP4 = PROJECT_DIR / "preview_v4_8s.mp4"
ART_MP4 = ARTIFACT_DIR / "preview_v4_8s.mp4"

TOTAL_FRAMES = 240
FPS = 30
NUM_WORKERS = 4
AUDIO_START = "00:01:35.000"
AUDIO_DUR = "8.000"


def main():
    frames = {}
    worker_next = {}
    worker_end = {}
    worker_last = {}
    done_workers = set()
    cond = threading.Condition()

    per_w = TOTAL_FRAMES // NUM_WORKERS
    for w in range(NUM_WORKERS):
        worker_next[w] = w * per_w
        worker_end[w] = TOTAL_FRAMES if w == NUM_WORKERS - 1 else (w + 1) * per_w
        worker_last[w] = time.time()

    class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
        daemon_threads = True
        allow_reuse_address = True

    class Handler(http.server.BaseHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def log_message(self, fmt, *args):
            return

        def do_GET(self):
            parsed = urllib.parse.urlparse(self.path)
            rel = parsed.path.lstrip("/")
            if rel in ("preview_v4.html", "character_v4.js", "scenes_v4.js"):
                fpath = PROJECT_DIR / rel
                data = fpath.read_bytes()
                ctype = "text/html; charset=utf-8" if rel.endswith(".html") else "application/javascript; charset=utf-8"
                self.send_response(200)
                self.send_header("Content-Type", ctype)
                self.send_header("Content-Length", str(len(data)))
                self.send_header("Connection", "keep-alive")
                self.end_headers()
                self.wfile.write(data)
            else:
                self.send_response(404)
                self.send_header("Content-Length", "0")
                self.end_headers()

        def do_POST(self):
            parsed = urllib.parse.urlparse(self.path)
            qs = urllib.parse.parse_qs(parsed.query)
            length = int(self.headers.get("Content-Length", "0"))
            body = self.rfile.read(length) if length > 0 else b""
            if parsed.path == "/frame":
                w = int(qs["w"][0])
                f = int(qs["f"][0])
                with cond:
                    frames[f] = body
                    if f >= worker_next[w]:
                        worker_next[w] = f + 1
                    worker_last[w] = time.time()
                    cond.notify_all()
            elif parsed.path == "/done":
                w = int(qs["w"][0])
                with cond:
                    done_workers.add(w)
                    cond.notify_all()
            self.send_response(200)
            self.send_header("Content-Length", "2")
            self.send_header("Connection", "keep-alive")
            self.end_headers()
            self.wfile.write(b"OK")

    server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)
    port = server.server_address[1]
    threading.Thread(target=server.serve_forever, daemon=True).start()

    ff_cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
        "-f", "image2pipe", "-vcodec", "mjpeg", "-framerate", str(FPS), "-i", "-",
        "-ss", AUDIO_START, "-t", AUDIO_DUR, "-i", str(AUDIO_SRC),
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "libx264", "-profile:v", "high", "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "medium",
        "-c:a", "aac", "-b:a", "320k",
        "-af", "afade=t=in:st=0:d=0.18,afade=t=out:st=7.75:d=0.25",
        "-movflags", "+faststart", "-shortest",
        str(OUT_MP4)
    ]
    ff = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE)

    tmp_root = pathlib.Path(tempfile.mkdtemp(prefix="agy_chrome_v4_"))
    procs = {}

    def spawn_worker(w, start_f):
        if w in procs:
            try:
                procs[w].terminate()
            except Exception:
                pass
        udir = tmp_root / f"w{w}_{start_f}"
        udir.mkdir(parents=True, exist_ok=True)
        url = f"http://127.0.0.1:{port}/preview_v4.html?mode=worker&port={port}&wid={w}&start={start_f}&end={worker_end[w]}"
        procs[w] = subprocess.Popen(
            [CHROME_EXE, "--headless=new", "--disable-gpu", "--no-sandbox", "--no-first-run",
             f"--user-data-dir={udir}", "--window-size=1920,1080", url],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL
        )
        worker_last[w] = time.time()

    t0 = time.time()
    for w in range(NUM_WORKERS):
        spawn_worker(w, worker_next[w])

    next_f = 0
    try:
        while next_f < TOTAL_FRAMES:
            with cond:
                if next_f not in frames:
                    cond.wait(timeout=1.5)
                    # Watchdog: restart any stalled unfinished worker
                    now = time.time()
                    for w in range(NUM_WORKERS):
                        if w not in done_workers and worker_next[w] < worker_end[w] and (now - worker_last[w]) > 9.0:
                            print(f"[watchdog] restarting worker {w} from frame {worker_next[w]}", flush=True)
                            spawn_worker(w, worker_next[w])
                    continue
                data = frames.pop(next_f)
            ff.stdin.write(data)
            next_f += 1
            if next_f % 60 == 0 or next_f == TOTAL_FRAMES:
                el = time.time() - t0
                print(f"[preview_v4] {next_f}/{TOTAL_FRAMES} frames ({next_f/el:.1f} fps)", flush=True)
    finally:
        ff.stdin.close()
        rc = ff.wait()
        for p in procs.values():
            try:
                p.terminate()
            except Exception:
                pass
        server.shutdown()
        shutil.rmtree(tmp_root, ignore_errors=True)

    if rc != 0:
        print(f"FFmpeg failed with rc={rc}", file=sys.stderr)
        sys.exit(rc)

    shutil.copy2(OUT_MP4, ART_MP4)
    size_mb = OUT_MP4.stat().st_size / (1024 * 1024)
    print(f"SUCCESS: {OUT_MP4} ({size_mb:.2f} MB) rendered in {time.time()-t0:.1f}s")


if __name__ == "__main__":
    main()
