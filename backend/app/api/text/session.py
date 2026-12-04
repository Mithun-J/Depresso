import json
import random
import re
from pathlib import Path
from typing import Dict, List
import requests
from functools import lru_cache

from fastapi import APIRouter, HTTPException, Form
from app.services.post_session import prepare_inputs_for_inference

# Router and session paths
router = APIRouter()

BASE_DIR = Path(__file__).resolve().parents[2]
SESSIONS_DIR = BASE_DIR / "sessions"

OLLAMA_URL = "http://localhost:11434/api/generate"
OLLAMA_MODEL = "mistral:latest"

# Simple in-memory cache for session states (TTL handled by filesystem changes)
_session_cache = {}

def get_cached_state(session_id: str) -> Dict:
    """Get session state from cache or read from disk."""
    state_path = SESSIONS_DIR / session_id / "text_state.json"
    
    # Check if we have cached version and file hasn't changed
    if session_id in _session_cache:
        cached_state, cached_mtime = _session_cache[session_id]
        try:
            current_mtime = state_path.stat().st_mtime
            if current_mtime == cached_mtime:
                return cached_state  # Return cached copy
        except OSError:
            pass
    
    # Read from disk
    if not state_path.exists():
        return None
    
    try:
        state_data = json.loads(state_path.read_text(encoding="utf-8"))
        current_mtime = state_path.stat().st_mtime
        _session_cache[session_id] = (state_data, current_mtime)
        return state_data
    except Exception:
        return None

def _safe_normalize(s: str) -> str:
    return re.sub(r'\s+', ' ', (s or '').strip())


def _ensure_four_unique_options(options):
    opts = list(dict.fromkeys([_safe_normalize(o) for o in options if o and _safe_normalize(o)]))
    # If fewer than 4 distinct, create simple varied distractors
    base = ["Not at all", "Several days", "More than half the days", "Nearly every day"]
    i = 0
    while len(opts) < 4:
        candidate = base[i % len(base)]
        if candidate not in opts:
            opts.append(candidate)
        i += 1
    # trim/pad to 4
    return opts[:4]


