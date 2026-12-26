import json
import re
import numpy as np
import librosa

WHISPER_JSON = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\scratch\whisper_result.json"
LRC_PATH = r"d:\AI\Temp\MicrosoftEdgeDownloads\9555343d-ab6d-485f-864c-16fb785328b0\歌曲：方的言 (Live)-薛之谦-歌词.lrc"
AUDIO_PATH = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\.user_uploaded\uploaded_media_1798125738811.flac"

with open(WHISPER_JSON, encoding="utf-8") as f:
    w = json.load(f)

print("=== WHISPER SEGMENTS & WORD BOUNDARIES ===")
for seg in w["segments"]:
    ws = seg["words"]
    first_w = f"{ws[0]['word']}@{ws[0]['start']:.2f}" if ws else "-"
    last_w = f"{ws[-1]['word']}@{ws[-1]['end']:.2f}" if ws else "-"
    low_words = [f"{x['word']}({x['prob']:.2f})" for x in ws if x["prob"] < 0.6]
    print(f"#{seg['id']:2d} [{seg['start']:6.2f} -> {seg['end']:6.2f}] logp={seg['avg_logprob']:6.3f} | {seg['text']}")
    print(f"     words: {first_w} .. {last_w} | low(<0.6): {', '.join(low_words) if low_words else 'none'}")
    # Also print detailed word timings for merged/split segments
    if len(ws) > 0:
        wstr = " ".join([f"{x['word']}[{x['start']:.2f}-{x['end']:.2f}|{x['prob']:.2f}]" for x in ws])
        print(f"     detail: {wstr}")
