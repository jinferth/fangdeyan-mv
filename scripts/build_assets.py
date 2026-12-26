import json
import os
import re
import numpy as np
import librosa
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

AUDIO_PATH = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\.user_uploaded\uploaded_media_1798125738811.flac"
LRC_PATH = r"d:\AI\Temp\MicrosoftEdgeDownloads\9555343d-ab6d-485f-864c-16fb785328b0\歌曲：方的言 (Live)-薛之谦-歌词.lrc"
WHISPER_JSON = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\scratch\whisper_result.json"
LIBROSA_JSON = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\scratch\librosa_analysis.json"
PROJ_DIR = r"C:\Users\董帅\.gemini\antigravity\scratch\fangdeyan-mv"
SRT_PATH = os.path.join(PROJ_DIR, "lyrics.srt")
CHART_PATH = os.path.join(PROJ_DIR, "energy_curve.png")

os.makedirs(PROJ_DIR, exist_ok=True)

# 1. Calibrated 26 lyric lines: official .lrc text + Whisper word-level timestamps refined with librosa silence/onset analysis
# Each tuple: (start_sec, end_sec, text, section, singer, whisper_raw, avg_logprob, note)
# Let's verify exact vocal start/end using RMS around Whisper's boundaries!
y, sr = librosa.load(AUDIO_PATH, sr=None, mono=True)
hop = 512
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
rms_t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
rms_db = librosa.amplitude_to_db(rms, ref=np.max)

def find_vocal_onset(approx_t, search_lo, search_hi, thresh_db=-24.0):
    mask = (rms_t >= search_lo) & (rms_t <= search_hi)
    idx = np.where(mask)[0]
    for i in idx:
        if rms_db[i] > thresh_db:
            return round(float(rms_t[i]), 3)
    return round(approx_t, 3)

# Check a few key vocal onsets where Whisper smeared across silence
print("Refined vocal onsets:")
for name, lo, hi, th in [
    ("L01 车站", 15.6, 16.5, -24.0),
    ("L02 有缘", 21.5, 22.5, -24.0),
    ("L03 你说的话", 27.5, 28.8, -22.0),
    ("L04 听不清", 33.4, 34.4, -20.0),
    ("L05 你说明天", 39.8, 40.8, -20.0),
    ("L06 不想人生", 46.2, 47.2, -20.0),
    ("L07 行囊装着", 52.3, 53.3, -18.0),
    ("L08 活出个样子", 58.0, 59.0, -18.0),
    ("L09 吃饭", 68.0, 68.8, -26.0),
    ("L11 再斟满", 79.8, 81.0, -18.0),
    ("L14 你的梦想", 98.2, 99.6, -18.0),
    ("L15 我依然", 104.5, 105.8, -18.0),
    ("L17 你说明天(2)", 120.0, 121.0, -22.0),
    ("L19 行囊装着(2)", 132.2, 133.5, -16.0),
    ("L21 再见(2)", 147.6, 148.4, -14.0),
]:
    t_on = find_vocal_onset(lo, lo, hi, th)
    print(f"  {name:14s}: {t_on:7.3f}s")

# Carefully calibrated lines (official LRC text + Whisper word timestamps + librosa onset check)
# Verified against whisper_result.json word boundaries & silence windows:
lines = [
    (15.96,  20.10, "车站曾经是小酒馆"),
    (21.92,  26.35, "有缘拼桌在你对面"),
    (28.05,  33.65, "你说的话总是要转弯"),
    (33.75,  38.75, "听不清姓方还是姓范"),
    (40.15,  44.85, "你说明天要走更远"),
    (46.50,  51.20, "不想人生留下遗憾"),
    (52.75,  58.30, "行囊装着理想与尊严"),
    (58.45,  63.80, "活出个样子给自己看"),
    (68.18,  73.70, "吃饭 你家乡怎么念"),
    (74.10,  79.40, "学得地道我就与那儿有关"),
    (80.25,  86.60, "再斟满不觉已天色将晚"),
    (86.78,  91.75, "挥挥手就当万语千言"),
    (92.16,  98.00, "再见 不知道哪一天"),
    (98.60, 104.35, "你的梦想应该早已实现"),
    (104.90, 111.35, "我依然能念得字正腔圆"),
    (111.45, 116.50, "做朋友我没给你丢脸"),
    (120.25, 124.90, "你说明天要走更远"),
    (126.30, 131.10, "不想人生留下遗憾"),
    (132.65, 138.25, "行囊装着理想与尊严"),
    (138.35, 143.40, "活出个样子给自己看"),
    (147.78, 153.20, "再见 不知道哪一天"),
    (153.85, 159.45, "你的梦想应该早已实现"),
    (160.20, 166.65, "我依然能念得字正腔圆"),
    (166.75, 171.75, "做朋友我没给你丢脸"),
    (172.32, 179.00, "一路上再听到你的方言"),
    (179.10, 184.20, "就当是你给我的诺言"),
]

