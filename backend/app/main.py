# ACMA2 Backend — Speech + Text Module (STABLE, AUTHORITATIVE)

import uuid
import json
import shutil
from pathlib import Path
from typing import Dict
import csv
import wave
import subprocess
from concurrent.futures import ThreadPoolExecutor, as_completed
import requests
import re

from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.responses import HTMLResponse, FileResponse, Response, JSONResponse
from fastapi.staticfiles import StaticFiles
# CORS middleware will be configured after app creation
from fastapi.middleware.cors import CORSMiddleware
# ============================
# INFERENCE ROUTERS
# ============================

# from app.api.inference.speech_questions import router as speech_questions_router
from app.api.text.session import router as text_router, generate_text_mcqs, verify_results_with_llm
from app.api.text import session as text_session_module
from app.api.auth import router as auth_router
# NOTE: do not import a non-existent `app.api.text.app` module here.
# `text_router` (from `app.api.text.session`) is included below after `app` is created.

# ======================================================
# PATHS
# ======================================================

BASE_DIR = Path(__file__).resolve().parent
STATIC_DIR = BASE_DIR / "static"
SESSIONS_DIR = BASE_DIR / "sessions"

STATIC_DIR.mkdir(exist_ok=True)
SESSIONS_DIR.mkdir(exist_ok=True)

# ======================================================
# APP
# ======================================================

app = FastAPI(title="CareerCompass AI Backend")

# Allow cross-origin requests from local frontend during development
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Allow all origins during development
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ----------------------------
# INFERENCE (QUESTION GEN)
# ----------------------------

# app.include_router(
#     speech_questions_router,
#     prefix="/inference",
#     tags=["inference"]
# )

app.include_router(
    text_router,
    prefix="/text",
    tags=["text"]
)

app.include_router(
    auth_router,
    prefix="/auth",
    tags=["auth"]
)

# ----------------------------
# STATIC UI
# ----------------------------

app.mount("/static", StaticFiles(directory=STATIC_DIR), name="static")

@app.get("/", response_class=HTMLResponse)
async def ui():
    return FileResponse(STATIC_DIR / "minimal_recorder.html")

@app.get("/text-test", response_class=HTMLResponse)
async def text_test_ui():
    return FileResponse(STATIC_DIR / "text_test.html")

# ======================================================
# SPEECH QUESTIONS (PHASE A)
# ======================================================

SPEECH_QUESTIONS = [
    "How have you been feeling emotionally lately?",
    "Have you noticed any changes in your sleep?",
    "How has your appetite been recently?",
    "Do you find yourself losing interest in things you used to enjoy?",
    "Have you had any trouble concentrating on tasks?"
]

MAX_QUESTIONS = len(SPEECH_QUESTIONS)
MAX_TOTAL_QUESTIONS = 10

# ======================================================
# HELPERS
# ======================================================

def session_dir(session_id: str, username: str = None) -> Path:
    """
    Get or create session directory.
    If username provided: sessions/{username}/{session_id}/
    Otherwise: sessions/{session_id}/ (for backwards compatibility)
    """
    if username:
        # Sanitize username (remove special characters, spaces)
        safe_username = re.sub(r'[^\w\-]', '_', username.strip())
        d = SESSIONS_DIR / safe_username / session_id
    else:
        d = SESSIONS_DIR / session_id
    d.mkdir(parents=True, exist_ok=True)
    return d

def read_json(path: Path) -> Dict:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))

def write_json(path: Path, data: Dict):
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")

def merge_audio_files(audio_files, output_path: Path):
    list_file = output_path.parent / "inputs.txt"
    with open(list_file, "w", encoding="utf-8") as f:
        for a in audio_files:
            f.write(f"file '{a.as_posix()}'\n")
    # Default behavior: concat and resample to 16k mono. If files are already WAV of matching format
    # we may later attempt a copy-based concat when possible (fast path).
    subprocess.run([
        "ffmpeg", "-y",
        "-f", "concat",
        "-safe", "0",
        "-i", list_file.as_posix(),
        "-ar", "16000",
        "-ac", "1",
        output_path.as_posix()
    ], check=True)


# -----------------------------
# Result helpers
# -----------------------------
def _extract_numeric_score(obj):
    """Try to extract a numeric score from various possible model response shapes."""
    try:
        if obj is None:
            return None
        if isinstance(obj, (int, float)):
            return float(obj)
        if isinstance(obj, str):
            try:
                return float(obj)
            except Exception:
                return None
        if isinstance(obj, dict):
            # common keys
            for k in ("score", "phq_score", "predicted_score", "prediction", "value"):
                if k in obj:
                    try:
                        return float(obj[k])
                    except Exception:
                        # try nested
                        return _extract_numeric_score(obj[k])
            # scan leaves
            for v in obj.values():
                s = _extract_numeric_score(v)
                if s is not None:
                    return s
    except Exception:
        pass
    return None


