import io
import json
import os
from pathlib import Path
from typing import Optional, Tuple

from dotenv import load_dotenv
from fastapi import HTTPException
from PIL import Image, ImageOps

from models import AuditResponse, AuditResult, NutritionFacts

# Load .env from root or backend/
ROOT_ENV = Path(__file__).resolve().parent.parent / ".env"
BACKEND_ENV = Path(__file__).resolve().parent / ".env"
load_dotenv(dotenv_path=ROOT_ENV, override=False)
load_dotenv(dotenv_path=BACKEND_ENV, override=False)

SYSTEM_INSTRUCTION = """You are LabelLie, an uncompromising, evidence-based food-label auditor.
You are given TWO photographs of a packaged food product:
1. Front-of-pack marketing label
2. Back-of-pack nutrition facts table & ingredient list

Your job:
- Extract all major front-of-pack marketing claims (e.g., "No Added Sugar", "High Fiber", "Made with Real Fruit", "High Protein", "Heart Healthy").
- Cross-check each claim against the back-of-pack ingredient list and nutrition facts table.
- Detect serving-size tricks (e.g., 15g or 20g serving on a 75g or 100g single-eat packet) and extract per-serving values AND total packet weight.
- Flag disguised sugars (maltodextrin, dextrose, invert sugar syrup, liquid glucose, high-fructose corn syrup, maltitol, jaggery/honey used as sugar), cheap fillers (palm oil, refined wheat flour/maida), and ultra-processed additives (MSG/621, hydrogenated oils, artificial sweeteners).
- Compute a transparent Marketing BS Score from 0 (completely honest, minimally processed) to 100 (severe marketing deception).
- Return ONLY a valid JSON object matching the exact schema requested. No markdown fences, no commentary outside JSON."""


def has_valid_api_key() -> bool:
    key = os.getenv("GEMINI_API_KEY", "").strip()
    return bool(key and key != "your_gemini_api_key_here")


def normalize_serving_math(audit: AuditResult) -> AuditResult:
    """Ensure servings_per_packet and per_packet nutrition math are strictly consistent."""
    st = audit.serving_trick
    if st.claimed_serving_g > 0 and st.total_packet_g > 0:
        ratio = round(st.total_packet_g / st.claimed_serving_g, 2)
        st.servings_per_packet = ratio
        ps = st.per_serving
        st.per_packet = NutritionFacts(
            calories=round(ps.calories * ratio, 1),
            sugar_g=round(ps.sugar_g * ratio, 1),
            fat_g=round(ps.fat_g * ratio, 1),
            sodium_mg=round(ps.sodium_mg * ratio, 1),
        )
    return audit


def run_gemini_audit(
    front_bytes: bytes,
    back_bytes: bytes,
) -> AuditResponse:
    if not has_valid_api_key():
        raise HTTPException(
            status_code=503,
            detail="GEMINI_API_KEY is not configured in .env. Add your Google AI Studio key to run live Vision audits.",
        )

    model_name = os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite").strip() or "gemini-3.5-flash-lite"

    try:
        from google import genai
        from google.genai import types

        front_png, front_mime = _prepare_image_bytes(front_bytes)
        back_png, back_mime = _prepare_image_bytes(back_bytes)

        client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

        prompt = (
            "Audit this packaged food product using Image 1 (front marketing label) "
            "and Image 2 (back nutrition table and ingredients list). "
            "Follow the JSON schema strictly."
        )

        response = client.models.generate_content(
            model=model_name,
            contents=[
                prompt,
                types.Part.from_bytes(data=front_png, mime_type=front_mime),
                types.Part.from_bytes(data=back_png, mime_type=back_mime),
            ],
            config=types.GenerateContentConfig(
                system_instruction=SYSTEM_INSTRUCTION,
                response_mime_type="application/json",
                response_schema=AuditResult,
                temperature=0.2,
            ),
        )

        raw_text = response.text
        if not raw_text:
            raise ValueError("Empty response from Gemini API")

        parsed = AuditResult.model_validate_json(raw_text)
        parsed = normalize_serving_math(parsed)
        return AuditResponse(
            **parsed.model_dump(),
            is_fallback=False,
            model_used=model_name,
        )

    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=502, detail=f"Gemini Vision API error: {exc}")


def _prepare_image_bytes(raw_bytes: bytes) -> Tuple[bytes, str]:
    """Validate, fix EXIF phone rotation, resize if huge, and normalize to PNG."""
    img = Image.open(io.BytesIO(raw_bytes))
    img = ImageOps.exif_transpose(img)
    if img.mode not in ("RGB", "RGBA"):
        img = img.convert("RGB")
    max_dim = 1600
    if max(img.size) > max_dim:
        img.thumbnail((max_dim, max_dim), Image.Resampling.LANCZOS)
    buf = io.BytesIO()
    img.save(buf, format="PNG", optimize=True)
    return buf.getvalue(), "image/png"
