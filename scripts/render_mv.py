"""
《方的言 (Live)》MV 高效管道渲染与 QC 工具 — render_mv.py (v2 HTTP/1.1 Keep-Alive + image2pipe MJPEG)
  1. --mode qc    : 启动本地 HTTP 服务 + Headless Chrome 截取重点镜头 3 帧接触表（头/中/尾）进行 Gate 1 肉眼核验
  2. --mode full  : 启动 N 进程 Headless Chrome（GPU 加速 + HTTP/1.1 Keep-Alive 单连接复用）→ JPEG 0.97 内存直推 FFmpeg image2pipe，
                    编码分段 H.264 High CRF 17，零临时 PNG 落盘，随后无损 concat + AAC 320k 混音输出 1920×1080@30fps 完整 MV！
  3. --mode verify: FFmpeg 强制终检 — 抽取全部 26 句歌词中点画面拼图 + ebur128 原曲/成片集成响度实测（|ΔI| <= 0.2 LU）！
"""
import argparse
import http.server
import math
import os
import re
import shutil
import socketserver
import subprocess
import sys
import tempfile
import threading
import time
import urllib.parse

PROJECT_DIR = r"C:\Users\董帅\.gemini\antigravity\scratch\fangdeyan-mv"
ARTIFACT_DIR = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80"
AUDIO_FLAC = os.path.join(ARTIFACT_DIR, ".user_uploaded", "uploaded_media_1798125738811.flac")
CHROME_EXE = r"C:\Program Files\Google\Chrome\Application\chrome.exe"
OUT_MP4 = os.path.join(PROJECT_DIR, "fangdeyan_mv_1080p.mp4")

FPS = 30
TOTAL_DURATION = 199.051
TOTAL_FRAMES = int(math.ceil(TOTAL_DURATION * FPS))  # 5972 frames


class ThreadingHTTPServer(socketserver.ThreadingMixIn, http.server.HTTPServer):
    daemon_threads = True
    allow_reuse_address = True

    def handle_error(self, request, client_address):
        # Suppress harmless ConnectionResetError when Chrome workers close keep-alive sockets on exit
        pass


def make_handler(root_dir, pipe_state):
    class MVHandler(http.server.SimpleHTTPRequestHandler):
        protocol_version = "HTTP/1.1"

        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=root_dir, **kwargs)

        def log_message(self, format, *args):
            pass

        def do_POST(self):
            parsed = urllib.parse.urlparse(self.path)
            qs = urllib.parse.parse_qs(parsed.query)
            if parsed.path == "/frame":
                w = int(qs["w"][0])
                length = int(self.headers.get("Content-Length", "0"))
                data = self.rfile.read(length) if length > 0 else b""
                if length < 1000:
                    self.send_response(400)
                    self.send_header("Content-Length", "3")
                    self.end_headers()
                    self.wfile.write(b"BAD")
                    return
                proc = pipe_state["procs"][w]
                proc.stdin.write(data)
                with pipe_state["lock"]:
                    pipe_state["counts"][w] += 1
                    total_done = sum(pipe_state["counts"])
                    if total_done % 150 == 0 or total_done == pipe_state["total"]:
                        elapsed = time.time() - pipe_state["t0"]
                        fps_rate = total_done / max(0.1, elapsed)
                        eta = (pipe_state["total"] - total_done) / max(0.1, fps_rate)
                        per_w = "/".join(str(c) for c in pipe_state["counts"])
                        print(f"[PIPE] {total_done}/{pipe_state['total']} ({total_done*100/pipe_state['total']:.1f}%) | {fps_rate:.1f} fps | ETA {eta:.0f}s | w=[{per_w}]", flush=True)
                self.send_response(200)
                self.send_header("Content-Length", "2")
                self.send_header("Connection", "keep-alive")
                self.end_headers()
                self.wfile.write(b"OK")
            elif parsed.path == "/done":
                w = int(qs["w"][0])
                with pipe_state["lock"]:
                    pipe_state["done_flags"][w] = True
                proc = pipe_state["procs"][w]
                try:
                    proc.stdin.flush()
                    proc.stdin.close()
                except Exception:
                    pass
                self.send_response(200)
                self.send_header("Content-Length", "2")
                self.send_header("Connection", "close")
                self.end_headers()
                self.wfile.write(b"OK")
            elif parsed.path == "/error":
                w = int(qs["w"][0])
                msg = qs.get("msg", ["unknown"])[0]
                with pipe_state["lock"]:
                    pipe_state["errors"].append(f"Worker {w}: {msg}")
                self.send_response(200)
                self.send_header("Content-Length", "2")
                self.send_header("Connection", "close")
                self.end_headers()
                self.wfile.write(b"OK")
            else:
                self.send_response(404)
                self.send_header("Content-Length", "0")
                self.end_headers()

    return MVHandler