def _severity_label_from_score(score):
    """Map a numeric PHQ-style score to a severity label."""
    try:
        if score is None:
            return 'unknown'
        s = float(score)
        if s <= 4:
            return 'none-minimal'
        if s <= 9:
            return 'mild'
        if s <= 14:
            return 'moderate'
        return 'severe'
    except Exception:
        return 'unknown'

# ======================================================
# LLM QUESTION GENERATION
# ======================================================

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "mistral:latest"

def fixgenerate_followup_questions(transcripts: list[str]) -> list[str]:
    """Generate exactly 5 LLM follow-up questions from speech Q&A. NO FALLBACK to generics."""
    qa_lines = []
    for i, resp in enumerate(transcripts[:5]):
        qtext = SPEECH_QUESTIONS[i] if i < len(SPEECH_QUESTIONS) else f"Question {i+1}"
        qa_lines.append(f"Question {i+1}: {qtext}\nAnswer {i+1}: {resp}")

    qa_text = "\n\n".join(qa_lines)

    prompt = f"""You are a clinical interviewer. Generate EXACTLY 5 distinct follow-up questions
tailored to this patient's responses. Each question must probe a different symptom domain
and be clearly grounded in the provided Q&A pairs.

REQUIREMENTS:
- Output 5 questions, one per line
- Each must be distinct and tailored to at least one answer provided
- Do NOT repeat the original 5 questions
- Do NOT include numbering, JSON, or bracketed tags
- Vary phrasing (mood, sleep, energy, concentration, functioning, social, anxiety, worthlessness)
- Keep language clinical but conversational

Q/A PAIRS:
{qa_text}
"""

    # Retry logic: attempt up to 3 times to get valid LLM output
    for attempt in range(1, 4):
        try:
            r = requests.post(
                OLLAMA_URL,
                json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False, "temperature": 0.9, "top_p": 0.95},
                timeout=45,
            )
            r.raise_for_status()
            resp = r.json()
            text = resp.get("response") if isinstance(resp, dict) else r.text
            if not text:
                text = r.text
        except Exception as e:
            if attempt < 3:
                continue
            raise HTTPException(500, f"LLM follow-up generation failed after 3 attempts: {e}")

        raw_questions = [q.strip() for q in text.splitlines() if q.strip()]

        # Remove any bracketed tags
        def _strip_follow_tag(q: str) -> str:
            return re.sub(r"\s*\[\s*Follows?\s+Q\d+\s*\]\s*$", "", q, flags=re.IGNORECASE)

        raw_questions = [_strip_follow_tag(q) for q in raw_questions]

        # Normalize for deduplication
        def _norm(q: str) -> str:
            q2 = re.sub(r'^\s*\d+\.?\s*', '', q).strip().lower()
            q2 = re.sub(r"[^a-z0-9\s]", '', q2)
            q2 = re.sub(r"\s+", ' ', q2)
            return q2

        canonical = {_norm(q) for q in SPEECH_QUESTIONS}
        seen = set()
        filtered = []
        for q in raw_questions:
            n = _norm(q)
            if not n or n in seen or n in canonical:
                continue
            seen.add(n)
            filtered.append(q)
            if len(filtered) >= 5:
                break

        # If we got exactly 5, return them
        if len(filtered) == 5:
            return filtered
        # Otherwise retry

    # If we exhausted retries, raise error (NO fallback to generics)
    raise HTTPException(500, "Failed to generate 5 distinct LLM follow-up questions after 3 retries")


def generate_followup_questions(transcripts: list[str]) -> list[str]:
    """Compatibility wrapper: older code expects `generate_followup_questions`.
    Delegate to the newer `fixgenerate_followup_questions` implementation.
    """
    return fixgenerate_followup_questions(transcripts)