def fmt_srt_time(sec):
    ms_total = int(round(sec * 1000))
    hh = ms_total // 3600000
    mm = (ms_total % 3600000) // 60000
    ss = (ms_total % 60000) // 1000
    ms = ms_total % 1000
    return f"{hh:02d}:{mm:02d}:{ss:02d},{ms:03d}"

srt_blocks = []
for idx, (s, e, text) in enumerate(lines, 1):
    assert s < e, f"Invalid range on line {idx}"
    if idx > 1:
        assert s >= lines[idx - 2][1], f"Overlap between {idx-1} and {idx}"
    srt_blocks.append(f"{idx}\n{fmt_srt_time(s)} --> {fmt_srt_time(e)}\n{text}\n")

with open(SRT_PATH, "w", encoding="utf-8") as f:
    f.write("\n".join(srt_blocks))

print(f"Wrote {len(lines)} cues to {SRT_PATH}")

# 2. Generate Energy Curve & Structure Visualization PNG
with open(LIBROSA_JSON, encoding="utf-8") as f:
    lib_data = json.load(f)

y_harm, y_perc = librosa.effects.hpss(y)
rms_perc = librosa.feature.rms(y=y_perc, frame_length=2048, hop_length=hop)[0]

# Smooth curves (0.5s window) for clean visual readability
w05 = int(0.5 * sr / hop)
rms_sm = np.convolve(rms, np.ones(w05)/w05, mode="same")
rms_sm_norm = rms_sm / np.max(rms_sm)
perc_sm = np.convolve(rms_perc, np.ones(w05)/w05, mode="same")
perc_sm_norm = perc_sm / np.max(perc_sm)

plt.rcParams["font.sans-serif"] = ["Microsoft YaHei", "SimHei", "DejaVu Sans"]
plt.rcParams["axes.unicode_minus"] = False

fig, ax = plt.subplots(figsize=(15, 5.6), dpi=150)

sections = [
    (0.0, 15.96, "前奏", "#e8eef5"),
    (15.96, 63.80, "主歌 1", "#f4f7fb"),
    (63.80, 68.18, "静默", "#fbe9e7"),
    (68.18, 92.00, "预副歌 / 导歌", "#edf7ed"),
    (92.00, 116.50, "副歌 1", "#fff8e1"),
    (116.50, 120.25, "气口", "#fbe9e7"),
    (120.25, 143.40, "主歌 2 (乐队进)", "#e3f2fd"),
    (143.40, 147.78, "过门", "#ede7f6"),
    (147.78, 184.20, "副歌 2 (全曲高潮+点题)", "#ffebee"),
    (184.20, 199.05, "尾奏 & 掌声", "#eceff1"),
]

for a, b, label, color in sections:
    ax.axvspan(a, b, color=color, alpha=0.85, zorder=0)
    mid = (a + b) / 2
    if b - a >= 8:
        ax.text(mid, 1.04, label, ha="center", va="bottom", fontsize=8.5, fontweight="bold", color="#37474f")
    else:
        ax.text(mid, 1.04, label, ha="center", va="bottom", fontsize=7.5, color="#546e7a")

