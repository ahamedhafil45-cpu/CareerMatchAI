"""
CareerMatch AI — Resume Analyzer Routes (/api/v1/analyze-resume & /api/v1/resume/analyze)
Supports both the existing frontend API contract ('resume' form field at POST /api/v1/analyze-resume)
and the modular POST /api/v1/resume/analyze endpoint.
"""

from typing import Optional
from fastapi import APIRouter, UploadFile, File, Form, Depends, HTTPException
from backend.app.services.resume_service import analyze_uploaded_pdf_bytes
from backend.app.api.deps import get_current_user_optional

router = APIRouter(tags=["Feature 1: AI Resume Analyzer"])


def _process_pdf_upload(
    file: UploadFile,
    target_role: Optional[str],
    current_user: dict,
):
    if not file or not file.filename:
        raise HTTPException(status_code=400, detail="No PDF file provided.")
    try:
        file_bytes = file.file.read()
        result = analyze_uploaded_pdf_bytes(
            file_bytes=file_bytes,
            filename=file.filename,
            target_role=target_role,
            user_id=current_user["user_id"],
            user_email=current_user["email"],
            persist_to_excel=True,
        )
        return result
    except ValueError as ve:
        raise HTTPException(status_code=422, detail=str(ve))
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Resume analysis failed: {exc}")


@router.post("/analyze-resume")
def analyze_resume_frontend_contract(
    resume: UploadFile = File(..., description="PDF resume file (field name 'resume')"),
    target_role: Optional[str] = Form(default=None),
    current_user: dict = Depends(get_current_user_optional),
):
    """
    Matches src/services/api.js contract: POST /api/v1/analyze-resume with FormData field 'resume'.
    """
    return _process_pdf_upload(resume, target_role, current_user)


@router.post("/resume/analyze")
def analyze_resume_standard(
    file: UploadFile = File(..., description="PDF resume file"),
    target_role: Optional[str] = Form(default=None),
    current_user: dict = Depends(get_current_user_optional),
):
    """
    Standard Swagger endpoint for uploading a PDF resume and running full ML/NLP analysis.
    """
    return _process_pdf_upload(file, target_role, current_user)

