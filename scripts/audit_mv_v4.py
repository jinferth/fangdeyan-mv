"""
Gate 2 Mandatory FFmpeg Audit for fangdeyan_mv_v4_1080p.mp4:
 1. ffprobe video/audio stream telemetry
 2. Extract ALL 26 lyric midpoint frames directly from MP4 -> stitch final_lyrics_qc_v4.png
 3. Measure ebur128 integrated loudness of source FLAC vs final MP4 and assert |Delta I| <= 0.2 LU
"""
import io
import pathlib
import re
import shutil
import subprocess
from PIL import Image, ImageDraw, ImageFont

PROJ = pathlib.Path(r"C:\Users\董帅\.gemini\antigravity\scratch\fangdeyan-mv")
ART = pathlib.Path(r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80")
MP4 = PROJ / "fangdeyan_mv_v4_1080p.mp4"
FLAC = ART / ".user_uploaded" / "uploaded_media_1798125738811.flac"
SRT = PROJ / "lyrics.srt"
OUT_QC = PROJ / "final_lyrics_qc_v4.png"
ART_QC = ART / "final_lyrics_qc_v4.png"


def parse_ts(ts):
    m = re.match(r"(\d+):(\d+):(\d+)[,.](\d+)", ts.strip())
    return int(m[1]) * 3600 + int(m[2]) * 60 + int(m[3]) + int(m[4]) / 1000.0


def parse_srt(path):
    raw = path.read_text(encoding="utf-8-sig").replace("\r\n", "\n").strip()
    cues = []
    for block in re.split(r"\n\s*\n", raw):
        lines = [l.strip() for l in block.split("\n") if l.strip()]
        if len(lines) >= 3 and "-->" in lines[1]:
            a, b = lines[1].split("-->")
            cues.append((int(lines[0]), parse_ts(a), parse_ts(b), " ".join(lines[2:])))
    return cues


def measure_lufs(path):
    r = subprocess.run(
        ["ffmpeg", "-hide_banner", "-nostats", "-i", str(path), "-filter_complex", "ebur128", "-f", "null", "-"],
        capture_output=True, text=True, encoding="utf-8", errors="replace"
    )
    matches = re.findall(r"I:\s*(-?\d+\.\d+)\s*LUFS", r.stderr)
    return float(matches[-1]) if matches else None


def main():
    # 1. ffprobe
    pr = subprocess.run(
        ["ffprobe", "-v", "error", "-show_entries",
         "stream=codec_name,profile,width,height,r_frame_rate,bit_rate,channels,sample_rate",
         "-show_entries", "format=duration,size", "-of", "compact", str(MP4)],
        capture_output=True, text=True, check=True
    )
    print("=== FFPROBE ===")
    print(pr.stdout.strip())

    # 2. Extract all 26 lyric midpoint frames directly from final MP4
    cues = parse_srt(SRT)
    print(f"=== EXTRACTING {len(cues)} LYRIC FRAMES DIRECTLY FROM MP4 ===")
    cols, rows = 4, 7  # 28 slots for 26 lyrics + 2 key closing moments (03:13.9 & 03:17.2)
    cw, ch = 560, 315
    gap_x, gap_y = 20, 44
    margin_x, margin_y = 30, 74
    W_out = margin_x * 2 + cols * cw + (cols - 1) * gap_x
    H_out = margin_y + rows * (ch + gap_y) + 20
    sheet = Image.new("RGB", (W_out, H_out), (22, 16, 14))
    draw = ImageDraw.Draw(sheet)

    try:
        font_title = ImageFont.truetype(r"C:\Windows\Fonts\msyhbd.ttc", 30)
        font_cap = ImageFont.truetype(r"C:\Windows\Fonts\msyh.ttc", 16)
    except Exception:
        font_title = ImageFont.load_default()
        font_cap = ImageFont.load_default()

    draw.text((W_out // 2, 36), "《方的言 (Live)》v4.5 终版成片 FFmpeg 26 句歌词全量抽帧核验 + 尾声落版", fill=(250, 240, 220), font=font_title, anchor="mm")

    samples = []
    for idx, st, ed, txt in cues:
        mid = (st + ed) * 0.5
        samples.append((mid, f"#{idx:02d} [{mid:06.2f}s] {txt}"))
    samples.append((193.90, "END1 [193.90s] 03:13.20 最后重音落点"))
    samples.append((197.20, "END2 [197.20s] 诗意水彩落版致敬潇洒哥"))

    for i, (ts, cap) in enumerate(samples):
        cmd = [
            "ffmpeg", "-hide_banner", "-loglevel", "error",
            "-ss", f"{ts:.3f}", "-i", str(MP4),
            "-frames:v", "1", "-vf", f"scale={cw}:{ch}",
            "-f", "image2pipe", "-vcodec", "png", "-"
        ]
        raw_png = subprocess.check_output(cmd)
        im = Image.open(io.BytesIO(raw_png))
        col, row = i % cols, i // cols
        x = margin_x + col * (cw + gap_x)
        y = margin_y + row * (ch + gap_y)
        sheet.paste(im, (x, y))
        draw.rectangle([x, y, x + cw, y + ch], outline=(228, 188, 114), width=2)
        draw.text((x + cw // 2, y + ch + 18), cap, fill=(245, 230, 200), font=font_cap, anchor="mm")

    sheet.save(OUT_QC)
    shutil.copy2(OUT_QC, ART_QC)
    print(f"SAVED 26-LYRIC QC SHEET: {OUT_QC} ({OUT_QC.stat().st_size} bytes)")

    # 3. ebur128 integrated loudness comparison
    lufs_src = measure_lufs(FLAC)
    lufs_mp4 = measure_lufs(MP4)
    delta = abs(lufs_src - lufs_mp4) if (lufs_src is not None and lufs_mp4 is not None) else 999.0
    print(f"=== EBUR128 LOUDNESS AUDIT ===")
    print(f"Source FLAC : {lufs_src:.3f} LUFS")
    print(f"Final  MP4  : {lufs_mp4:.3f} LUFS")
    print(f"|Delta I|   : {delta:.3f} LU  ({'PASS <= 0.2 LU' if delta <= 0.2 else 'FAIL'})")


if __name__ == "__main__":
    main()
