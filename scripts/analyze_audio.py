import json
import os
import numpy as np
import librosa

AUDIO_PATH = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\.user_uploaded\uploaded_media_1798125738811.flac"
OUT_JSON = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\scratch\librosa_analysis.json"

print("Loading audio...")
y_stereo, sr = librosa.load(AUDIO_PATH, sr=None, mono=False)
y = librosa.to_mono(y_stereo)
duration = librosa.get_duration(y=y, sr=sr)
print(f"Loaded: sr={sr}, duration={duration:.3f}s, shape={y_stereo.shape}")

hop_length = 512
frame_length = 2048

# 1. Tempo & Beat tracking
onset_env = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop_length)
tempo_global, beat_frames = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop_length)
tempo_val = float(np.atleast_1d(tempo_global)[0])
beat_times = librosa.frames_to_time(beat_frames, sr=sr, hop_length=hop_length)

# Also check tempogram / dynamic tempo and tempo with prior around 60-90 and 120-160
tempo_slow, beats_slow = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop_length, start_bpm=72.0)
tempo_fast, beats_fast = librosa.beat.beat_track(onset_envelope=onset_env, sr=sr, hop_length=hop_length, start_bpm=140.0)
plp_pulse = librosa.beat.plp(onset_envelope=onset_env, sr=sr, hop_length=hop_length)
# Estimate local tempo on rhythmic section (120s - 185s, where drums are steady)
s_idx = int(120 * sr)
e_idx = int(185 * sr)
onset_rhythmic = librosa.onset.onset_strength(y=y[s_idx:e_idx], sr=sr, hop_length=hop_length)
tempo_rhythmic, _ = librosa.beat.beat_track(onset_envelope=onset_rhythmic, sr=sr, hop_length=hop_length)
tempo_rhythmic_slow, _ = librosa.beat.beat_track(onset_envelope=onset_rhythmic, sr=sr, hop_length=hop_length, start_bpm=72.0)

# Dynamic tempo over time (every 10s window)
local_tempos = []
for t0 in range(0, int(duration), 15):
    t1 = min(int(duration), t0 + 20)
    if t1 - t0 < 8:
        continue
    seg = y[int(t0 * sr):int(t1 * sr)]
    oe = librosa.onset.onset_strength(y=seg, sr=sr, hop_length=hop_length)
    tp, _ = librosa.beat.beat_track(onset_envelope=oe, sr=sr, hop_length=hop_length, start_bpm=75.0)
    local_tempos.append({"start": t0, "end": t1, "bpm": round(float(np.atleast_1d(tp)[0]), 2)})

# 2. RMS Energy curve & HPSS
rms = librosa.feature.rms(y=y, frame_length=frame_length, hop_length=hop_length)[0]
rms_times = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop_length)
rms_db = librosa.amplitude_to_db(rms, ref=np.max)

# HPSS for harmonic vs percussive energy
y_harm, y_perc = librosa.effects.hpss(y)
rms_harm = librosa.feature.rms(y=y_harm, frame_length=frame_length, hop_length=hop_length)[0]
rms_perc = librosa.feature.rms(y=y_perc, frame_length=frame_length, hop_length=hop_length)[0]
rms_harm_db = librosa.amplitude_to_db(rms_harm, ref=np.max)
rms_perc_db = librosa.amplitude_to_db(rms_perc, ref=np.max)

# Stereo mid/side analysis (to see backing/width changes)
mid = 0.5 * (y_stereo[0] + y_stereo[1])
side = 0.5 * (y_stereo[0] - y_stereo[1])
rms_mid = librosa.feature.rms(y=mid, frame_length=frame_length, hop_length=hop_length)[0]
rms_side = librosa.feature.rms(y=side, frame_length=frame_length, hop_length=hop_length)[0]

# Spectral centroid & flatness (helps distinguish applause vs music)
centroid = librosa.feature.spectral_centroid(y=y, sr=sr, hop_length=hop_length)[0]
flatness = librosa.feature.spectral_flatness(y=y, hop_length=hop_length)[0]

# 1-second binned energy table
sec_bins = []
for s in range(int(np.ceil(duration))):
    mask = (rms_times >= s) & (rms_times < s + 1)
    if not np.any(mask):
        continue
    sec_bins.append({
        "sec": s,
        "rms_norm": round(float(np.mean(rms[mask]) / np.max(rms)), 4),
        "rms_db": round(float(np.mean(rms_db[mask])), 2),
        "rms_peak_db": round(float(np.max(rms_db[mask])), 2),
        "perc_norm": round(float(np.mean(rms_perc[mask]) / np.max(rms_perc)), 4),
        "side_ratio": round(float(np.mean(rms_side[mask]) / (np.mean(rms_mid[mask]) + 1e-9)), 3),
        "centroid": round(float(np.mean(centroid[mask])), 1),
        "flatness": round(float(np.mean(flatness[mask])), 5),
    })

# Global peak (both RMS window peak and smoothed 0.5s peak and instantaneous sample peak)
peak_rms_idx = int(np.argmax(rms))
peak_rms_time = float(rms_times[peak_rms_idx])

# Smoothed RMS (0.5s moving average)
win_frames = int(0.5 * sr / hop_length)
rms_smooth = np.convolve(rms, np.ones(win_frames) / win_frames, mode="same")
peak_smooth_idx = int(np.argmax(rms_smooth))
peak_smooth_time = float(rms_times[peak_smooth_idx])

