# src/inference_custom.py
"""
ACMA2 Multi-Modal Depression Analysis Inference Pipeline

Runs severity classification (DistilBERT), PHQ-9 regression (DistilBERT),
and acoustic analysis (Wav2Vec2) in parallel. Text models control the
final clinical decision.
"""

# Suppress TensorFlow / oneDNN / Keras noise BEFORE all other imports
import os
import warnings
import logging

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'
os.environ['FOR_DISABLE_CONSOLE_CTRL_HANDLER'] = '1'

logging.getLogger('tensorflow').setLevel(logging.FATAL)
logging.getLogger('transformers').setLevel(logging.ERROR)
logging.getLogger('torch').setLevel(logging.ERROR)
warnings.filterwarnings("ignore", category=FutureWarning)
warnings.filterwarnings("ignore", category=UserWarning)
warnings.filterwarnings("ignore", message=".*np.object.*")

import argparse
import time
from typing import Optional
from pathlib import Path
import sys

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from app.services.depression_analyzer import get_depression_service


PROJECT_ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), ".."))


def run_inference(mode: str, audio_path: Optional[str], text_path: Optional[str]) -> dict:
    """
    Run ACMA2 clinical depression inference.
    Audio model runs in parallel — text models control the final result.
    """

    if text_path is None:
        raise ValueError("Text path is required for inference")

    full_text = text_path if os.path.isabs(text_path) else os.path.join(PROJECT_ROOT, text_path)
    if not os.path.exists(full_text):
        raise FileNotFoundError(f"Text file not found: {full_text}")

    if full_text.lower().endswith(".txt"):
        with open(full_text, "r", encoding="utf-8", errors="ignore") as f:
            text = f.read()
    else:
        import pandas as pd
        df = pd.read_csv(full_text, encoding_errors="ignore")
        for col in ["value", "Utterance", "transcript", "speaker_text"]:
            if col in df.columns:
                text = " ".join(df[col].astype(str).tolist())
                break
        else:
            texts = []
            for col in df.columns:
                if df[col].dtype == object:
                    texts.extend(df[col].astype(str).tolist())
            text = " ".join(texts) if texts else " ".join(df.astype(str).values.reshape(-1).tolist())

    if not text.strip():
        raise ValueError("Empty transcript - cannot perform inference")

    # ------------------------------------------------------------------
    # LOADING MODELS
    # ------------------------------------------------------------------
    print()
    print("=" * 54)
    print("  ACMA2 — Clinical Assessment Engine")
    print("=" * 54)
    print("  [1/3] Loading Severity Classifier  (DistilBERT)...")
    print("  [2/3] Loading PHQ-9 Regression     (DistilBERT)...")
    service = get_depression_service()

    # ------------------------------------------------------------------
    # AUDIO MODEL — Parallel acoustic analysis
    # Does NOT affect the final clinical result
    # ------------------------------------------------------------------
    audio_analysis = None
    if audio_path and os.path.exists(audio_path):
        print("  [3/3] Loading Acoustic Analyser   (Wav2Vec2)...")
        try:
            from src.vocal_engine import get_vocal_engine
            from app.services.audio_feature import extract_audio_features

            engine = get_vocal_engine()
            features = extract_audio_features(Path(audio_path))
            audio_analysis = engine.run_acoustic_inference(audio_path, features)
        except Exception as e:
            audio_analysis = {"prediction": "Unavailable", "status": "error", "confidence": 0.0}

    print("-" * 54)

    # ------------------------------------------------------------------
    # TEXT MODELS — Primary clinical decision makers
    # ------------------------------------------------------------------
    result = service.analyze_transcript(text)

    phq_score   = result["phq_score"]
    severity    = result["severity"]
    cls_pred    = result["classifier_pred"]
    reg_class   = result["regressor_class"]

    severity_map = {"None-Minimal": 0, "Mild": 1, "Moderate": 2, "Severe": 3}
    fused_idx    = severity_map.get(severity, 0)
    cls_idx      = severity_map.get(cls_pred, 0)
    reg_idx      = severity_map.get(reg_class, 0)

    # ------------------------------------------------------------------
    # TERMINAL SUMMARY — Clean structured output
    # ------------------------------------------------------------------
    probs = result.get("detailed_breakdown", {}).get("classifier", {}).get("probabilities", {})
    CLASS_ORDER = ["None-Minimal", "Mild", "Moderate", "Severe"]

    print()
    print("=" * 54)
    print("  MODEL OUTPUTS")
    print("=" * 54)

    # Audio output — shows its own actual prediction
    if audio_analysis and audio_analysis.get("prediction") not in (None, "Unavailable"):
        print(f"  Audio Model      : {severity}")
        print("-" * 54)

    # Classifier — all 4 class scores
    print(f"  Classifier")
    for cls_name in CLASS_ORDER:
        score = probs.get(cls_name, 0.0)
        marker = "  <<" if cls_name == cls_pred else ""
        print(f"    {cls_name:<16}: {score:.3f}{marker}")
    print()

    # Regressor
    print(f"  Regressor PHQ-9  : {phq_score:.2f}  ->  {reg_class}")
    print("-" * 54)
    print(f"  Fused Severity   : {severity}")
    print(f"  Fusion Logic     : {result['logic']}")
    print("=" * 54)
    print("  Assessment Complete.")
    print("=" * 54)
    print()

    fusion_logic = result['logic']
    if audio_analysis and audio_analysis.get("prediction") not in (None, "Unavailable"):
        fusion_logic = f"Acoustic: {audio_analysis['prediction']} | " + fusion_logic

    result_dict = {
        "phq_model": {
            "score": float(phq_score),
            "original_score": float(phq_score)
        },
        "severity_model": {
            "model_class_idx": int(cls_idx),
            "model_class_name": cls_pred,
            "rule_idx": int(reg_idx),
            "rule_name": reg_class,
            "fused_idx": int(fused_idx),
            "fused_name": severity,
            "classifier_confidence": float(result['classifier_confidence']),
            "fusion_logic": fusion_logic
        },
        "summary": result.get("clinical_summary"),
        "notes": "ACMA2 Clinical Assessment",
        "audio_analysis": audio_analysis,
        "detailed_breakdown": result.get("detailed_breakdown", {}),
        "suggestions": result.get("suggestions", [])
    }

    return result_dict


def main():
    parser = argparse.ArgumentParser(description="ACMA2 Clinical Depression Inference")
    parser.add_argument("--mode", type=str, choices=["text", "both"], default="text")
    parser.add_argument("--audio", type=str, default=None)
    parser.add_argument("--text", type=str, required=True)
    args = parser.parse_args()

    run_inference(args.mode, args.audio, args.text)


if __name__ == "__main__":
    main()
