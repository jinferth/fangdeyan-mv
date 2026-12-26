import json
import numpy as np
import librosa

AUDIO_PATH = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\.user_uploaded\uploaded_media_1798125738811.flac"
JSON_PATH = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\scratch\librosa_analysis.json"

with open(JSON_PATH, encoding="utf-8") as f:
    d = json.load(f)

print("=== LOCAL TEMPOS ===")
for x in d["local_tempos"]:
    print(f"  {x['start']:3d}s-{x['end']:3d}s: {x['bpm']} BPM")

print("\n=== PER-SECOND ENERGY PROFILE ===")
for b in d["sec_bins"]:
    bar = "#" * int(b["rms_norm"] * 28)
    print(f"{b['sec']:3d}s ({b['sec']//60}:{b['sec']%60:02d}) | rms={b['rms_norm']:.3f} ({b['rms_db']:6.2f}dB, pk={b['rms_peak_db']:6.2f}dB) | perc={b['perc_norm']:.3f} | side={b['side_ratio']:.2f} | flat={b['flatness']:.4f} | {bar}")

print("\n=== PAUSE WINDOWS ===")
for k, rows in d["pause_windows"].items():
    print(f"-- {k} --")
    for r in rows:
        print(f"  {r['t']:6.2f}s: db={r['db']:6.2f}, perc_db={r['perc_db']:6.2f}")

print("\n=== OUTRO GRID (180s-199s) ===")
for r in d["outro_grid"]:
    print(f"  {r['t']:6.2f}s: db={r['db']:6.2f} | harm={r['harm_db']:6.2f} | perc={r['perc_db']:6.2f} | flat={r['flat']:.5f} | cent={r['cent']:5.0f}")

print("\n=== OUTRO ONSETS (>175s, strength>1.5) ===")
for o in d["outro_onsets"]:
    if o["strength"] > 1.5:
        print(f"  t={o['time']:7.3f}s | str={o['strength']:5.2f} | db={o['rms_db']:6.2f} | perc={o['perc_norm']:.3f} | flat={o['flatness']:.5f}")

# High-precision check of global peaks and last musical accent
y_stereo, sr = librosa.load(AUDIO_PATH, sr=None, mono=False)
y = librosa.to_mono(y_stereo)
hop = 512
rms = librosa.feature.rms(y=y, frame_length=2048, hop_length=hop)[0]
rms_t = librosa.frames_to_time(np.arange(len(rms)), sr=sr, hop_length=hop)
rms_db = librosa.amplitude_to_db(rms, ref=np.max)

# Check 1.0s and 2.0s smoothed RMS peaks
for win_sec in [0.5, 1.0, 2.0]:
    w = int(win_sec * sr / hop)
    sm = np.convolve(rms, np.ones(w)/w, mode="same")
    idx = int(np.argmax(sm))
    print(f"\nMax {win_sec}s-smoothed RMS at t={rms_t[idx]:.3f}s ({int(rms_t[idx]//60)}:{rms_t[idx]%60:05.2f}), val={sm[idx]/np.max(rms):.4f}")
    # Also find top 5 distinct regions (>=8s apart)
    from scipy.signal import find_peaks
    pks, _ = find_peaks(sm, distance=int(8.0 * sr / hop))
    top5 = sorted(pks, key=lambda i: -sm[i])[:6]
    for rank, i in enumerate(top5, 1):
        print(f"  #{rank}: t={rms_t[i]:7.3f}s ({int(rms_t[i]//60)}:{rms_t[i]%60:05.2f}) norm={sm[i]/sm[idx]:.4f} ({librosa.amplitude_to_db(sm[i], ref=sm[idx]):+.2f} dB)")

# Inspect exact frame-by-frame transients around 188s-196s for the final heavy accent
print("\n=== FINE TRANSIENTS 188s-196s (every 0.1s) ===")
y_harm, y_perc = librosa.effects.hpss(y)
rms_p = librosa.feature.rms(y=y_perc, frame_length=2048, hop_length=hop)[0]
rms_h = librosa.feature.rms(y=y_harm, frame_length=2048, hop_length=hop)[0]
oe = librosa.onset.onset_strength(y=y, sr=sr, hop_length=hop)
oe_p = librosa.onset.onset_strength(y=y_perc, sr=sr, hop_length=hop)
for t in np.arange(188.0, 196.0, 0.1):
    m = (rms_t >= t) & (rms_t < t + 0.1)
    if np.any(m):
        print(f"  {t:6.2f}s | db={np.max(rms_db[m]):6.2f} | harm={np.max(rms_h[m])/np.max(rms_h):.3f} | perc={np.max(rms_p[m])/np.max(rms_p):.3f} | oe={np.max(oe[m]):5.2f} | oe_p={np.max(oe_p[m]):5.2f}")

# Find exact peak of final hit between 190s and 196s
mask_fin = (rms_t >= 190.0) & (rms_t <= 195.0)
fin_indices = np.where(mask_fin)[0]
best_oe_p = fin_indices[np.argmax(oe_p[fin_indices])]
best_perc = fin_indices[np.argmax(rms_p[fin_indices])]
best_rms = fin_indices[np.argmax(rms[fin_indices])]
print(f"\nFinal hit candidates (190-195s):")
print(f"  Max percussive onset strength: t={rms_t[best_oe_p]:.3f}s (oe_p={oe_p[best_oe_p]:.2f}, db={rms_db[best_oe_p]:.2f})")
print(f"  Max percussive RMS:            t={rms_t[best_perc]:.3f}s (perc_norm={rms_p[best_perc]/np.max(rms_p):.3f}, db={rms_db[best_perc]:.2f})")
print(f"  Max total RMS:                 t={rms_t[best_rms]:.3f}s (db={rms_db[best_rms]:.2f})")