# Top 10 local energy peaks (separated by at least 3s)
from scipy.signal import find_peaks
min_dist = int(3.0 * sr / hop_length)
p_idx, p_props = find_peaks(rms_smooth, distance=min_dist, prominence=0.02 * np.max(rms_smooth))
top_peaks = sorted(
    [{"time": round(float(rms_times[i]), 3), "rms_norm": round(float(rms_smooth[i] / np.max(rms_smooth)), 4), "rms_db": round(float(librosa.amplitude_to_db(rms_smooth[i], ref=np.max(rms_smooth))), 2)} for i in p_idx],
    key=lambda x: -x["rms_norm"]
)[:15]

# Silence / low-energy dips (between 1s and 195s)
# Compute 0.3s smoothed RMS
win_short = int(0.3 * sr / hop_length)
rms_short = np.convolve(rms, np.ones(win_short) / win_short, mode="same")
rms_short_db = librosa.amplitude_to_db(rms_short, ref=np.max)

# Find local minima (dips) that are notably quiet
dip_idx, _ = find_peaks(-rms_short_db, distance=int(2.0 * sr / hop_length), prominence=4.0)
dips = []
for i in dip_idx:
    t = float(rms_times[i])
    if 1.0 < t < duration - 2.0 and rms_short_db[i] < -16.0:
        dips.append({
            "time": round(t, 3),
            "db": round(float(rms_short_db[i]), 2),
        })

# Detailed timeline around key transitions & outro (175s to end)
# Onsets in the entire song & especially 175s-199s
onset_frames = librosa.onset.onset_detect(onset_envelope=onset_env, sr=sr, hop_length=hop_length, backtrack=False)
onset_times = librosa.frames_to_time(onset_frames, sr=sr, hop_length=hop_length)
onset_strengths = onset_env[onset_frames]

outro_onsets = []
for t, st in zip(onset_times, onset_strengths):
    if t >= 175.0:
        # check local rms_db and flatness around this onset
        f_idx = int(np.argmin(np.abs(rms_times - t)))
        outro_onsets.append({
            "time": round(float(t), 3),
            "strength": round(float(st), 3),
            "rms_db": round(float(rms_db[f_idx]), 2),
            "perc_norm": round(float(rms_perc[f_idx] / np.max(rms_perc)), 4),
            "flatness": round(float(flatness[f_idx]), 5),
        })

# Also fine-grained 0.25s grid from 180s to end to pinpoint last musical hit vs applause
outro_grid = []
for t in np.arange(180.0, duration, 0.25):
    mask = (rms_times >= t) & (rms_times < t + 0.25)
    if not np.any(mask):
        continue
    outro_grid.append({
        "t": round(float(t), 2),
        "db": round(float(np.mean(rms_db[mask])), 2),
        "harm_db": round(float(np.mean(rms_harm_db[mask])), 2),
        "perc_db": round(float(np.mean(rms_perc_db[mask])), 2),
        "flat": round(float(np.mean(flatness[mask])), 5),
        "cent": round(float(np.mean(centroid[mask])), 0),
    })

# Fine-grained 0.25s grid around quiet pauses: 0-20s, 60-72s, 114-124s, 141-152s
pause_windows = {}
for name, (a, b) in [("intro_0_18", (0, 18)), ("gap1_60_70", (60, 70)), ("gap2_114_124", (114, 124)), ("gap3_141_151", (141, 151))]:
    rows = []
    for t in np.arange(a, b, 0.25):
        mask = (rms_times >= t) & (rms_times < t + 0.25)
        if not np.any(mask):
            continue
        rows.append({
            "t": round(float(t), 2),
            "db": round(float(np.mean(rms_db[mask])), 2),
            "perc_db": round(float(np.mean(rms_perc_db[mask])), 2),
        })
    pause_windows[name] = rows

result = {
    "sr": int(sr),
    "duration": round(float(duration), 3),
    "tempo_default": round(tempo_val, 2),
    "tempo_start72": round(float(np.atleast_1d(tempo_slow)[0]), 2),
    "tempo_start140": round(float(np.atleast_1d(tempo_fast)[0]), 2),
    "tempo_rhythmic_120_185_default": round(float(np.atleast_1d(tempo_rhythmic)[0]), 2),
    "tempo_rhythmic_120_185_start72": round(float(np.atleast_1d(tempo_rhythmic_slow)[0]), 2),
    "local_tempos": local_tempos,
    "beat_count_default": len(beat_times),
    "beat_times_default": [round(float(x), 3) for x in beat_times],
    "beat_times_start72": [round(float(x), 3) for x in librosa.frames_to_time(beats_slow, sr=sr, hop_length=hop_length)],
    "peak_rms_frame_time": round(peak_rms_time, 3),
    "peak_rms_smooth_05s_time": round(peak_smooth_time, 3),
    "top_peaks": top_peaks,
    "dips": dips,
    "outro_onsets": outro_onsets,
    "outro_grid": outro_grid,
    "pause_windows": pause_windows,
    "sec_bins": sec_bins,
}

with open(OUT_JSON, "w", encoding="utf-8") as f:
    json.dump(result, f, ensure_ascii=False, indent=2)

print("Summary:")
print(f"Tempo default: {result['tempo_default']} BPM | start72: {result['tempo_start72']} BPM | start140: {result['tempo_start140']} BPM")
print(f"Rhythmic (120-185s) default: {result['tempo_rhythmic_120_185_default']} BPM | start72: {result['tempo_rhythmic_120_185_start72']} BPM")
print(f"Peak RMS frame: {result['peak_rms_frame_time']}s | Peak 0.5s smooth: {result['peak_rms_smooth_05s_time']}s")
print("Top 8 peaks:", top_peaks[:8])
print("Dips (<-16 dB):", dips)
print("Saved JSON to", OUT_JSON)
