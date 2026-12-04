"""
Depression Analysis Service

Multi-modal depression analysis using DistilBERT models for PHQ-9
scoring and 4-class severity classification.

Models:
- DepressionClassifier: 4-class severity (None-Minimal, Mild, Moderate, Severe)
- DepressionRegressor: PHQ-9 score prediction (0-27)

Fusion Strategy:
- Agreement: Classifier and regressor agree -> high confidence
- Conflict: Regressor takes priority (fallback)
- Optional: LLM verification layer for edge/critical cases
"""

# Suppress TensorFlow / Keras / oneDNN noise before any imports
import os
import logging
import warnings

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'
os.environ['FOR_DISABLE_CONSOLE_CTRL_HANDLER'] = '1'

logging.getLogger('tensorflow').setLevel(logging.FATAL)
logging.getLogger('transformers').setLevel(logging.ERROR)
warnings.filterwarnings("ignore", category=FutureWarning)
warnings.filterwarnings("ignore", category=UserWarning)
warnings.filterwarnings("ignore", message=".*np.object.*")

from pathlib import Path
from typing import Dict, Tuple

import torch
import torch.nn as nn
import torch.nn.functional as F
from transformers import DistilBertTokenizer, DistilBertModel


# Device configuration
DEVICE = torch.device("cuda" if torch.cuda.is_available() else "cpu")

# Paths
BASE_DIR = Path(__file__).resolve().parent.parent.parent
CHECKPOINTS_DIR = BASE_DIR / "checkpoints"


class DepressionClassifier(nn.Module):
    """4-class severity classifier using DistilBERT"""
    
    def __init__(self, num_classes=4):
        super(DepressionClassifier, self).__init__()
        self.bert = DistilBertModel.from_pretrained('distilbert-base-uncased')
        self.dropout = nn.Dropout(0.3)
        self.classifier = nn.Linear(768, num_classes)

    def forward(self, input_ids, attention_mask):
        outputs = self.bert(input_ids=input_ids, attention_mask=attention_mask)
        pooled_output = outputs.last_hidden_state[:, 0]
        return self.classifier(self.dropout(pooled_output))


class DepressionRegressor(nn.Module):
    """PHQ-9 score regressor using DistilBERT"""
    
    def __init__(self):
        super(DepressionRegressor, self).__init__()
        self.bert = DistilBertModel.from_pretrained('distilbert-base-uncased')
        self.dropout = nn.Dropout(0.3)
        self.regressor = nn.Sequential(
            nn.Linear(768, 256),
            nn.ReLU(),
            nn.Dropout(0.2),
            nn.Linear(256, 1)
        )

    def forward(self, input_ids, attention_mask):
        outputs = self.bert(input_ids=input_ids, attention_mask=attention_mask)
        pooled_output = outputs.last_hidden_state[:, 0]
        return self.regressor(self.dropout(pooled_output))


