# CareerCompass AI 🧠🎯

An AI-powered multimodal career & mental wellness assessment platform combining **voice/vocal biomarkers**, **speech-to-text transcripts**, and **adaptive LLM quizzes** into a clean clinical + skill readout.

---

## ✨ What's Inside

- **Multimodal Speech & Vocal Analysis:** Captures microphone responses, extracts acoustic vocal features, and evaluates linguistic/mental-health signals via PyTorch audio/depression models.
- **Adaptive Text Assessment Engine:** Generates situational questions, evaluates answers using structured LLM verification, and tracks step-by-step session progression.
- **User Auth & Isolated Sessions:** Account signup/login powered by salted **PBKDF2-SHA256** password hashing (zero plaintext storage) with isolated per-session state JSON & audio handling.
- **React + FastAPI Setup:** Vite + React Tailwind dashboard hooked cleanly to a FastAPI Uvicorn backend (`/docs` Swagger UI included).

## 🛠️ Stack

- **Backend (`backend/`):** FastAPI, Uvicorn, PyTorch, HuggingFace/Whisper/Vosk vocal processing, custom acoustic feature pipelines
- **Frontend (`frontend/`):** React, Vite, Tailwind CSS

## 🚀 Local Setup

1. **Backend (`http://127.0.0.1:8000`):**
   ```bash
   cd backend
   conda activate acma2_env   # or your Python 3.10+ venv
   pip install -r requirements.txt
   python -m uvicorn app.main:app --reload
   ```
2. **Frontend (`http://localhost:5173`):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## 🔒 Privacy & Repo Hygiene

- User database (`data/users.json`), runtime audio/transcript sessions (`sessions/`), debug logs (`*.log`), and large PyTorch weights (`checkpoints/*.pth`) are gitignored—only clean application source ships to GitHub.