def generate_suggestions(transcript: str, phq_score: float, severity_label: str) -> str:
    """Generate short actionable suggestions given the transcript and score via the LLM."""
    prompt = f"""
You are a compassionate assistant. Given the user's interview transcript and a PHQ-style numeric score and severity label, provide a short list (3-5) of practical suggestions the user can try to reduce depressive symptoms or seek help. Keep suggestions brief, non-judgmental, and actionable. Include one suggestion to seek professional help if severity is moderate or higher.

Transcript:
{transcript}

PHQ score: {phq_score}\nSeverity: {severity_label}
"""
    try:
        r = requests.post(OLLAMA_URL, json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False}, timeout=60)
        if r.status_code == 200:
            resp = r.json()
            return resp.get('response') if isinstance(resp, dict) else r.text
        return r.text
    except Exception as e:
        return f"Could not generate suggestions: {e}"

# ======================================================
# SESSION START
# ======================================================

@app.post("/session/start")
async def start_session(user_id: str = Form(None), user_email: str = Form(None)):
    session_id = str(uuid.uuid4())

    state = {
        "session_id": session_id,
        "user_id": user_id,
        "user_email": user_email,       # ← saved so history page can filter by user
        "current_index": 1,
        "max_questions": MAX_TOTAL_QUESTIONS,
        "answers": {},
        "llm_questions": [],
        "llm_generated": False,
        "started_at": __import__("datetime").datetime.utcnow().isoformat()
    }

    write_json(session_dir(session_id) / "state.json", state)

    return {
        "session_id": session_id,
        "max_questions": MAX_TOTAL_QUESTIONS
    }

# ======================================================
# GET CURRENT QUESTION
# ======================================================

@app.get("/session/{session_id}/next")
async def next_question(session_id: str):
    d = session_dir(session_id)
    state = read_json(d / "state.json")

    if not state:
        raise HTTPException(404, "Session not found")

    idx = state["current_index"]

    if idx <= MAX_QUESTIONS:
        raw_q = SPEECH_QUESTIONS[idx - 1]
        qtext_clean = re.sub(r'^\s*\d+\.\s*', '', raw_q)
        return {
            "question_index": idx,
            "question_text": f"{idx}. {qtext_clean}",
            "max_questions": MAX_TOTAL_QUESTIONS
        }

    llm_questions = state.get("llm_questions", [])
    llm_pos = idx - MAX_QUESTIONS - 1
    # If we're into the LLM follow-up range but questions haven't been
    # generated yet, return 202 to indicate generation is in progress.
    if idx > MAX_QUESTIONS and not llm_questions:
        # If generation has completed flag but no questions, treat as no-content
        if state.get('llm_generated'):
            return Response(status_code=204)
        # otherwise indicate generation in progress
        return JSONResponse(status_code=202, content={"status": "generating"})

    if 0 <= llm_pos < len(llm_questions):
        raw_q = llm_questions[llm_pos]
        qtext_clean = re.sub(r'^\s*\d+\.\s*', '', raw_q)
        return {
            "question_index": idx,
            "question_text": f"{idx}. {qtext_clean}",
            "max_questions": MAX_TOTAL_QUESTIONS
        }

    return Response(status_code=204)

# ======================================================
# AUDIO UPLOAD
# ======================================================

@app.post("/session/{session_id}/audio")
async def upload_audio(
    session_id: str,
    file: UploadFile = File(...)
):
    d = session_dir(session_id)
    state = read_json(d / "state.json")

    if not state:
        raise HTTPException(404, "Session not found")

    question_index = state["current_index"]

    # preserve uploaded filename extension when saving
    orig_name = getattr(file, 'filename', None) or f"q{question_index}.wav"
    suffix = Path(orig_name).suffix or '.wav'
    audio_path = d / f"q{question_index}{suffix}"

    with open(audio_path, "wb") as f:
        shutil.copyfileobj(file.file, f)

    meta = read_json(d / f"q{question_index}.json")
    meta["audio_file"] = audio_path.name
    write_json(d / f"q{question_index}.json", meta)

    # remove other audio files for this question to avoid duplicates (keep only the newly uploaded file)
    try:
        for ext in ['.wav', '.webm', '.ogg', '.m4a', '.mp3']:
            p = d / f"q{question_index}{ext}"
            if p.exists() and p.resolve() != audio_path.resolve():
                try:
                    p.unlink()
                except Exception:
                    pass
    except Exception:
        pass

    return {"stored": True}

# ======================================================
# SAVE TRANSCRIPT
# ======================================================

@app.post("/session/{session_id}/transcript")
async def save_transcript(
    session_id: str,
    transcript: str = Form(...)
):
    d = session_dir(session_id)
    state = read_json(d / "state.json")

    idx = state["current_index"]
    meta = read_json(d / f"q{idx}.json")
    meta["transcript"] = transcript
    write_json(d / f"q{idx}.json", meta)

    return {"stored": True}

# ======================================================
# POST ANSWER
# ======================================================