def generate_text_mcqs(speech_text: str, session_id: str = None, num_questions: int = 12) -> list:
    """
    Generate `num_questions` MCQs (each with 4 DIVERSE options) from `speech_text`
    by calling the LLM. Returns a list of dicts: [{"question": "...", "options":[...]}].
    """
    if not speech_text or len(speech_text.strip()) < 20:
        raise HTTPException(400, "Speech transcript is too short to generate MCQs")
    
    prompt = f"""You are a clinical psychologist creating a detailed screening assessment.
Based on the patient interview below, generate EXACTLY {num_questions} DISTINCT multiple-choice questions.

CRITICAL INSTRUCTIONS:
1. QUANTITY: You MUST generate EXACTLY {num_questions} questions. Do not stop at 5 or 10.
2. CONTENT: Questions must be relevant to the patient's transcript but can include general logic/screening checks if needed to reach the count.
3. FORMAT: Return ONLY valid JSON.
4. OPTIONS: Each question must have exactly 4 options.

TRANSCRIPT:
{speech_text}

OUTPUT SCHEMA:
{{
  "questions": [
    {{
      "question": "Question text here...",
      "options": ["Option 1", "Option 2", "Option 3", "Option 4"]
    }}
  ]
}}
"""

    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "temperature": 0.85,
        "max_tokens": 1500,  # Optimized for 12 questions
        "top_p": 0.95,
        "stream": False
    }

    # Retry logic: attempt up to 3 times
    for attempt in range(1, 4):
        try:
            print(f"[MCQ generation attempt {attempt}] Calling Ollama at {OLLAMA_URL} for {num_questions} questions")
            resp = requests.post(OLLAMA_URL, json=payload, timeout=90)  # Increased timeout
            resp.raise_for_status()
            data = None
            try:
                data = resp.json()
                print(f"[MCQ generation attempt {attempt}] Response keys: {data.keys() if isinstance(data, dict) else 'not a dict'}")
                if isinstance(data, dict) and 'response' in data:
                    print(f"[MCQ generation attempt {attempt}] Got 'response' field, trying to parse JSON from it")
                    # Ollama returns response as a text field
                    response_text = data.get('response', '')
                    m = re.search(r'(\{.*"questions"\s*:\s*\[.*\]\s*\})', response_text, flags=re.S)
                    if m:
                        try:
                            data = json.loads(m.group(1))
                            print(f"[MCQ generation attempt {attempt}] Successfully parsed JSON from response field")
                        except Exception as pe:
                            print(f"[MCQ generation attempt {attempt}] Failed to parse JSON from response: {pe}")
                            data = None
            except Exception as je:
                print(f"[MCQ generation attempt {attempt}] JSON parse error: {je}")
                text_body = resp.text
                print(f"[MCQ generation attempt {attempt}] Response text (first 500 chars): {text_body[:500]}")
                m = re.search(r'(\{.*"questions"\s*:\s*\[.*\]\s*\})', text_body, flags=re.S)
                if m:
                    try:
                        data = json.loads(m.group(1))
                        print(f"[MCQ generation attempt {attempt}] Recovered JSON from text")
                    except Exception:
                        data = None

            questions = []
            if isinstance(data, dict) and "questions" in data and isinstance(data["questions"], list):
                print(f"[MCQ generation attempt {attempt}] Found {len(data['questions'])} questions in response")
                for q in data["questions"]:
                    if not isinstance(q, dict):
                        continue
                    qtext = _safe_normalize(q.get("question") or q.get("q") or "")
                    opts = q.get("options") or q.get("choices") or q.get("answers") or []
                    if isinstance(opts, str):
                        opts = [l.strip() for l in opts.splitlines() if l.strip()]
                    opts = [str(o) for o in opts if o]
                    # Ensure 4 distinct options, pad if needed
                    opts = list(dict.fromkeys([_safe_normalize(o) for o in opts if _safe_normalize(o)]))
                    if qtext and len(opts) >= 2:  # At least 2 options (will pad to 4)
                        # Check for duplicates using fuzzy matching or direct string comparison
                        is_duplicate = False
                        for existing_q in questions:
                             # Simple strict check (normalized)
                            if qtext.lower() == existing_q["question"].lower():
                                is_duplicate = True
                                break
                            
                        if not is_duplicate:
                            opts = _ensure_four_unique_options(opts)
                            questions.append({"question": qtext, "options": opts})
                            
                    if len(questions) >= num_questions:
                        break

            # If LLM produced enough questions, return them
            if len(questions) >= num_questions:
                print(f"[MCQ generation attempt {attempt}] SUCCESS: Generated {len(questions)} questions")
                random.shuffle(questions)
                return questions[:num_questions]
            elif len(questions) >= max(5, num_questions - 3):
                # If we're close, accept it
                print(f"[MCQ generation attempt {attempt}] ACCEPTABLE: Generated {len(questions)} questions (close to {num_questions})")
                random.shuffle(questions)
                return questions[:num_questions]
            # Otherwise retry
            print(f"[MCQ generation attempt {attempt}] Insufficient questions ({len(questions)}/{num_questions}), retrying...")

        except requests.ConnectionError as ce:
            print(f"[MCQ generation attempt {attempt}] Connection error: {ce}")
            if attempt < 3:
                continue
            raise HTTPException(500, f"Cannot connect to Ollama at {OLLAMA_URL}. Is Ollama running?")
        except Exception as e:
            print(f"[MCQ generation attempt {attempt}] Error: {e}")
            if attempt < 3:
                continue
            raise HTTPException(500, f"LLM MCQ generation failed after 3 attempts: {str(e)}")

    # If we exhausted retries without enough valid questions, raise error
    raise HTTPException(500, f"Failed to generate {num_questions} distinct MCQ questions after 3 retries")


def read_json(path: Path) -> Dict:
    if not path.exists():
        return {}
    return json.loads(path.read_text(encoding="utf-8"))


def write_json(path: Path, data: Dict):
    path.write_text(json.dumps(data, indent=2), encoding="utf-8")


def load_speech_text(session_id: str) -> str:
    # Prefer the finalized folder's generated/raw transcript (may contain
    # LLM-generated expanded text). Fall back to finalized speech_transcript,
    # then legacy `final` folder, then attempt to assemble from q*.json parts.
    finalized_dir = SESSIONS_DIR / session_id / "finalized"
    # Prefer the speech transcript (the original TXT generated from speech finalization).
    # Fall back to raw_transcript (if present) and then normalized (if available).
    txt_path = finalized_dir / "speech_transcript.txt"
    if not txt_path.exists():
        txt_path = finalized_dir / "raw_transcript.txt"
    if not txt_path.exists():
        txt_path = finalized_dir / "normalized_transcript.txt"
    if not txt_path.exists():
        txt_path = SESSIONS_DIR / session_id / "final" / "speech_transcript.txt"
    if txt_path.exists():
        return txt_path.read_text(encoding="utf-8")

    # Fallback: attempt to assemble transcript from individual qN.json files
    sess_dir = SESSIONS_DIR / session_id
    if not sess_dir.exists():
        raise HTTPException(404, "Session not found")

    parts = []
    for qf in sorted(sess_dir.glob('q*.json')):
        try:
            data = json.loads(qf.read_text(encoding='utf-8'))
            t = data.get('transcript', '').strip()
            if t:
                parts.append(t)
        except Exception:
            continue

    if parts:
        return "\n\n".join(parts)

    raise HTTPException(400, "Speech transcript not found. Finalize speech first.")


