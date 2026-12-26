"""
CareerMatch AI — Resume Improvement Suggestions Routes (/api/v1/suggestions)
"""

from fastapi import APIRouter, HTTPException
from backend.app.schemas.api_schemas import ResumeSuggestionsRequest
from backend.app.services.suggestion_service import generate_suggestions_for_resume

router = APIRouter(prefix="/suggestions", tags=["Feature 5: Resume Improvement Suggestions"])


@router.post("/generate")
def generate_resume_improvement_suggestions(payload: ResumeSuggestionsRequest):
    if len(payload.resume_text.strip()) < 20:
        raise HTTPException(
            status_code=422,
            detail="Resume text must contain at least 20 characters for diagnostic analysis.",
        )
    return generate_suggestions_for_resume(
        resume_text=payload.resume_text,
        target_role=payload.target_role,
        extracted_skills=payload.extracted_skills,
    )