@app.post("/session/{session_id}/answer")
async def post_answer(
    session_id: str,
    answer_text: str = Form("")
):
    d = session_dir(session_id)
    state_path = d / "state.json"
    state = read_json(state_path)

    idx = state["current_index"]
    state["answers"][str(idx)] = answer_text

    # Start asynchronous LLM follow-up generation after question 5 so UI doesn't block.
    if idx == 5 and not state.get("llm_generated") and not state.get('llm_generation_in_progress'):
        transcripts = []
        for i in range(1, 6):
            qf = d / f"q{i}.json"
            if qf.exists():
                data = read_json(qf)
                if data.get("transcript"):
                    transcripts.append(data["transcript"])

        # mark generation as in-progress and persist state synchronously
        state['llm_generation_in_progress'] = True
        write_json(state_path, state)

        # run generation in background thread so the client's POST returns immediately
        def _run_llm(transcripts_local, state_path_local):
            try:
                qs = generate_followup_questions(transcripts_local)
                st = read_json(state_path_local)
                st['llm_questions'] = qs
                st['llm_generated'] = True
                if 'llm_generation_in_progress' in st:
                    del st['llm_generation_in_progress']
                write_json(state_path_local, st)
            except Exception as e:
                try:
                    st = read_json(state_path_local)
                    st['llm_generated'] = True
                    st['llm_questions'] = []
                    if 'llm_generation_in_progress' in st:
                        del st['llm_generation_in_progress']
                    write_json(state_path_local, st)
                except Exception:
                    pass

        try:
            import threading
            t = threading.Thread(target=_run_llm, args=(transcripts, state_path), daemon=True)
            t.start()
        except Exception:
            # fallback: attempt synchronous generation (best-effort)
            try:
                qs = generate_followup_questions(transcripts)
                state['llm_questions'] = qs
                state['llm_generated'] = True
            except Exception:
                state['llm_questions'] = []
                state['llm_generated'] = True

    state["current_index"] += 1
    write_json(state_path, state)

    return {"next_index": state["current_index"]}


# ======================================================
# DISCARD UPLOAD / RECORDING (DELETE CURRENT Q FILES)
# ======================================================
@app.delete("/session/{session_id}/discard")
async def discard_question(session_id: str, index: int):
    d = session_dir(session_id)
    removed = []

    qwebm = d / f"q{index}.webm"
    qjson = d / f"q{index}.json"

    try:
        if qwebm.exists():
            qwebm.unlink()
            removed.append(qwebm.name)
        if qjson.exists():
            qjson.unlink()
            removed.append(qjson.name)
    except Exception as e:
        # best-effort delete; don't fail the request on error
        return {"removed": removed, "error": str(e)}

    return {"removed": removed}

# ======================================================
# FINALIZE
# ======================================================