ax.plot(rms_t, rms_sm_norm, color="#1565c0", linewidth=1.6, label="总能量曲线 (0.5s 平滑 RMS)", zorder=3)
ax.fill_between(rms_t, 0, rms_sm_norm, color="#1565c0", alpha=0.14, zorder=2)
ax.plot(rms_t, perc_sm_norm * 0.85, color="#ef6c00", linewidth=1.0, alpha=0.75, label="打击乐能量 (HPSS Percussive)", zorder=3)

# Key annotations
# Quiet pauses
for t_p, txt in [(15.76, "最深静默\n0:15.76"), (68.14, "换气停顿\n1:08.14"), (119.76, "气口停顿\n1:59.76")]:
    ax.axvline(t_p, color="#d84315", linestyle="--", linewidth=0.9, alpha=0.75, zorder=4)
    ax.annotate(txt, xy=(t_p, 0.05), xytext=(t_p + 1.2, 0.14), fontsize=7.5, color="#bf360c",
                arrowprops=dict(arrowstyle="->", color="#bf360c", lw=0.8))

# Peaks
ax.scatter([85.28, 148.41, 181.30], [1.0, 0.9935, 0.8216], color="#c62828", s=36, zorder=5)
ax.annotate("局部峰值 1:25.28\n(天色将晚)", xy=(85.28, 1.0), xytext=(72, 0.90), fontsize=7.8, color="#b71c1c",
            arrowprops=dict(arrowstyle="->", color="#b71c1c", lw=0.9))
ax.annotate("全曲高潮峰值 2:27.82~2:28.41\n(过门爆发→再见)", xy=(148.41, 0.9935), xytext=(121, 0.93), fontsize=8.0, fontweight="bold", color="#b71c1c",
            arrowprops=dict(arrowstyle="->", color="#b71c1c", lw=1.0))
ax.annotate("点题次峰 3:01.30\n(给我的诺言)", xy=(181.30, 0.8216), xytext=(164, 0.93), fontsize=7.8, color="#b71c1c",
            arrowprops=dict(arrowstyle="->", color="#b71c1c", lw=0.9))

# Last strong accent
ax.axvline(193.20, color="#6a1b9a", linestyle="-.", linewidth=1.3, zorder=5)
ax.annotate("最后重音\n3:13.20", xy=(193.20, 0.56), xytext=(184.5, 0.25), fontsize=8.0, fontweight="bold", color="#4a148c",
            arrowprops=dict(arrowstyle="->", color="#4a148c", lw=1.0))

ax.set_xlim(0, 199.05)
ax.set_ylim(0, 1.13)
xticks = np.arange(0, 200, 15)
ax.set_xticks(xticks)
ax.set_xticklabels([f"{int(x//60)}:{int(x%60):02d}" for x in xticks], fontsize=8.5)
ax.set_xlabel("时间 (分:秒)", fontsize=10)
ax.set_ylabel("归一化能量 (0 - 1)", fontsize=10)
ax.set_title("《方的言 (Live)》- 薛之谦 (2025央视春晚) — 音频能量曲线与段落结构 (BPM ≈ 78.3)", fontsize=12, fontweight="bold", pad=16)
ax.legend(loc="upper left", fontsize=8.5, framealpha=0.9)
ax.grid(axis="y", linestyle=":", alpha=0.45)

plt.tight_layout()
plt.savefig(CHART_PATH, dpi=150)
print(f"Saved chart to {CHART_PATH}")

# Print exact beat track stats for song.md
beats_78 = lib_data["beat_times_start72"]
intervals = np.diff(beats_78)
print(f"Beat count (~78.3 BPM): {len(beats_78)}, median beat interval: {np.median(intervals):.3f}s ({60/np.median(intervals):.2f} BPM)")
print("Sample beat timestamps (every 8th beat = 2 bars / ~6.1s):")
for i in range(0, len(beats_78), 8):
    t = beats_78[i]
    print(f"  Beat #{i+1:3d}: {int(t//60)}:{t%60:05.2f} ({t:6.2f}s)")