@router.post("/start")
async def start_text_session(session_id: str = Form(...)):
    """Start text MCQ session by loading speech transcript and generating 12 MCQs."""
    session_path = SESSIONS_DIR / session_id
    if not session_path.exists():
        raise HTTPException(404, "Session not found")
    
    try:
        speech_text = load_speech_text(session_id)
        print(f"[DEBUG] Loaded speech text for session {session_id}: {len(speech_text)} chars")
    except HTTPException as e:
        raise e
    except Exception as e:
        print(f"[DEBUG] Failed to load speech text: {e}")
        raise HTTPException(400, f"Failed to load speech transcript: {e}")
    
    if not speech_text or len(speech_text.strip()) < 20:
        print(f"[DEBUG] Speech transcript too short: {len(speech_text)} chars")
        raise HTTPException(400, "Speech transcript is too short to generate MCQs. Please complete the speech assessment first.")
    
    try:
        print(f"[DEBUG] Generating MCQs from speech text...")
        questions = generate_text_mcqs(speech_text, session_id=session_id)
        print(f"[DEBUG] Generated {len(questions)} questions")
    except HTTPException as e:
        raise e
    except Exception as e:
        print(f"[DEBUG] MCQ generation error: {e}")
        raise HTTPException(500, f"MCQ generation failed: {e}")

    if not questions or len(questions) == 0:
        raise HTTPException(500, "No questions generated")

    state = {
        "session_id": session_id,
        "current_index": 1,
        "total_questions": len(questions),
        "questions": questions,
        "answers": {}
    }

    write_json(session_path / "text_state.json", state)

    return {
        "status": "text_session_started",
        "total_questions": len(questions),
        "questions": questions
    }


@router.get("/next/{session_id}")
async def next_text_question(session_id: str):
    """
    Get the next question and automatically increment current_index.
    Returns the NEXT question (increments index before returning).
    """
    state_data = get_cached_state(session_id)
    
    if not state_data:
        raise HTTPException(404, "Text session not started")
    
    questions = state_data.get("questions", [])
    total = len(questions)
    
    if not questions:
        raise HTTPException(404, "No questions available")
    
    # Increment current_index to get the next question
    current_idx = state_data.get("current_index", 1)
    next_idx = current_idx + 1
    
    # Check if we're done
    if next_idx > total:
        return {"status": "completed"}
    
    # Update state with new current_index
    state_data["current_index"] = next_idx
    state_path = SESSIONS_DIR / session_id / "text_state.json"
    try:
        state_path.write_text(json.dumps(state_data), encoding="utf-8")
        # Invalidate cache after write
        if session_id in _session_cache:
            del _session_cache[session_id]
    except Exception as e:
        print(f"[WARNING] Failed to update current_index: {e}")
        # Continue anyway - return next question even if state update failed
    
    q = questions[next_idx - 1]
    
    return {
        "question_index": next_idx,
        "question": q["question"],
        "options": q["options"],
        "total": total
    }


@router.post("/answer")
async def save_text_answer(
    session_id: str = Form(...),
    option: str = Form(...),
    question_index: str = Form(None)  # Optional: which question this answer is for
):
    """
    Save user's answer to a question.
    OPTIMIZED: Only update answers dict, minimal disk I/O.
    Accepts question_index from client (preferred) or uses current_index as fallback.
    """
    state_path = SESSIONS_DIR / session_id / "text_state.json"
    
    state_data = get_cached_state(session_id)
    if not state_data:
        raise HTTPException(404, "Text session not started")
    
    # Use provided question_index if available, otherwise fall back to current_index
    if question_index:
        try:
            q_idx = int(question_index)
        except ValueError:
            raise HTTPException(400, "Invalid question_index")
    else:
        q_idx = state_data.get("current_index", 1)
    
    # Validate question index is within bounds
    if q_idx < 1 or q_idx > len(state_data.get("questions", [])):
        raise HTTPException(400, f"Question index {q_idx} out of range")
    
    # Save the answer
    state_data["answers"][str(q_idx)] = option
    
    # Quick write - only update answers, minimal state
    try:
        state_path.write_text(json.dumps(state_data), encoding="utf-8")
        # Invalidate cache after write
        if session_id in _session_cache:
            del _session_cache[session_id]
    except Exception as e:
        raise HTTPException(500, f"Failed to save answer: {e}")
    
    return {"status": "saved", "question_index": q_idx}


