# Local inference bridge: uses src/inference_custom models when available,
# otherwise falls back to the mock inference wrapper.
import os
import json
from pathlib import Path

try:
    from src import inference_custom as ic
except Exception:
    ic = None

try:
    from src import inference_wrapper as iw
except Exception:
    iw = None


def run_local_inference(session_path: str, final_dir: str):
    """
    Run local pretrained models (if available) against files in `final_dir`.
    Uses final_transcript.txt (expanded narrative) and speech_audio.wav.
    Returns a dict compatible with the run_inference endpoint's `results`.
    Falls back to `inference_wrapper.call_inference` if models or functions missing.
    """
    session_path = Path(session_path)
    final_dir = Path(final_dir)

    audio_path = final_dir / "speech_audio.wav"
    
    # Prefer final_transcript.txt (conversational narrative with MCQ)
    # Fallback to speech_transcript.txt (raw Q&A format)
    text_path = final_dir / "final_transcript.txt"
    if not text_path.exists():
        text_path = final_dir / "speech_transcript.txt"

    print(f"[Inference] Using audio file: {audio_path.name}")
    print(f"[Inference] Using text file:  {text_path.name}")

    # Prefer the full model implementation in src.inference_custom
    if ic is not None:
        try:
            if not audio_path.exists():
                print(f"[Inference] Audio file not found: {audio_path}")
                raise FileNotFoundError(f"Audio file not found: {audio_path}")
            
            if not text_path.exists():
                print(f"[Inference] Text file not found: {text_path}")
                raise FileNotFoundError(f"Text file not found: {text_path}")

            print(f"[Inference] Starting AI model analysis...")
            
            ic_res = None
            try:
                ic_res = ic.run_inference('both', str(audio_path), str(text_path))
            except Exception as inner_e:
                import traceback
                print(f"[Inference] Model error: {inner_e}")
                raise

            if isinstance(ic_res, dict):
                print(f"[Inference] Assessment completed.")
                try:
                    outp = {'session_id': str(session_path.name), 'results': ic_res}
                    (Path(final_dir) / 'inference_response.json').write_text(json.dumps(outp, indent=2, ensure_ascii=False), encoding='utf-8')
                except Exception as e:
                    print(f"[Inference] Could not save result file: {e}")
                return ic_res
        except Exception as e:
            import traceback
            print(f"[Inference] Model run failed: {e}")

    # fallback: use inference_wrapper if available
    if iw is not None:
        try:
            print(f"[Inference] Falling back to backup inference method...")
            res = iw.call_inference(str(audio_path), str(text_path), str(session_path))
            print(f"[Inference] Backup inference completed.")
            return {'phq_model': {'score': res.get('score')}, 'severity_model': {'diagnosis': res.get('diagnosis'), 'explanation': res.get('explanation')}}
        except Exception as e:
            print(f"[Inference] Backup method also failed: {e}")

    # last resort: return minimal placeholder
    print(f"[Inference] No models available — returning placeholder result.")
    return {'phq_model': {'score': None, 'status': 'error'}, 'severity_model': {'severity': 'unknown', 'status': 'model_not_available'}}
