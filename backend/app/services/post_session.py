from pathlib import Path
import json
import re

# Replacement for deleted app.processing.text.normalize
def normalize_text(text: str) -> str:
    """
    Basic text normalization to replace the deleted module.
    - Standardizes whitespace
    - Removes zero-width characters
    """
    if not text:
        return ""
    # Replace non-breaking spaces and other common issues
    text = text.replace('\u00a0', ' ').replace('\u200b', '')
    # Collapse multiple spaces
    text = re.sub(r'\s+', ' ', text)
    return text.strip()

from app.services.audio_feature import (
    extract_audio_features,
    audio_features_as_text,
)


def prepare_inputs_for_inference(session_id: str):
    base = Path(f"app/sessions/{session_id}/finalized")

    if not base.exists():
        raise FileNotFoundError(f"Finalized folder not found for session {session_id}")

    audio_path = base / "speech_audio.wav"
    # prefer speech_transcript.txt (finalized) and fall back if needed
    raw_text_path = base / "speech_transcript.txt"
    normalized_text_path = base / "normalized_transcript.txt"
    audio_features_path = base / "audio_features.json"
    final_text_path = base / "final_input_to_model.txt"

    missing = []
    if not audio_path.exists():
        missing.append(str(audio_path))
    if not raw_text_path.exists():
        missing.append(str(raw_text_path))
    if missing:
        raise FileNotFoundError(f"Missing finalized files for session {session_id}: {', '.join(missing)}")

    # PHASE 1 — Text normalization
    raw_text = raw_text_path.read_text(encoding="utf-8", errors="ignore")
    normalized_text = normalize_text(raw_text)
    # Save normalized transcript separately
    normalized_text_path.write_text(normalized_text, encoding="utf-8")

    # PHASE 2 — Audio enrichment
    audio_features = extract_audio_features(audio_path)
    # Save audio features as JSON
    try:
        audio_features_path.write_text(json.dumps(audio_features, indent=2), encoding="utf-8")
    except Exception:
        # fallback: write a simple repr
        audio_features_path.write_text(str(audio_features), encoding="utf-8")

    audio_text = audio_features_as_text(audio_features)

    # Combine into final input file for model
    final_text = normalized_text + "\n\n" + audio_text
    final_text_path.write_text(final_text, encoding="utf-8")