@router.post("/finalize")
async def finalize_text(session_id: str = Form(...)):
    """
    Finalize MCQ session:
    1. Load speech_transcript.txt and remove any old MCQ section (if re-submitting)
    2. Append fresh MCQ Q&A from current state
    3. Convert full transcript to conversational narrative format using LLM
    4. Save as final_transcript.txt
    5. Call trained model with audio + final transcript for PHQ assessment
    """
    session_path = SESSIONS_DIR / session_id
    state = read_json(session_path / "text_state.json")

    if not state:
        raise HTTPException(404, "Text session not started")

    final_dir = session_path / "finalized"
    final_dir.mkdir(parents=True, exist_ok=True)
    speech_txt_path = final_dir / "speech_transcript.txt"

    # Read current speech_transcript and remove any old MCQ sections (for re-submissions)
    raw_content = ""
    if speech_txt_path.exists():
        raw_content = speech_txt_path.read_text(encoding="utf-8")
        # Remove old MCQ section if present (everything after "Question 11:" or "Question 10+")
        # Keep only the speech assessment part (Q1-Q10)
        lines = raw_content.splitlines()
        new_lines = []
        for line in lines:
            if line.strip().startswith("Question 11:") or line.strip().startswith("Answer 11:"):
                break  # Stop here, discard all old MCQ content
            new_lines.append(line)
        raw_content = "\n".join(new_lines).rstrip()
        print(f"[Text Finalize] Removed old MCQ section. Kept {len(new_lines)} lines of speech assessment")

    # Build fresh MCQ section with current state answers
    # Include ALL questions, even those without answers (they'll be marked as unanswered)
    mcq_lines = []
    answered_count = 0
    for i, q in enumerate(state["questions"], start=1):
        ans = state["answers"].get(str(i), "").strip()
        mcq_lines.append(f"Question {i + 10}: {q['question']}")
        if ans:
            mcq_lines.append(f"Answer {i + 10}: {ans}")
            answered_count += 1
        else:
            mcq_lines.append(f"Answer {i + 10}: [Not answered]")
        mcq_lines.append("")  # blank line for readability
    
    print(f"[Text Finalize] Built fresh MCQ section with {len(state['questions'])} total questions")
    print(f"[Text Finalize] Answered {answered_count}/{len(state['questions'])} questions")
    print(f"[Text Finalize] All answers collected: {state['answers']}")

    # Combine speech assessment + fresh MCQ and write
    full_content = raw_content
    if mcq_lines:
        full_content = full_content + "\n\n" + "\n".join(mcq_lines)
    
    try:
        speech_txt_path.write_text(full_content, encoding="utf-8")
        print(f"[Text Finalize] Wrote speech_transcript.txt ({len(full_content)} chars)")
    except Exception as e:
        raise HTTPException(500, f"Failed to write speech transcript: {e}")

    # Read complete transcript and convert to conversational narrative using LLM
    try:
        final_transcript = await _convert_to_narrative_transcript(full_content)
        final_path = final_dir / "final_transcript.txt"
        final_path.write_text(final_transcript, encoding="utf-8")
        print(f"[Text Finalize] Created final_transcript.txt ({len(final_transcript)} chars)")
    except Exception as e:
        raise HTTPException(500, f"Failed to create final transcript: {e}")

    # Call trained model for PHQ assessment (audio + final transcript)
    try:
        audio_path = final_dir / "speech_audio.wav"
        if not audio_path.exists():
            raise HTTPException(400, "speech_audio.wav not found")
        
        # Call inference endpoint with audio and final transcript
        raw_results = await _call_trained_model(session_id, audio_path, final_path)
        print(f"[Text Finalize] Raw Model Results: {raw_results}")

        # ---------------------------------------------------------
        # TASK 3: LLM-BASED VERIFICATION LAYER
        # Role: Clinical Reasoning Assistant
        # ---------------------------------------------------------
        try:
            verified_results = await verify_results_with_llm(final_transcript, raw_results)
            print(f"[Text Finalize] LLM Verified Results: {verified_results}")
            results = verified_results
        except Exception as ve:
            print(f"[Text Finalize] Verification layer failed: {ve}. Using raw results.")
            results = raw_results
        
    except HTTPException as e:
        raise e
    except Exception as e:
        raise HTTPException(500, f"Trained model assessment failed: {e}")

    return {"status": "text_completed", "results": results}