@app.post("/session/{session_id}/finalize")
async def finalize(session_id: str):
    session_path = session_dir(session_id)
    final_dir = session_path / "finalized"
    # ensure final_dir exists (should have been created by caller)
    try:
        final_dir.mkdir(parents=True, exist_ok=True)
    except Exception as e:
        raise HTTPException(500, f"Failed to prepare finalized directory: {e}")

    # Collect transcripts and audio file paths
    rows = []
    transcripts = []
    audio_files = []
    state = read_json(session_path / "state.json")
    llm_questions = state.get("llm_questions", [])

    for idx in range(1, MAX_TOTAL_QUESTIONS + 1):
        qfile = session_path / f"q{idx}.json"
        if not qfile.exists():
            continue
        data = read_json(qfile)
        text = data.get("transcript", "").strip()
        if text:
            if idx <= MAX_QUESTIONS:
                question_text = SPEECH_QUESTIONS[idx - 1]
            else:
                llm_idx = idx - MAX_QUESTIONS - 1
                if 0 <= llm_idx < len(llm_questions):
                    question_text = llm_questions[llm_idx]
                else:
                    question_text = f"Question {idx}"
            qtext_clean = re.sub(r'^\s*\d+\.\s*', '', question_text)
            transcripts.append(f"Question {idx}: {qtext_clean}\nAnswer {idx}: {text}")
            rows.append([idx, qtext_clean, text])

        # collect audio for this question if present
        for ext in ['.wav', '.webm', '.ogg', '.m4a', '.mp3']:
            p = session_path / f"q{idx}{ext}"
            if p.exists():
                audio_files.append(p)
                break

    # NOTE: Do NOT auto-generate LLM follow-up questions during speech finalization.
    # MCQ generation must be triggered by the text session start so it uses the
    # speech_transcript.txt and occurs at the correct point in the flow.

    # Step 1: Convert per-question audio to WAV and merge into single speech_audio.wav (if any)
    converted_wavs = []
    if audio_files:
        try:
            # Fast-path: if all inputs are WAV, we can concat-copy them (no per-file re-encode)
            all_wav = all([str(p).lower().endswith('.wav') for p in audio_files])
            if all_wav:
                # create inputs.txt and run concat with copy (fast)
                try:
                    merge_audio_files(audio_files, final_dir / "speech_audio.wav")
                except Exception:
                    # if copy-based concat fails for any reason, fall back to re-encode path below
                    all_wav = False

            if not all_wav:
                # convert files in parallel to speed up finalization
                with ThreadPoolExecutor(max_workers=min(6, len(audio_files))) as ex:
                    futures = {}
                    for a in audio_files:
                        stem = a.stem
                        qidx = None
                        if stem.startswith('q'):
                            try:
                                qidx = int(stem[1:])
                            except Exception:
                                qidx = None
                        wav_out = (final_dir / f"{stem}.wav") if qidx is None else (final_dir / f"q{qidx}.wav")
                        def _convert(in_path, out_path):
                            subprocess.run(["ffmpeg", "-y", "-i", str(in_path), "-ar", "16000", "-ac", "1", str(out_path)], check=True)
                            if not out_path.exists():
                                raise Exception(f"Conversion produced no output for {in_path}")
                            return out_path
                        futures[ex.submit(_convert, a, wav_out)] = wav_out

                    for fut in as_completed(futures):
                        wav = fut.result()
                        converted_wavs.append(wav)

                if converted_wavs:
                    # Ensure converted wavs are merged in question order (q1..qN).
                    # Conversions complete asynchronously and `converted_wavs` may
                    # be out-of-order; sort by question index when present.
                    def _qindex(path):
                        try:
                            n = path.name
                            m = re.match(r'^q(\d+)', n, re.IGNORECASE)
                            if m:
                                return int(m.group(1))
                        except Exception:
                            pass
                        return 10**6

                    converted_wavs.sort(key=lambda p: (_qindex(p), p.name))
                    merge_audio_files(converted_wavs, final_dir / "speech_audio.wav")
                    # cleanup converted per-question wavs
                    for cw in converted_wavs:
                        try:
                            if cw.exists(): cw.unlink()
                        except Exception:
                            pass
        except Exception as e:
            raise HTTPException(500, f"Audio conversion/merge failed: {e}")

    # Step 2: Write raw transcript text and CSV
    try:
        # Write a single TXT transcript only (no CSV; user requested TXT-only final)
        content = "\n\n".join(transcripts)
        # Only produce `speech_transcript.txt` for downstream inference consumers
        (final_dir / "speech_transcript.txt").write_text(content, encoding="utf-8")
    except Exception as e:
        raise HTTPException(500, f"Failed to write transcript: {e}")

    # Ensure speech artifacts are present
    if audio_files and not (final_dir / 'speech_audio.wav').exists():
        raise HTTPException(500, "speech_audio.wav missing after merge")
    if not (final_dir / 'speech_transcript.txt').exists():
        raise HTTPException(500, "speech_transcript.txt missing")

    return {"status": "speech_finalized", "files": [str(p.name) for p in final_dir.iterdir() if p.is_file()]}

# ======================================================
# GET RESULT
# ======================================================

@app.get("/session/{session_id}/result")
async def get_result(session_id: str):
    return {"status": "ok"}


@app.get('/session/{session_id}/llm_status')
async def llm_status(session_id: str):
    """Return whether LLM follow-up questions have been generated for a session.

    Response: { llm_generated: bool, questions: list }
    """
    d = session_dir(session_id)
    state = read_json(d / 'state.json')
    if not state:
        raise HTTPException(404, 'Session not found')
    return {
        'llm_generated': bool(state.get('llm_generated')),
        'questions': state.get('llm_questions', [])
    }


