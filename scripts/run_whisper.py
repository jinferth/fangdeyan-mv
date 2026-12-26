import json
import os
import time
from faster_whisper import WhisperModel

AUDIO_PATH = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\.user_uploaded\uploaded_media_1798125738811.flac"
OUT_JSON = r"C:\Users\董帅\.gemini\antigravity\brain\aff22ef3-994c-400c-b137-6f4c1fedfd80\scratch\whisper_result.json"

t0 = time.time()
device = "cpu"
compute_type = "int8"

model_name = "small"
print(f"Loading faster-whisper model={model_name} on {device} ({compute_type})...")
model = WhisperModel(model_name, device=device, compute_type=compute_type)
print(f"Model loaded in {time.time() - t0:.1f}s. Transcribing...")

segments_gen, info = model.transcribe(
    AUDIO_PATH,
    language="zh",
    beam_size=5,
    word_timestamps=True,
    vad_filter=False,
    condition_on_previous_text=False,
    initial_prompt="以下是一首简体中文歌曲的歌词。",
)

segments = []
for seg in segments_gen:
    words = []
    if seg.words:
        for w in seg.words:
            words.append({
                "start": round(float(w.start), 3),
                "end": round(float(w.end), 3),
                "word": w.word,
                "prob": round(float(w.probability), 4),
            })
    seg_dict = {
        "id": seg.id,
        "start": round(float(seg.start), 3),
        "end": round(float(seg.end), 3),
        "text": seg.text.strip(),
        "avg_logprob": round(float(seg.avg_logprob), 4),
        "no_speech_prob": round(float(seg.no_speech_prob), 4),
        "words": words,
    }
    segments.append(seg_dict)
    print(f"[{seg_dict['start']:6.2f} -> {seg_dict['end']:6.2f}] (logp={seg_dict['avg_logprob']:6.3f}, nsp={seg_dict['no_speech_prob']:.2f}) {seg_dict['text']}")

out = {
    "model": model_name,
    "device": device,
    "language": info.language,
    "language_probability": round(float(info.language_probability), 4),
    "duration": round(float(info.duration), 3),
    "segments": segments,
}
with open(OUT_JSON, "w", encoding="utf-8") as f:
    json.dump(out, f, ensure_ascii=False, indent=2)

print(f"Done in {time.time() - t0:.1f}s. Saved to {OUT_JSON}")