def run_qc(shots_csv, out_name):
    pipe_state = {"procs": [], "counts": [], "done_flags": [], "errors": [], "lock": threading.Lock(), "total": 0, "t0": time.time()}
    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(PROJECT_DIR, pipe_state))
    port = server.server_address[1]
    th = threading.Thread(target=server.serve_forever, daemon=True)
    th.start()

    n_rows = len([s for s in shots_csv.split(",") if s.strip()])
    win_w = 16 * 2 + 3 * 640 + 2 * 16
    win_h = 74 + 16 + n_rows * (360 + 30 + 16) + 16
    url = f"http://127.0.0.1:{port}/render_worker.html?mode=qc&shots={urllib.parse.quote(shots_csv)}"

    with tempfile.TemporaryDirectory() as tmpd:
        tmp_png = os.path.join(tmpd, "qc.png")
        cmd = [
            CHROME_EXE,
            "--headless=new",
            "--disable-gpu",
            "--hide-scrollbars",
            f"--window-size={win_w},{win_h}",
            "--force-device-scale-factor=1",
            "--virtual-time-budget=12000",
            f"--screenshot={tmp_png}",
            url,
        ]
        res = subprocess.run(cmd, capture_output=True, text=True)
        if not os.path.exists(tmp_png):
            print("QC render failed!", res.stderr, file=sys.stderr)
            sys.exit(1)
        dst_proj = os.path.join(PROJECT_DIR, out_name)
        dst_art = os.path.join(ARTIFACT_DIR, out_name)
        shutil.copyfile(tmp_png, dst_proj)
        shutil.copyfile(tmp_png, dst_art)
        sz = os.path.getsize(dst_proj) / 1024
        print(f"QC rendered: {out_name} ({win_w}x{win_h}, {sz:.1f} KB)", flush=True)
    server.shutdown()