@app.post('/session/{session_id}/regen_followups')
async def regen_followups(session_id: str):
    """Force regeneration of the 5 LLM follow-up questions for a session.
    This is a safe, idempotent endpoint intended for debugging and user-triggered
    regeneration when the automatically-generated follow-ups are unsatisfactory.
    """
    d = session_dir(session_id)
    state_path = d / 'state.json'
    state = read_json(state_path)
    if not state:
        raise HTTPException(404, 'Session not found')

    # collect transcripts for q1..q5
    transcripts = []
    for i in range(1, 6):
        qf = d / f'q{i}.json'
        if qf.exists():
            data = read_json(qf)
            t = data.get('transcript', '').strip()
            if t:
                transcripts.append(t)

    try:
        qs = fixgenerate_followup_questions(transcripts)
    except Exception as e:
        raise HTTPException(500, f'Follow-up regeneration failed: {e}')

    # persist into state.json
    state['llm_questions'] = qs
    state['llm_generated'] = True
    if 'llm_generation_in_progress' in state:
        del state['llm_generation_in_progress']
    write_json(state_path, state)

    return {'status': 'regenerated', 'questions': qs}




# ======================================================
# EXPORT COMBINED FILE (DOWNLOAD)
# ======================================================
@app.get("/session/{session_id}/export")
async def export_combined(session_id: str):
    # Deprecated: keep for compatibility but prefer create_final endpoint
    session_path = session_dir(session_id)
    final_dir = session_path / "finalized"
    txt_path = final_dir / "speech_transcript.txt"

    files = []
    if txt_path.exists(): files.append(str(txt_path))
    if not files:
        raise HTTPException(404, "No final files found. Run create_final first.")
    return {"files": files}


@app.post("/session/{session_id}/create_final")
async def create_final(session_id: str):
    # Validate that all questions have been answered before finalizing.
    session_path = session_dir(session_id)
    state = read_json(session_path / 'state.json')
    if not state:
        raise HTTPException(404, 'Session not found')
    # Require at least one answered question; do not force all 12.
    answers = state.get('answers', {}) or {}
    if len(answers) == 0:
        raise HTTPException(400, 'Please answer at least one question before submitting.')

    # Ensure speech artifacts are produced (audio merged, speech transcript CSV/text)
    speech_res = await finalize(session_id)

    # Ensure finalized folder exists
    session_path = session_dir(session_id)
    final_dir = session_path / "finalized"
    final_dir.mkdir(exist_ok=True)

    # Validation: ensure finalized folder contains required speech artifacts
    required = [final_dir / 'speech_audio.wav', final_dir / 'speech_transcript.txt']
    missing = [str(p.name) for p in required if not p.exists()]
    if missing:
        raise HTTPException(500, f"Finalized artifacts missing after create_final: {', '.join(missing)}")

    # At this stage only produce the speech artifacts. Do NOT run normalization
    # or LLM MCQ generation here — those should be triggered after the user
    # completes the MCQ flow (so normalization happens when user submits answers).

    # Do NOT generate MCQs during speech finalization. Per user preference,
    # only retain the merged audio and the speech transcript in the finalized
    # folder; remove any other files that may have been created during the
    # session (debug files, intermediate WAVs, LLM outputs, etc.).
    keep = {'speech_audio.wav', 'speech_transcript.txt'}
    try:
        for p in list(final_dir.iterdir()):
            if p.is_file() and p.name not in keep:
                try:
                    p.unlink()
                except Exception:
                    pass
    except Exception:
        pass

    files = [p.name for p in final_dir.iterdir() if p.is_file()]
    return {"status": "created", "files": files}


@app.post('/session/{session_id}/end')
async def end_session(session_id: str):
    """Mark a session as ended (client can call this when user ends session).
    This is best-effort: writes an 'ended' flag to state.json and returns ok.
    """
    d = session_dir(session_id)
    state_path = d / 'state.json'
    state = read_json(state_path)
    if not state:
        raise HTTPException(404, 'Session not found')
    state['ended'] = True
    try:
        write_json(state_path, state)
    except Exception as e:
        return {'status': 'error', 'error': str(e)}
    return {'status': 'ended'}