async def verify_results_with_llm(transcript: str, raw_results: dict) -> dict:
    """
    LLM Layer to validate or adjust ML model outputs.
    Acts as a clinical reasoning assistant.
    """
    # Extract raw model data
    phq_score = raw_results.get('phq_model', {}).get('score', 0)
    severity_class = raw_results.get('severity_model', {}).get('fused_name', 'Unknown')
    
    prompt = f"""TASK: LLM-Based Verification Layer
    
    Role:
    - Act as a clinical reasoning assistant
    - Do NOT replace the ML model completely (unless major mismatch)
    - Only validate or adjust outputs based on clinical evidence in the transcript
    
    INPUTS:
    - Transcript: "{transcript[:2500]}..." [Truncated for context if needed]
    - Model-Predicted PHQ Score: {phq_score}
    - Model-Predicted Severity: {severity_class}
    
    RESPONSIBILITIES:
    1. Check if predicted severity matches language intensity/symptoms in transcript.
    2. Detect RED FLAGS (CRITICAL):
       - Suicidal ideation (e.g., "kill myself", "better off dead")
       - Hopelessness
       - Crisis markers
    3. If mismatch is detected:
       - Suggest upward or downward adjustment.
       - Provide justification.
    
    CRITICAL REQUIREMENT:
    - Your explanation MUST explicitly state: "Based on voice and text analysis, ..." at the beginning.
    
    CONSTRAINTS:
    - Do NOT invent symptoms.
    - Do NOT downgrade suicidal content (Always Severity 15+ if suicidal).
    
    OUTPUT FORMAT:
    Return ONLY valid JSON with this structure:
    {{
      "verified_score": <float>,
      "verified_severity": "<string_class>",
      "explanation": "Based on voice and text analysis, <rest_of_explanation>",
      "adjustment_made": <boolean>
    }}
    """

    print("[Verification Layer] Calling Ollama to verify results...")
    payload = {
        "model": OLLAMA_MODEL,
        "prompt": prompt,
        "temperature": 0.2, # Low temp for strict reasoning
        "max_tokens": 500,
        "stream": False,
        "format": "json"
    }
    
    try:
        r = requests.post(OLLAMA_URL, json=payload, timeout=60)
        r.raise_for_status()
        resp = r.json()
        
        # Parse output
        llm_out = json.loads(resp.get('response', '{}'))
        
        # Construct final result merging Raw + Verification
        final_result = raw_results.copy()
        final_result['verification'] = llm_out
        
        # If adjustment made, update the top-level display fields
        if llm_out.get('adjustment_made'):
            final_result['phq_model']['score'] = llm_out.get('verified_score')
            final_result['severity_model']['fused_name'] = llm_out.get('verified_severity')
            final_result['summary'] = llm_out.get('explanation')
            
        return final_result

    except Exception as e:
        print(f"[Verification Layer] Error: {e}")
        # Return raw results if validation fails
        return raw_results





