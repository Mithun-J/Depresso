# CareerCompass AI 🧠🎯

[![FastAPI](https://img.shields.io/badge/FastAPI-Backend-009688?style=for-the-badge&logo=fastapi&logoColor=white)](https://fastapi.tiangolo.com/)
[![React](https://img.shields.io/badge/React-Vite-61DAFB?style=for-the-badge&logo=react&logoColor=black)](https://react.dev/)
[![PyTorch](https://img.shields.io/badge/PyTorch-Audio%20%2B%20NLP-EE4C2C?style=for-the-badge&logo=pytorch&logoColor=white)](https://pytorch.org/)

An AI-powered multimodal speech, vocal-biomarker, and cognitive readiness assessment suite—combining acoustic feature analysis, speech transcripts, and adaptive LLM evaluations inside one modern React dashboard.

---

## ✨ What's Inside

- **Multimodal Audio & Speech Analysis:** Processes live voice input, extracts acoustic vocal biomarkers, and pairs transcript sentiment/cognitive classifiers (`DistilBERT` + custom PyTorch regressors).
- **Adaptive Text Assessment Engine:** Serves adaptive LLM MCQs, checks structured answer consistency, and tracks step-by-step progress across sessions.
- **Hardened User Auth:** Account signup/login backed by salted **PBKDF2-SHA256** password hashing (zero plaintext storage on disk or in browser `localStorage`).

## 📁 Repository Layout

```text
CareerCompass-AI/
├── backend/
│   ├── app/
│   │   ├── main.py       # FastAPI application entrypoint (:8000)
│   │   ├── api/          # Auth (PBKDF2-SHA256) & text assessment routes
│   │   └── services/     # Acoustic extraction, vocal & DistilBERT classifiers
│   ├── src/              # Inference helpers & vocal engine
│   └── requirements.txt
├── frontend/
│   ├── src/              # React + Vite + Tailwind UI (:5173)
│   └── package.json
└── .gitignore
```

## 🚀 Local Setup

1. **Backend (`http://127.0.0.1:8000`):**
   ```bash
   cd backend
   conda activate acma2_env   # or Python 3.10+ venv
   pip install -r requirements.txt
   python -m uvicorn app.main:app --reload
   ```
   API docs live at `http://127.0.0.1:8000/docs`.
2. **Frontend (`http://localhost:5173`):**
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## 🔒 Privacy & Repo Hygiene

- User records (`data/users.json`), recorded audio/transcript sessions (`sessions/`), debug logs (`*.log`), and large PyTorch checkpoints (`checkpoints/*.pth`) are strictly excluded via `.gitignore`.