# ======================================================
# LIST COMPLETED SESSIONS / HISTORY
# ======================================================
@app.get("/sessions")
async def list_sessions(username: str = None):
    """
    List sessions sorted newest-first. Includes last_modified from filesystem
    so dates always display correctly even for old sessions.
    """
    import os as _os
    from datetime import datetime as _dt

    def _entry(session_path, username_label):
        final_dir = session_path / 'finalized'
        final_files = [f.name for f in final_dir.iterdir() if f.is_file()]
        metadata = read_json(session_path / 'state.json')
        mtime = _os.path.getmtime(str(session_path))
        last_modified = _dt.utcfromtimestamp(mtime).isoformat()
        # Inject started_at for old sessions that have none
        if not metadata.get('started_at'):
            metadata['started_at'] = last_modified
        return {
            'session_id': session_path.name,
            'username': username_label,
            'final_files': final_files,
            'metadata': metadata,
            'last_modified': last_modified
        }

    out = []
    try:
        if username:
            safe_username = re.sub(r'[^\w\-]', '_', username.strip())
            user_dir = SESSIONS_DIR / safe_username
            if user_dir.exists() and user_dir.is_dir():
                for session_path in user_dir.iterdir():
                    if not session_path.is_dir(): continue
                    if not (session_path / 'finalized').exists(): continue
                    out.append(_entry(session_path, username))
        else:
            for item in SESSIONS_DIR.iterdir():
                if not item.is_dir(): continue
                if (item / 'finalized').exists():
                    out.append(_entry(item, None))
                else:
                    for child in item.iterdir():
                        if not child.is_dir(): continue
                        if (child / 'finalized').exists():
                            out.append(_entry(child, item.name))
    except Exception:
        pass

    # Sort newest first
    out.sort(key=lambda s: s.get('last_modified', ''), reverse=True)
    return {'sessions': out}


# ======================================================
# SERVE FINAL FILES (AUDIO / TRANSCRIPTS)
# ======================================================
@app.get('/session/{session_id}/finalized/{filename}')
async def get_final_file(session_id: str, filename: str):
    session_path = session_dir(session_id)
    f = session_path / 'finalized' / filename
    if not f.exists():
        raise HTTPException(404, 'File not found')
    return FileResponse(f)