async def _convert_to_narrative_transcript(text: str) -> str:
    """Convert Q&A format to first-person narrative conversation between counselor and patient."""
    prompt = f"""Rewrite the following interview transcript into a detailed, first-person narrative conversation.

Rules:
- Format as natural dialogue between Counselor and Patient
- Counselor asks the questions (keep questions meaningful, conversational)
- Patient responds in first-person perspective with detailed, thoughtful answers
- Expand answers into complete sentences while preserving meaning
- For MCQ answers (e.g., "Often", "Moderately", "low energy"): Convert them to natural spoken responses
  Example: If answer is "Often", patient might say "Yes, quite often actually"
  Example: If answer is "Moderately", patient might say "I'd say it's moderate, not severe but noticeable"
  Example: If answer is "low energy", patient might say "I've been experiencing low energy throughout the day"
- Do not add new facts or diagnose
- Do not exaggerate emotional tone
- Keep emotional tone unchanged from original
- NO question numbers or markers (e.g., Question 11:, Answer 11:, Q1:)
- NO section headers or partitions (remove any "--- TEXT MODULE ---", "--- SPEECH ---" headers)
- Remove any duplicate questions or answers
- Create ONE seamless conversation (combine speech assessment + MCQ into single flowing dialogue)
- Make it read like a natural therapy session transcript

Example MCQ conversion:
Input: Question 11: How often do you experience sadness?
Answer 11: Often

Output:
Counselor: How often do you experience sadness?
Patient: I experience sadness quite often, I'd say.

ORIGINAL TRANSCRIPT:
{text}

OUTPUT: (Counselor/Patient dialogue, no headers, no duplicates, expanded detailed answers, first-person narrative, natural conversation flow)
"""
    
    try:
        print(f"[Narrative Conversion] Converting to first-person narrative with MCQ normalization...")
        r = requests.post(
            OLLAMA_URL,
            json={"model": OLLAMA_MODEL, "prompt": prompt, "stream": False, "temperature": 0.3, "max_tokens": 4000},
            timeout=120
        )
        r.raise_for_status()
        resp = r.json()
        narrative = resp.get("response", text) if isinstance(resp, dict) else r.text
        print(f"[Narrative Conversion] Success, narrative length: {len(narrative)} chars")
        return narrative if narrative.strip() else text
    except Exception as e:
        print(f"[Narrative Conversion] Error: {e}, using fallback formatting")
        # Fallback: simple formatting without expansion
        lines = text.splitlines()
        result = []
        seen_questions = set()
        
        for line in lines:
            line = line.strip()
            if not line or "--- TEXT MODULE ---" in line or "--- SPEECH" in line:
                continue
                
            if line.startswith("Question "):
                # Extract just the question text
                parts = line.split(":", 1)
                if len(parts) > 1:
                    q_text = parts[1].strip()
                    # Avoid duplicates
                    if q_text not in seen_questions:
                        result.append(f"Counselor: {q_text}")
                        seen_questions.add(q_text)
                        
            elif line.startswith("Answer "):
                # Extract just the answer text
                parts = line.split(":", 1)
                if len(parts) > 1:
                    a_text = parts[1].strip()
                    if a_text:
                        result.append(f"Patient: {a_text}")
                        
        return "\n\n".join(result)



async def _call_trained_model(session_id: str, audio_path: Path, final_text_path: Path) -> dict:
    """Call the trained PHQ model with final narrative transcript and audio."""
    try:
        from app.inference_local import run_local_inference
        
        # Ensure both input files exist
        if not audio_path.exists():
            raise FileNotFoundError(f"Audio file not found: {audio_path}")
        if not final_text_path.exists():
            raise FileNotFoundError(f"Final transcript file not found: {final_text_path}")
        
        print(f"[Model Inference] Calling run_local_inference for session {session_id}")
        print(f"[Model Inference] Input files:")
        print(f"  - Audio: {audio_path}")
        print(f"  - Text: {final_text_path}")
        
        # Call inference with final_transcript.txt and speech_audio.wav
        results = run_local_inference(str(audio_path.parent), str(final_text_path.parent))
        print(f"[Model Inference] Results: {results}")
        return results
    except FileNotFoundError as fe:
        print(f"[Model Inference] File error: {fe}")
        raise HTTPException(400, str(fe))
    except Exception as e:
        print(f"[Model Inference] Error: {e}, returning placeholder")
        # Fallback: return placeholder structure
        return {
            "phq_model": {"score": 0, "status": "pending"},
            "severity_model": {"severity": "unknown", "status": "pending"},
            "status": "inference_pending"
        }



@router.post("/prepare")
async def prepare_for_inference(session_id: str = Form(...)):
    session_path = SESSIONS_DIR / session_id
    if not session_path.exists():
        raise HTTPException(404, "Session not found")

    final_dir = session_path / "finalized"
    required = [final_dir / "speech_audio.wav", final_dir / "raw_transcript.txt"]
    missing = [p for p in required if not p.exists()]
    if missing:
        msgs = ", ".join(str(p.name) for p in missing)
        raise HTTPException(400, f"Session not finalized. Missing files: {msgs}")

    try:
        prepare_inputs_for_inference(session_id)
        return {"status": "prepared"}
    except FileNotFoundError as e:
        raise HTTPException(400, f"Preparation failed: {e}")
    except Exception as e:
        raise HTTPException(500, f"Preparation failed: {e}")