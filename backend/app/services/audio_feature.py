import librosa
import numpy as np
from pathlib import Path


def extract_audio_features(wav_path: Path) -> dict:
    y, sr = librosa.load(wav_path, sr=16000)

    duration = librosa.get_duration(y=y, sr=sr)

    # Guard against empty/zero-length audio to avoid division-by-zero and other errors
    if y is None or getattr(y, "size", 0) == 0 or duration == 0:
        return {
            "duration_sec": 0.0,
            "silence_ratio": 1.0,
            "energy_variance": 0.0,
            "pitch_variance": 0.0,
        }

    rms = librosa.feature.rms(y=y)[0]
    energy_variance = float(np.var(rms))

    intervals = librosa.effects.split(y, top_db=30)
    voiced = sum((end - start) for start, end in intervals) / sr
    silence_ratio = 1.0 - (voiced / duration)

    pitches, _ = librosa.piptrack(y=y, sr=sr)
    pitch_vals = pitches[pitches > 0]
    pitch_variance = float(np.var(pitch_vals)) if len(pitch_vals) else 0.0

    return {
        "duration_sec": round(duration, 2),
        "silence_ratio": round(silence_ratio, 3),
        "energy_variance": round(energy_variance, 4),
        "pitch_variance": round(pitch_variance, 2),
    }


def audio_features_as_text(features: dict) -> str:
    return (
        "Speech characteristics summary:\n"
        f"- Total speaking duration: {features['duration_sec']} seconds\n"
        f"- Silence ratio: {features['silence_ratio']}\n"
        f"- Energy variance: {features['energy_variance']}\n"
        f"- Pitch variance: {features['pitch_variance']}"
    )