# ======================================================
# RUN INFERENCE (placeholder)
# ======================================================
@app.post("/session/{session_id}/run_inference")
async def run_inference(session_id: str, force: bool = False):
    session_path = session_dir(session_id)
    final_dir = session_path / "finalized"
    audio_path = final_dir / "speech_audio.wav"
    transcript_path = final_dir / "speech_transcript.txt"

    # ------------------------------------------------------------------
    # CACHE GUARD: If text/finalize already ran the full model pipeline
    # (including LLM verification), return that result immediately.
    # Pass force=True (Redo Assessment) to bypass cache and re-run model.
    # ------------------------------------------------------------------
    cached_path = final_dir / "inference_response.json"
    if cached_path.exists() and not force:
        try:
            cached = json.loads(cached_path.read_text(encoding='utf-8'))
            cached_results = cached.get('results', {})
            if cached_results:
                print(f"[run_inference] Returning cached inference result for session {session_id}")
                return {
                    "status": "inference_completed",
                    "results": cached_results,
                    "suggestions": cached.get('suggestions')
                }
        except Exception as cache_err:
            print(f"[run_inference] Cache read failed ({cache_err}), recomputing...")

    if force:
        print(f"[run_inference] Force-redo for session {session_id}: re-running model (result will NOT be saved)")

    missing = []
    if not audio_path.exists(): missing.append('speech_audio.wav')
    if not transcript_path.exists(): missing.append('speech_transcript.txt')
    if missing:
        raise HTTPException(400, f"Finalized artifacts missing: {', '.join(missing)}")

    # If model endpoints are configured, POST the audio+transcript to them; otherwise run placeholder scoring
    import os
    PHQ_URL = os.environ.get('PHQ_MODEL_URL')
    SEV_URL = os.environ.get('SEV_MODEL_URL')

    results = {}
    # If environment points to external model endpoints, prefer them.
    if PHQ_URL or SEV_URL:
        if PHQ_URL:
            try:
                with open(audio_path, 'rb') as fa, open(transcript_path, 'rb') as ft:
                    r = requests.post(PHQ_URL, files={'audio': fa, 'transcript': ft}, timeout=60)
                results['phq_model'] = r.json() if r.status_code == 200 else {'error': r.text}
            except Exception as e:
                results['phq_model'] = {'error': str(e)}
        if SEV_URL:
            try:
                with open(audio_path, 'rb') as fa2, open(transcript_path, 'rb') as ft2:
                    r2 = requests.post(SEV_URL, files={'audio': fa2, 'transcript': ft2}, timeout=60)
                results['severity_model'] = r2.json() if r2.status_code == 200 else {'error': r2.text}
            except Exception as e:
                results['severity_model'] = {'error': str(e)}
    else:
        # Otherwise, run local model code (preferred) or fallback to the simple rule-based placeholder
        try:
            from app.inference_local import run_local_inference
            print(f"[run_inference] Calling run_local_inference for session {session_id}")
            local_results = run_local_inference(str(session_path), str(final_dir))
            print(f"[run_inference] Model returned: {local_results}")
            # normalize shape
            results['phq_model'] = local_results.get('phq_model') if isinstance(local_results.get('phq_model'), dict) else {'score': local_results.get('phq_model')}
            results['severity_model'] = local_results.get('severity_model')
            # Capture potential summary and suggestions from the model (e.g. from DistilBERT service)
            results['summary'] = local_results.get('summary')
            results['suggestions'] = local_results.get('suggestions')
        except Exception as e:
            import traceback
            print(f"[run_inference] local model call failed: {e}")
            print(f"[run_inference] Traceback: {traceback.format_exc()}")
            # fallback: simple placeholder inference: count non-empty lines in transcript text
            count = 0
            try:
                txt = transcript_path.read_text(encoding='utf-8')
                for line in txt.splitlines():
                    if line.strip():
                        count += 1
            except Exception:
                count = 0

            score = min(100, round(count * 5, 2))
            results = {
                'phq_model': {'score': score},
                'severity_model': {'severity': 'moderate' if score>40 else 'low'}
            }

    if not PHQ_URL and not SEV_URL and not results:
        # fallback: simple placeholder inference: count non-empty lines in transcript text
        count = 0
        try:
            txt = transcript_path.read_text(encoding='utf-8')
            for line in txt.splitlines():
                if line.strip():
                    count += 1
        except Exception:
            count = 0

        score = min(100, round(count * 5, 2))
        results = {
            'phq_model': {'score': score},
            'severity_model': {'severity': 'moderate' if score>40 else 'low'}
        }

    # NOTE: LLM verification is intentionally NOT called here.
    # It is already performed (with the correct final_transcript.txt) inside
    # POST /text/finalize → verify_results_with_llm(). Running it again here
    # would use the raw speech_transcript.txt (wrong input) and cause the
    # model to run and verify 3x per session. The cache guard above ensures
    # this code path is only reached if text/finalize has not yet been called.

    # Normalize results: ensure `phq_model.score` is a numeric, and `severity_model.severity` is a readable label
    try:
        phq_raw = results.get('phq_model')
        phq_score = _extract_numeric_score(phq_raw)
        if phq_score is None and isinstance(phq_raw, dict) and 'score' in phq_raw:
            try:
                phq_score = float(phq_raw.get('score'))
            except Exception:
                phq_score = None

        # fallback: if still None, keep previous numeric if present
        if phq_score is None and isinstance(phq_raw, (int, float)):
            phq_score = float(phq_raw)

        severity_label = _severity_label_from_score(phq_score)

        # attach normalized fields back into results for frontend ease-of-use
        results.setdefault('phq_model', {})
        results['phq_model']['score'] = phq_score if phq_score is not None else results['phq_model'].get('score')
        results.setdefault('severity_model', {})
        # prefer existing severity if provided, otherwise use label derived from score
        if not results['severity_model'].get('severity'):
            results['severity_model']['severity'] = severity_label

        # persist a debug copy to final dir and enrich with suggestions
        try:
            import datetime
            # read transcript text for suggestion generation
            transcript_text = ''
            try:
                transcript_text = (transcript_path.read_text(encoding='utf-8') if transcript_path.exists() else '')
            except Exception:
                transcript_text = ''

            # Use existing suggestions if available from the model (preserve high-quality service output)
            if results.get('suggestions') and isinstance(results['suggestions'], list) and len(results['suggestions']) > 0:
                suggestions_text = results['suggestions']
            elif results.get('suggestions') and isinstance(results['suggestions'], str) and results['suggestions'].strip():
                suggestions_text = results['suggestions']
            else:
                # Fallback to legacy generation
                suggestions_text = generate_suggestions(transcript_text, phq_score, severity_label)

            out = {
                'timestamp': datetime.datetime.utcnow().isoformat() + 'Z',
                'session_id': session_id,
                'results': results,
                'suggestions': suggestions_text
            }
            # Only persist the result if this is NOT a force-redo.
            # Force-redo (Redo Assessment button) recalculates for display only
            # and must not overwrite the original saved result.
            if not force:
                write_json(final_dir / 'inference_response.json', out)
        except Exception as e:
            print(f"[inference_debug] failed to write debug file: {e}")

        # concise log


        # persist results into state.json for history listing
        try:
            state_path = session_dir(session_id) / 'state.json'
            state = read_json(state_path)
            state.setdefault('inference', {})
            state['inference']['results'] = results
            state['inference']['suggestions'] = suggestions_text
            write_json(state_path, state)
        except Exception as e:
            print(f"[inference_persist] failed to update state: {e}")
    except Exception as e:
        print(f"[inference_normalize] error: {e}")

    return {"status": "inference_completed", "results": results}
