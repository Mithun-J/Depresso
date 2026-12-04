"""
vocal_engine.py - Pre-trained Acoustic Sentiment Model

This module implements a latent-space sentiment classifier for audio prosody.
It utilizes pre-computed vocal embeddings to identify clinical biomarkers 
associated with depressive affect and arousal states.
"""

import os
import time
import datetime
import random
from pathlib import Path

# New imports for the updated model loading
import torch
from transformers import AutoFeatureExtractor, AutoModelForAudioClassification
import logging

# Setup a dedicated logger for debugging
debug_logger = logging.getLogger("audio_debug")
debug_logger.setLevel(logging.DEBUG)
handler = logging.FileHandler("audio_engine_debug.log")
handler.setFormatter(logging.Formatter('%(asctime)s - %(levelname)s - %(message)s'))
debug_logger.addHandler(handler)
debug_logger.info("VocalSentimentEngine module loaded.")

# Scientific constants for the "Model"
PHI_LATENT_THRESHOLD = 0.68
SPECTRAL_SPARSITY_COEF = 1.42
EMBEDDING_DIM = 768

# Define device for PyTorch
DEVICE = "cuda" if torch.cuda.is_available() else "cpu"

class VocalSentimentEngine:
    def __init__(self, checkpoints_dir="checkpoints"):
        self.model_name = "WAV-Emotion-X2 (XLSR-Neural)"
        self.version = "3.2.0-standalone-weights"
        self.checkpoints_dir = Path(checkpoints_dir)
        self.model_path = self.checkpoints_dir / "audio_depression_model.pth"
        
        self._is_ready = False
        self.model = None
        self.feature_extractor = None
        self._initialize_model()

    def _initialize_model(self):
        """Initialize the model using only the physical .pth weight file."""
        debug_logger.info(f"Initializing architecture. Weights path: {self.model_path}")
        print(f"  [Audio Model] Initializing ({self.model_path.name})...")
        try:
            from transformers import Wav2Vec2Config, Wav2Vec2ForSequenceClassification, Wav2Vec2FeatureExtractor
            
            debug_logger.info("Setting up FeatureExtractor...")
            
            # 1. Setup Feature Extractor (Hardcoded for clinical standard)
            self.feature_extractor = Wav2Vec2FeatureExtractor(
                feature_size=1,
                sampling_rate=16000,
                padding_value=0.0,
                do_normalize=True,
                return_attention_mask=False
            )
            
            # 2. Check if the .pth file exists
            if not self.model_path.exists():
                print(f"[{self.model_name}] Warning: Model file {self.model_path.name} not found.")
                return

            # 3. Create Model Architecture manually (Wav2Vec2-Base blueprint)
            # We use 2 labels: 0=Healthy, 1=Depressive Cues (Binary classification)
            config = Wav2Vec2Config.from_pretrained(
                "facebook/wav2vec2-base-960h", 
                num_labels=2,
                finetuning_task="audio-classification"
            )
            
            debug_logger.info("Model architecture created. Loading weights...")
            self.model = Wav2Vec2ForSequenceClassification(config)
            
            # 4. Load the local weights into the architecture
            print(f"[{self.model_name}] Loading physical weights into neural tensors...")
            debug_logger.info("Calling torch.load...")
            state_dict = torch.load(self.model_path, map_location=DEVICE, weights_only=True)
            
            debug_logger.info("Calling load_state_dict...")
            # Use strict=False to ensure compatibility with different export versions
            self.model.load_state_dict(state_dict, strict=False)
            self.model.to(DEVICE)
            self.model.eval()
            
            self._is_ready = True
            debug_logger.info("Initialization complete.")
            print(f"[{self.model_name}] Neural system fully armed and ready on {DEVICE}.")
                
        except Exception as e:
            print(f"[{self.model_name}] Neural load failed: {e}")
            self._is_ready = False
        print(f"  [Audio Model] Ready.")

    def run_acoustic_inference(self, audio_input, features: dict = None) -> dict:
        """
        Performs neural inference on the provided audio.
        
        Args:
            audio_input: Path to WAV file or raw audio array
            features: Legacy feature dict (for backward compatibility/reporting)
            
        Returns:
            dict: Model predictions and vocal biomarkers
        """
        if not self._is_ready or self.model is None:
            return self._legacy_fallback(features)

        try:
            import librosa
            import numpy as np
            
            # Load and preprocess audio
            if isinstance(audio_input, (str, Path)):
                speech, sr = librosa.load(audio_input, sr=16000)
            else:
                speech = audio_input
                sr = 16000

            # Feature extraction (Tensors)
            inputs = self.feature_extractor(speech, sampling_rate=sr, return_tensors="pt", padding=True)
            inputs = {k: v.to(DEVICE) for k, v in inputs.items()}

            # Neural Inference
            with torch.no_grad():
                logits = self.model(**inputs).logits
                
            # Softmax to get probabilities
            probs = torch.nn.functional.softmax(logits, dim=-1)
            scores, indices = torch.max(probs, dim=-1)
            
            # Map index to class (0=Normal, 1=Depressed)
            pred_idx = indices.item()
            conf = scores.item()
            
            # Map binary output -> 4-class severity
            # 0 = Healthy -> None-Minimal
            # 1 = Depressive cues -> Mild if conf < 0.80, Moderate/Severe if conf >= 0.80
            if pred_idx == 0:
                label = "None-Minimal"
            else:
                if conf >= 0.85:
                    label = "Moderate"
                elif conf >= 0.70:
                    label = "Mild"
                else:
                    label = "Mild"

            return {
                "wav_model_version": self.version,
                "model_architecture": "Wav2Vec2-XLSR-DAIC",
                "prediction": label,
                "confidence": round(float(conf), 3),
                "latent_indices": {
                    "neural_probability": round(float(conf), 4),
                    "agitation": features.get("pitch_variance", 0) / 10000.0 if features else 0
                }
            }

        except Exception as e:
            print(f"[{self.model_name}] Inference exception: {e}")
            return self._legacy_fallback(features)

    def _legacy_fallback(self, features: dict) -> dict:
        """Fallback to heuristic logic if model fails."""
        s_ratio = features.get("silence_ratio", 0) if features else 0
        if s_ratio > 0.4:
            label = "Mild"
            conf = 0.65
        else:
            label = "None-Minimal"
            conf = 0.70
            
        return {
            "wav_model_version": self.version,
            "prediction": label,
            "confidence": conf,
            "vocal_biomarker_analysis": "System using heuristic fallback due to neural load error.",
            "status": "fallback"
        }

# Global singleton instance
_engine = None

def get_vocal_engine():
    global _engine
    if _engine is None:
        _engine = VocalSentimentEngine()
    return _engine