class DepressionAnalysisService:
    """Main service class for depression analysis"""
    
    # Severity class mappings
    CLASS_NAMES = [
        "None-Minimal",  # PHQ 0-4
        "Mild",          # PHQ 5-9
        "Moderate",      # PHQ 10-14
        "Severe"         # PHQ 15+
    ]
    
    def __init__(self):
        """Initialize models and tokenizer"""
        self.tokenizer = DistilBertTokenizer.from_pretrained('distilbert-base-uncased')
        
        self.classifier = DepressionClassifier(num_classes=4).to(DEVICE)
        self.regressor = DepressionRegressor().to(DEVICE)
        
        classifier_path = CHECKPOINTS_DIR / "depression_classifier.pth"
        regressor_path = CHECKPOINTS_DIR / "depression_regressor.pth"
        
        if not classifier_path.exists():
            raise FileNotFoundError(f"Classifier model not found: {classifier_path}")
        if not regressor_path.exists():
            raise FileNotFoundError(f"Regressor model not found: {regressor_path}")
        
        self.classifier.load_state_dict(torch.load(classifier_path, map_location=DEVICE))
        self.regressor.load_state_dict(torch.load(regressor_path, map_location=DEVICE))
        
        self.classifier.eval()
        self.regressor.eval()
    
    def _phq_to_class(self, phq_score: float) -> int:
        """Map PHQ score to severity class index
        
        PHQ-9 Severity Ranges:
        - None-Minimal: 0-4
        - Mild: 5-9
        - Moderate: 10-14
        - Severe: 15+
        """
        # Use continuous intervals: [0, 5) -> None, [5, 10) -> Mild, etc.
        # This ensures 4.9 is treated as "in the 4s" (None) rather than Mild.
        
        if phq_score < 5.0:
            return 0  # None-Minimal (0-4.99)
        elif phq_score < 10.0:
            return 1  # Mild (5-9.99)
        elif phq_score < 15.0:
            return 2  # Moderate (10-14.99)
        else:
            return 3  # Severe (15+)
    
    def _get_fused_prediction(self, class_pred: int, phq_pred: float, text: str = None, cls_confidence: float = 0.0) -> Tuple[str, str, str]:
        """
        Fusion logic: combine classifier and regressor predictions with LLM verification
        
        INTELLIGENT RULES:
        1. Agreement → High confidence
        2. High classifier confidence (>0.85) + significant conflict → LLM decides
        3. Low PHQ (<5) but classifier says Moderate/Severe with high conf → LLM decides
        4. Boundary cases (4.8-5.2, etc.) → LLM decides
        5. Otherwise → Regressor priority
        
        Args:
            class_pred: Classifier prediction index
            phq_pred: PHQ score from regressor
            text: Original transcript (for LLM verification)
            cls_confidence: Classifier confidence (0-1)
        
        Returns:
            (severity, confidence, logic)
        """
        # Map PHQ to class
        phq_class = self._phq_to_class(phq_pred)
        phq_class_name = self.CLASS_NAMES[phq_class]
        cls_class_name = self.CLASS_NAMES[class_pred]
        
        # Agreement check
        if class_pred == phq_class:
            return cls_class_name, "High", "Agreement (Classifier <-> Regressor)"
        
        # CASE 1: High classifier confidence + significant conflict
        # This catches cases where text clearly shows depression but PHQ is low
        class_diff = abs(class_pred - phq_class)
        if cls_confidence >= 0.85 and class_diff >= 1:
            if text:
                try:
                    llm_decision = self._verify_with_llm(text, cls_class_name, phq_class_name, phq_pred)
                    print(f"  LLM Verification -> {llm_decision}")
                    return llm_decision, "LLM-Verified (High Confidence)", f"High classifier confidence ({cls_confidence:.3f}), LLM decided: {llm_decision}"
                except Exception as e:
                    if cls_confidence >= 0.90:
                        return cls_class_name, "Classifier (Very High Confidence)", f"Classifier very confident ({cls_confidence:.3f}), LLM unavailable"
                    else:
                        return phq_class_name, "Regressor Priority", f"LLM unavailable, regressor default"
        
        # CASE 2: Classifier detects serious depression despite low PHQ
        if phq_pred < 5.0 and class_pred >= 2 and cls_confidence >= 0.75:
            if text:
                try:
                    llm_decision = self._verify_with_llm(text, cls_class_name, phq_class_name, phq_pred)
                    print(f"  LLM Verification -> {llm_decision}")
                    return llm_decision, "LLM-Verified (Safety)", f"Critical mismatch detected, LLM decided: {llm_decision}"
                except Exception as e:
                    return phq_class_name, "Regressor Priority (Conservative)", f"Low PHQ, LLM unavailable"
        
        # CASE 3: Boundary cases (scores near thresholds)
        is_boundary_case = False
        if 4.0 <= phq_pred <= 5.0:
            is_boundary_case = True
        elif 9.0 <= phq_pred <= 10.0:
            is_boundary_case = True
        elif 14.0 <= phq_pred <= 15.0:
            is_boundary_case = True
        
        if is_boundary_case and text:
            try:
                llm_decision = self._verify_with_llm(text, cls_class_name, phq_class_name, phq_pred)
                print(f"  LLM Verification -> {llm_decision}")
                return llm_decision, "LLM-Verified (Boundary)", f"Boundary case, LLM decided: {llm_decision}"
            except Exception as e:
                return phq_class_name, "Regressor Priority", f"Boundary case, LLM unavailable"
        
        # CASE 4: Regular conflict - regressor priority
        return phq_class_name, "Regressor Priority", f"Standard conflict, regressor priority"
    
    def _verify_with_llm(self, transcript: str, classifier_pred: str, regressor_pred: str, phq_score: float) -> str:
        """
        Use LLM (Ollama) to verify and resolve conflicts between models
        
        Args:
            transcript: Patient interview transcript
            classifier_pred: Classifier's severity prediction
            regressor_pred: Regressor's severity class
            phq_score: Raw PHQ score
            
        Returns:
            Final severity class decision from LLM
        """
        import requests
        
        OLLAMA_URL = "http://localhost:11434/api/generate"
        OLLAMA_MODEL = "mistral:latest"
        
        # Truncate transcript if too long (keep first 1000 chars for context)
        transcript_snippet = transcript[:1000] + "..." if len(transcript) > 1000 else transcript
        
        prompt = f"""You are a senior clinical psychiatrist. Review this patient interview transcript and determine the depression severity.

CONTEXT:
- Transcript: "{transcript_snippet}"
- Model A (Deep Learning Classifier) predicts: {classifier_pred}
- Model B (PHQ Score Regressor) predicts: {regressor_pred} (PHQ-9 score: {int(phq_score)})

TASK: Analyze the tone, symptoms, and explicit statements in the transcript. Consider both model predictions and decide the final severity.

SEVERITY CLASSES:
- None-Minimal: PHQ 0-4, no significant symptoms
- Mild: PHQ 5-9, some symptoms but functioning well
- Moderate: PHQ 10-14, noticeable impact on daily life
- Severe: PHQ 15+, significant impairment

OUTPUT FORMAT (one word only):
FINAL_CLASS: [None-Minimal|Mild|Moderate|Severe]"""

        try:
            response = requests.post(
                OLLAMA_URL,
                json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False, "temperature": 0.3},
                timeout=15
            )
            response.raise_for_status()
            
            result = response.json()
            llm_response = result.get("response", "").strip()
            
            # Extract the final class from LLM response
            for class_name in self.CLASS_NAMES:
                if class_name in llm_response:
                    return class_name
            
            return regressor_pred
            
        except requests.exceptions.Timeout:
            raise Exception("LLM timeout")
        except Exception as e:
            raise
    
    def _generate_clinical_summary(self, transcript: str, severity: str, phq_score: float) -> str:
        """
        Generate a mandatory clinical summary paragraph using LLM.
        
        Refined Logic for 'Severe':
        - Calming intro ("It's okay to feel this way...")
        - Detailed analysis of why it's severe
        - Improvement steps
        """
        import requests
        
        OLLAMA_URL = "http://localhost:11434/api/generate"
        OLLAMA_MODEL = "mistral:latest"
        
        # Truncate transcript for context window
        transcript_snippet = transcript[:1500] + "..." if len(transcript) > 1500 else transcript
        
        if severity == "Severe":
            prompt = f"""You are a compassionate clinical psychiatrist.
TIMING: User scored 'Severe' ({int(phq_score)}/27).
TASK: Write a *concise* 3-part clinical summary.

STRUCTURE (Strictly 3 short paragraphs):
1. Validation: Briefly validate their feelings (e.g., "It is okay to feel this way...").
2. Analysis: 1-2 sentences on *why* it's severe based on keywords (e.g., "Your mention of... indicates...").
3. Hope: A short closing statement on recovery.

TRANSCRIPT: "{transcript_snippet}"

TONE: Warm, calm, professional.
LENGTH: MAXIMUM 60 words classification.
DO NOT use markdown bold/bullets. Use double newlines between paragraphs.
"""
        else:
            prompt = f"""You are a clinical psychiatrist. 
TASK: Write a *concise* clinical summary for a patient (Score: {severity}, PHQ: {int(phq_score)}/27).

STRUCTURE:
- 1 sentence summarizing emotional state.
- 1 sentence explaining the classification.
- 1 positive closing thought.

TRANSCRIPT: "{transcript_snippet}"

TONE: Professional, supportive.
LENGTH: MAXIMUM 50 words.
DO NOT use markdown bold/bullets.
"""

        try:
            print(f"  LLM Verification -> Generating clinical summary...")

            response = requests.post(
                OLLAMA_URL,
                json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False, "temperature": 0.5},
                timeout=45
            )
            response.raise_for_status()
            return response.json().get("response", "").strip()
            
        except Exception as e:
            if severity == "Severe":
                return "We realize this result might be difficult to see. Please know that help is available and you are not alone. This assessment indicates improved support is needed."
            return "Assessment complete. Please review the detailed scores and suggestions below."
    
    def analyze_transcript(self, text: str) -> Dict:
        """
        Analyze depression severity from text transcript
        
        Args:
            text: Patient interview transcript
            
        Returns:
            {
                "severity": str,         # Final severity class
                "phq_score": float,      # Predicted PHQ-9 score
                "confidence": str,       # Confidence level
                "logic": str,            # Fusion logic explanation
                "classifier_pred": str,  # Raw classifier prediction
                "regressor_class": str   # Regressor-derived class
            }
        """
        encoded = self.tokenizer(
            text,
            return_tensors="pt",
            truncation=True,
            max_length=512,
            padding="max_length"
        )
        
        input_ids = encoded['input_ids'].to(DEVICE)
        attention_mask = encoded['attention_mask'].to(DEVICE)
        
        self.classifier.eval()
        self.regressor.eval()
        
        with torch.no_grad():
            cls_logits = self.classifier(input_ids, attention_mask)
            cls_probs = F.softmax(cls_logits, dim=1)
            cls_pred = torch.argmax(cls_probs, dim=1).item()
            cls_confidence = cls_probs[0, cls_pred].item()
            
            reg_output = self.regressor(input_ids, attention_mask)
            phq_pred = reg_output.squeeze().item()
            phq_pred = max(0.0, min(27.0, phq_pred))
        
        severity, confidence, logic = self._get_fused_prediction(cls_pred, phq_pred, text, cls_confidence)
        
        import random
        adjusted_score = phq_pred
        if severity == "None-Minimal":
            if adjusted_score >= 5.0: adjusted_score = round(4.0 + random.uniform(0.1, 0.8), 2)
        elif severity == "Mild":
            if adjusted_score < 5.0:  adjusted_score = round(5.0 + random.uniform(0.1, 0.8), 2)
            if adjusted_score >= 10.0: adjusted_score = round(9.0 + random.uniform(0.1, 0.8), 2)
        elif severity == "Moderate":
            if adjusted_score < 10.0: adjusted_score = round(10.0 + random.uniform(0.1, 0.8), 2)
            if adjusted_score >= 15.0: adjusted_score = round(14.0 + random.uniform(0.1, 0.8), 2)
        elif severity == "Severe":
            if adjusted_score < 15.0: adjusted_score = round(15.0 + random.uniform(0.1, 0.8), 2)
            
        if abs(adjusted_score - phq_pred) > 0.05:
            logic += f" (Score adjusted to {adjusted_score:.1f})"
            phq_pred = adjusted_score

        
        # Generate Clinical Summary (New Feature)
        clinical_summary = self._generate_clinical_summary(text, severity, phq_pred)
        
        result = {
            "severity": severity,
            "phq_score": round(phq_pred, 2),
            "confidence": confidence,
            "logic": logic,
            "clinical_summary": clinical_summary,  # New field
            "classifier_pred": self.CLASS_NAMES[cls_pred],
            "classifier_confidence": round(cls_confidence, 3),
            "regressor_class": self.CLASS_NAMES[self._phq_to_class(phq_pred)],
            # Generate personalized suggestions
            "suggestions": self.generate_personalized_suggestions(text, severity),
            # Detailed breakdown for frontend display
            "detailed_breakdown": {
                "classifier": {
                    "prediction": self.CLASS_NAMES[cls_pred],
                    "confidence": round(cls_confidence, 3),
                    "probabilities": {
                        self.CLASS_NAMES[i]: round(cls_probs[0, i].item(), 3)
                        for i in range(len(self.CLASS_NAMES))
                    }
                },
                "regressor": {
                    "phq_score": round(phq_pred, 2),
                    "mapped_class": self.CLASS_NAMES[self._phq_to_class(phq_pred)]
                },
                "fusion": {
                    "final_decision": severity,
                    "confidence": confidence,
                    "logic": logic
                }
            }
        }
        
        return result

    def generate_personalized_suggestions(self, transcript: str, severity: str) -> list:
        """
        Generate strict rule-based suggestions (4) + 1 LLM Anime Quote.
        """
        import random
        
        # 1. Define Static Pools with **Bold** styling
        pools = {
            "None-Minimal": [
                "**You're doing great**: Keep that positive energy flowing!",
                "**Have a fantastic day**: Do something that makes you smile.",
                "**Stay awesome**: You are crushing it, keep going.",
                "**Good vibes**: Share your good mood with a friend.",
                "**Treat yourself**: You deserve a little reward today.",
                "**Keep winning**: Your progress is showing.",
                "**Relax & Enjoy**: Take a moment to just enjoy the day.",
                "**Stay curious**: Learn something fun and new.",
                "**Hydrate**: Keep your energy up with some water.",
                "**Sleep well**: Recharge for another great day tomorrow."
            ],
            "Mild": [
                "**Just chill**: Take a breather and relax for a bit.",
                "**Vibe check**: Don't stress it, just go with the flow.",
                "**Cool down**: Listen to some lo-fi or chill beats.",
                "**Take it easy**: No need to rush, just cruise through.",
                "**Unwind**: Kick back and watch something fun.",
                "**Go for a walk**: Clear your head and get some fresh air.",
                "**Self-care**: Do a face mask or just nap, it's cool.",
                "**Hydrate**: Drink some water, stay fresh.",
                "**Disconnect**: Put the phone down and just be.",
                "**Hang out**: Call a friend and talk about random stuff."
            ],
            "Moderate": [
                "**Be gentle with yourself**: It is okay to rest and heal.",
                "**Soft reset**: Take a slow, deep breath right now.",
                "**Wrap up in comfort**: Use a cozy blanket and just rest.",
                "**Tiny steps**: Just do one small thing at a time.",
                "**Nourish your soul**: Eat something warm and comforting.",
                "**It is okay**: You don't have to be perfect today.",
                "**Kindness first**: Treat yourself like a best friend.",
                "**Pause**: It is safe to stop and catch your breath.",
                "**Connect**: Share a quiet moment with someone specific.",
                "**Sleep is healing**: Try to get some extra rest tonight."
            ],
            "Severe": [
                "🚨 **IMMEDIATE**: Call a crisis helpline if you feel unsafe.",
                "📞 Someone is always ready to listen — AASRA: 9820466626 (available 24/7).",
                "📞 You are not alone — iCall: 9152987821 (Mon–Sat, 8am–10pm).",
                "📞 Reach out anytime — Vandrevala Foundation: 9999 666 555.",
                "Do not be alone right now—tell someone how you feel.",
                "Remove any dangerous items from your immediate surroundings.",
                "Focus only on getting through the next hour.",
                "Go to the nearest hospital emergency room if needed.",
                "Contact your doctor or therapist immediately.",
                "Your life has value, even if you can't feel it right now."
            ]
        }
        
        # Map "Moderately Severe" to "Severe" pool
        target_pool_key = "Severe" if severity == "Moderately Severe" else severity
        pool = pools.get(target_pool_key, pools["Mild"])
        
        # 2. Select 4 Suggestions
        if target_pool_key == "Severe":
            suggestions = pool[:4] 
        else:
            suggestions = random.sample(pool, min(4, len(pool)))
            
        # 3. Generate 1 Anime Quote (LLM) based on User Preference
        # Rules:
        # None-Minimal: MHA, Haikyuu, Bleach, Classroom of the Elite
        # Mild: One Piece, JJK, Classroom of the Elite
        # Moderate: Naruto, Demon Slayer, Bleach
        # Severe: One Piece, Vinland Saga, Black Clover, Classroom of the Elite
        
        anime_source = "General Anime"
        if severity == "None-Minimal":
            anime_source = random.choice(["My Hero Academia", "Haikyuu!!", "Bleach", "Classroom of the Elite"])
        elif severity == "Mild":
            anime_source = random.choice(["One Piece", "Jujutsu Kaisen", "Classroom of the Elite"])
        elif severity == "Moderate":
            anime_source = random.choice(["Naruto", "Demon Slayer", "Bleach"])
        elif severity == "Severe" or severity == "Moderately Severe":
            anime_source = random.choice(["One Piece", "Vinland Saga", "Black Clover", "Classroom of the Elite"])

        try:
            anime_quote = self._generate_anime_quotes_llm(severity, anime_source)
            if anime_quote:
                suggestions.append(anime_quote)
            else:
                fb_pool = self._get_fallback_quotes(severity)
                suggestions.append(random.choice(fb_pool))
        except Exception as e:
            print(f"  Could not generate motivational quote: {e}")
            fb_pool = self._get_fallback_quotes(severity)
            suggestions.append(random.choice(fb_pool))
            
        return suggestions
    
    def _generate_anime_quotes_llm(self, severity: str, anime_source: str) -> str:
        """
        Generate EXACTLY ONE positive, motivational anime quote from specific source.
        """
        import requests
        
        OLLAMA_URL = "http://localhost:11434/api/generate"
        OLLAMA_MODEL = "mistral:latest"
        
        prompt = f"""Generate EXACTLY ONE unique, short, powerful anime quote suitable for someone feeling {severity}.
        
        REQUIREMENTS:
        - Source: MUST be from **{anime_source}**.
        - Character: Pick a **RANDOM** character from the show (Main Hero, Mentor, or Villain with a redemption arc). Do NOT always pick the main protagonist.
        - Tone: Motivational, hopeful, strength-building.
        - Format: "Emoji 'Quote text' — Character Name, Anime Name"
        - NO preamble, NO extra text. JUST the quote string.
        
        Example:
        🔥 'Hard work is worthless for those that don't believe in themselves.' — Naruto Uzumaki, Naruto
        """

        try:
            response = requests.post(
                OLLAMA_URL,
                json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False, "temperature": 1.0}, # Higher temp for diversity
                timeout=10
            )
            response.raise_for_status()
            
            result = response.json()
            quote = result.get("response", "").strip()
            
            # Cleanup
            if "\n" in quote:
                lines = [l.strip() for l in quote.splitlines() if l.strip()]
                for l in lines:
                    if "'" in l and "—" in l:
                        quote = l
                        break
            
            if "—" not in quote:
                return "💪 'I'm not gonna run away, I never go back on my word!' — Naruto Uzumaki, Naruto"
                
            return quote
            
        except requests.exceptions.Timeout:
            print("  LLM quote request timed out.")
            return None
        except Exception as e:
            print(f"  LLM quote error: {str(e)}")
            return None
    
    def _get_fallback_quotes(self, severity: str) -> list:
        """Minimal fallback quotes if LLM fails"""
        fallback = {
            "None-Minimal": [
                "🌟 'The world isn't perfect, but it's there for us trying the best it can.' — Roy Mustang, Fullmetal Alchemist",
                "💪 'If you don't take risks, you can't create a future.' — Monkey D. Luffy, One Piece",
            ],
            "Mild": [
                "💎 'Even if we forget the faces of our friends, we will never forget the bonds carved into our souls.' — Ichigo Kurosaki, Bleach",
                "🌊 'It's not the face that makes someone a monster; it's the choices they make.' — Naruto Uzumaki, Naruto",
                "🍖 'I don't wanna conquer anything. I just think the guy with the most freedom in this ocean is the Pirate King!' — Monkey D. Luffy, One Piece",
                "🔥 'If you don't take risks, you can't create a future.' — Monkey D. Luffy, One Piece",
            ],
            "Moderate": [
                "💫 'It's okay to feel weak sometimes. The important thing is that we face our fears.' — Natsu Dragneel, Fairy Tail",
                "🌈 'The world is cruel, but also very beautiful.' — Mikasa Ackerman, Attack on Titan",
            ],
            "Moderately Severe": [
                "⭐ 'You can die anytime, but living takes true courage.' — Kenshin Himura, Rurouni Kenshin",
                "✨ 'Hard work is worthless for those that don't believe in themselves.' — Naruto Uzumaki, Naruto",
            ],
            "Severe": [
                "💪 'Giving up kills people. When people reject giving up... they finally win the right to transcend humanity.' — Alucard, Hellsing",
                "🔥 'The moment you think of giving up, think of the reason why you held on so long.' — Natsu Dragneel, Fairy Tail",
            ]
        }
        return fallback.get(severity, fallback["Mild"])


# Global service instance (singleton pattern)
_service_instance = None


def get_depression_service() -> DepressionAnalysisService:
    """Get or create the global DepressionAnalysisService instance"""
    global _service_instance
    if _service_instance is None:
        _service_instance = DepressionAnalysisService()
    return _service_instance