def run_full(workers=8, use_gpu=False, max_frames=None):
    t0 = time.time()
    tmp_dir = tempfile.mkdtemp(prefix="fangdeyan_chunks_")
    chunk_paths = []
    ffmpeg_procs = []
    total_frames = max_frames if max_frames else TOTAL_FRAMES

    frames_per_worker = math.ceil(total_frames / workers)
    ranges = []
    for w in range(workers):
        s = w * frames_per_worker
        e = min(total_frames, s + frames_per_worker)
        if s >= e:
            continue
        ranges.append((w, s, e))
    actual_workers = len(ranges)

    for w, s, e in ranges:
        chunk_mp4 = os.path.join(tmp_dir, f"chunk_{w:02d}.mp4")
        chunk_paths.append(chunk_mp4)
        ff_cmd = [
            "ffmpeg", "-y", "-hide_banner", "-loglevel", "error",
            "-f", "image2pipe", "-vcodec", "mjpeg", "-r", str(FPS),
            "-i", "pipe:0",
            "-c:v", "libx264", "-profile:v", "high", "-level", "4.2",
            "-pix_fmt", "yuv420p", "-crf", "17", "-preset", "medium",
            "-g", "60", "-bf", "2",
            chunk_mp4,
        ]
        proc = subprocess.Popen(ff_cmd, stdin=subprocess.PIPE, stderr=subprocess.PIPE)
        ffmpeg_procs.append(proc)

    pipe_state = {
        "procs": ffmpeg_procs,
        "counts": [0] * actual_workers,
        "done_flags": [False] * actual_workers,
        "errors": [],
        "lock": threading.Lock(),
        "total": total_frames,
        "t0": t0,
    }

    server = ThreadingHTTPServer(("127.0.0.1", 0), make_handler(PROJECT_DIR, pipe_state))
    port = server.server_address[1]
    th = threading.Thread(target=server.serve_forever, daemon=True)
    th.start()

    print(f"Starting {actual_workers} Headless Chrome workers (gpu={use_gpu}, HTTP/1.1 Keep-Alive) -> image2pipe MJPEG FFmpeg ({total_frames} frames @ {FPS}fps)...", flush=True)
    chrome_procs = {}
    last_count = [0] * actual_workers
    last_progress_time = [time.time()] * actual_workers
    retries = [0] * actual_workers

    def spawn_worker(w, start_f, end_f, attempt=0):
        udir = os.path.join(tmp_dir, f"profile_{w}_{attempt}")
        url = f"http://127.0.0.1:{port}/render_worker.html?mode=worker&w={w}&start={start_f}&end={end_f}&fps={FPS}"
        cmd = [
            CHROME_EXE,
            "--headless=new",
            "--no-sandbox",
            "--disable-dev-shm-usage",
            "--disable-extensions",
            "--disable-sync",
            "--no-first-run",
            "--disable-default-apps",
            "--disable-background-timer-throttling",
            "--disable-renderer-backgrounding",
            f"--user-data-dir={udir}",
            "--window-size=1920,1080",
            url,
        ]
        if not use_gpu:
            cmd.insert(2, "--disable-gpu")
        p = subprocess.Popen(cmd, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
        chrome_procs[w] = p
        last_progress_time[w] = time.time()

    for w, s, e in ranges:
        spawn_worker(w, s, e, 0)
        time.sleep(0.35)

    last_hb = time.time()
    try:
        while True:
            with pipe_state["lock"]:
                if pipe_state["errors"]:
                    raise RuntimeError("; ".join(pipe_state["errors"]))
                all_done = all(pipe_state["done_flags"])
                counts_snap = list(pipe_state["counts"])
                done_snap = list(pipe_state["done_flags"])
            if all_done:
                break
            now = time.time()
            # Watchdog: track progress per worker & seamlessly restart any stalled/failed Chrome worker!
            for w, s, e in ranges:
                if done_snap[w]:
                    continue
                if counts_snap[w] > last_count[w]:
                    last_count[w] = counts_snap[w]
                    last_progress_time[w] = now
                else:
                    stall_limit = 16.0 if counts_snap[w] == 0 else 30.0
                    cp = chrome_procs[w]
                    dead = (cp.poll() is not None)
                    if dead or (now - last_progress_time[w] > stall_limit):
                        retries[w] += 1
                        if retries[w] > 4:
                            raise RuntimeError(f"Worker {w} exceeded max retries (done {counts_snap[w]}/{e-s})")
                        print(f"[WATCHDOG] Restarting worker {w} (retry {retries[w]}) from frame {s + counts_snap[w]}/{e}...", flush=True)
                        try:
                            cp.kill()
                        except Exception:
                            pass
                        spawn_worker(w, s + counts_snap[w], e, retries[w])

            if now - last_hb >= 5.0:
                total_done = sum(counts_snap)
                elapsed = now - t0
                fps_rate = total_done / max(0.1, elapsed)
                eta = (total_frames - total_done) / max(0.1, fps_rate) if fps_rate > 0.1 else 999
                per_w = "/".join(str(c) for c in counts_snap)
                print(f"[HB] {total_done}/{total_frames} ({total_done*100/total_frames:.1f}%) | {fps_rate:.1f} fps | ETA {eta:.0f}s | w=[{per_w}]", flush=True)
                last_hb = now
            time.sleep(0.4)
    finally:
        for w, cp in chrome_procs.items():
            try:
                cp.terminate()
                cp.wait(timeout=4)
            except Exception:
                try:
                    cp.kill()
                except Exception:
                    pass

    for w, fp in enumerate(ffmpeg_procs):
        _, err = fp.communicate()
        if fp.returncode != 0:
            raise RuntimeError(f"FFmpeg chunk {w} failed: {err.decode('utf-8', 'ignore')}")

    server.shutdown()

    # Verify exact frame counts before concat
    total_sent = sum(pipe_state["counts"])
    if total_sent != total_frames:
        raise RuntimeError(f"Frame count mismatch: sent {total_sent} != expected {total_frames}")
    if max_frames:
        shutil.rmtree(tmp_dir, ignore_errors=True)
        elapsed = time.time() - t0
        print(f"BENCHMARK COMPLETE: {total_frames} frames in {elapsed:.2f}s ({total_frames/elapsed:.1f} eff fps)", flush=True)
        return

    concat_txt = os.path.join(tmp_dir, "chunks.txt")
    with open(concat_txt, "w", encoding="utf-8") as f:
        for cp in chunk_paths:
            f.write(f"file '{cp.replace(os.sep, '/')}'\n")

    tmp_out = os.path.join(tmp_dir, "out_final.mp4")
    mux_cmd = [
        "ffmpeg", "-y", "-hide_banner", "-loglevel", "warning",
        "-f", "concat", "-safe", "0", "-i", concat_txt,
        "-i", AUDIO_FLAC,
        "-map", "0:v:0", "-map", "1:a:0",
        "-c:v", "copy",
        "-c:a", "aac", "-b:a", "320k", "-ar", "44100",
        "-shortest", "-movflags", "+faststart",
        tmp_out,
    ]
    res = subprocess.run(mux_cmd, capture_output=True, text=True)
    if res.returncode != 0:
        print("Mux failed:", res.stderr, file=sys.stderr)
        sys.exit(1)

    shutil.copyfile(tmp_out, OUT_MP4)
    shutil.rmtree(tmp_dir, ignore_errors=True)
    elapsed = time.time() - t0
    mb = os.path.getsize(OUT_MP4) / (1024 * 1024)
    print(f"FULL RENDER COMPLETE: {OUT_MP4} ({mb:.2f} MB) in {elapsed:.1f}s ({TOTAL_FRAMES/elapsed:.1f} eff fps)", flush=True)


def parse_srt_file(path):
    with open(path, "r", encoding="utf-8-sig") as f:
        text = f.read()
    blocks = re.split(r"\r?\n\s*\r?\n", text.strip())
    cues = []
    for blk in blocks:
        lines = [l.strip() for l in blk.strip().splitlines() if l.strip()]
        if len(lines) < 3:
            continue
        m = re.match(r"(\d+):(\d+):(\d+)[.,](\d+)\s*-->\s*(\d+):(\d+):(\d+)[.,](\d+)", lines[1])
        if not m:
            continue
        t0 = int(m[1])*3600 + int(m[2])*60 + int(m[3]) + int(m[4])/1000.0
        t1 = int(m[5])*3600 + int(m[6])*60 + int(m[7]) + int(m[8])/1000.0
        cues.append((int(lines[0]), t0, t1, " ".join(lines[2:])))
    return cues


def measure_ebur128(path):
    cmd = ["ffmpeg", "-hide_banner", "-nostats", "-i", path, "-filter_complex", "ebur128=peak=true", "-f", "null", "-"]
    res = subprocess.run(cmd, capture_output=True, text=True, encoding="utf-8", errors="ignore")
    matches = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", res.stderr)
    tp_matches = re.findall(r"Peak:\s*(-?\d+\.\d+)\s*dBFS", res.stderr)
    return (float(matches[-1]) if matches else None, float(tp_matches[-1]) if tp_matches else None)


def run_verify():
    if not os.path.exists(OUT_MP4):
        print("Final MP4 not found!", file=sys.stderr)
        sys.exit(1)

    probe = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration,size,bit_rate:stream=codec_type,codec_name,profile,width,height,r_frame_rate,bit_rate,sample_rate", "-of", "default=noprint_wrappers=1", OUT_MP4],
        capture_output=True, text=True
    )
    print("=== FFPROBE STREAM INFO ===")
    print(probe.stdout.strip())

    cues = parse_srt_file(os.path.join(PROJECT_DIR, "lyrics.srt"))
    tmp_dir = tempfile.mkdtemp(prefix="fangdeyan_verify_")
    for idx, t0, t1, txt in cues:
        tm = (t0 + t1) * 0.5
        out_f = os.path.join(tmp_dir, f"cue_{idx:02d}.jpg")
        subprocess.run(
            ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-ss", f"{tm:.3f}", "-i", OUT_MP4, "-frames:v", "1", "-vf", "scale=480:270", "-q:v", "2", out_f],
            check=True
        )

    sheet_tmp = os.path.join(tmp_dir, "final_lyrics_qc.png")
    subprocess.run(
        ["ffmpeg", "-y", "-hide_banner", "-loglevel", "error", "-i", os.path.join(tmp_dir, "cue_%02d.jpg"), "-vf", "tile=5x6:padding=6:margin=10:color=0x221c18", sheet_tmp],
        check=True
    )
    dst_proj = os.path.join(PROJECT_DIR, "final_lyrics_qc.png")
    dst_art = os.path.join(ARTIFACT_DIR, "final_lyrics_qc.png")
    shutil.copyfile(sheet_tmp, dst_proj)
    shutil.copyfile(sheet_tmp, dst_art)
    shutil.rmtree(tmp_dir, ignore_errors=True)
    print(f"Extracted & tiled all {len(cues)} lyric cues -> {dst_art}")

    i_flac, tp_flac = measure_ebur128(AUDIO_FLAC)
    i_mp4, tp_mp4 = measure_ebur128(OUT_MP4)
    delta = abs(i_flac - i_mp4) if (i_flac is not None and i_mp4 is not None) else 999.0
    print("=== EBUR128 LOUDNESS AUDIT ===")
    print(f"Original FLAC : I = {i_flac:.2f} LUFS (Peak {tp_flac} dBFS)")
    print(f"Exported MP4  : I = {i_mp4:.2f} LUFS (Peak {tp_mp4} dBFS)")
    print(f"|Delta I|     : {delta:.3f} LU  --> {'PASS (<= 0.2 LU)' if delta <= 0.2 else 'FAIL (> 0.2 LU)'}")


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--mode", choices=["qc", "full", "verify"], required=True)
    ap.add_argument("--shots", default="S02,S11,S13,S21,S25,S31")
    ap.add_argument("--out", default="qc_batch1.png")
    ap.add_argument("--workers", type=int, default=8)
    ap.add_argument("--gpu", action="store_true")
    ap.add_argument("--max-frames", type=int, default=None)
    args = ap.parse_args()

    if args.mode == "qc":
        run_qc(args.shots, args.out)
    elif args.mode == "full":
        run_full(workers=args.workers, use_gpu=args.gpu, max_frames=args.max_frames)
    elif args.mode == "verify":
        run_verify()
