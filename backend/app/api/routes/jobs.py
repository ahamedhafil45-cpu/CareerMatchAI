"""
CareerMatch AI — Job Recommendation & Job Match Score Routes
(/api/v1/recommend, /api/v1/jobs, /api/v1/jobs/recommend, /api/v1/jobs/match-score)
"""

from typing import Optional
from fastapi import APIRouter, Query, Body
from backend.app.schemas.api_schemas import JobRecommendationRequest, JobMatchScoreRequest
from backend.app.services.job_service import recommend_jobs, list_catalog_jobs
from backend.app.services.matching_service import calculate_job_match_score

router = APIRouter(tags=["Features 2 & 3: Smart Job Recommendation & Match Score"])


@router.post("/recommend")
def recommend_jobs_frontend_contract(
    payload: Optional[JobRecommendationRequest] = Body(default=None),
    role: Optional[str] = Query(default=None),
    category: Optional[str] = Query(default=None),
    skills: Optional[str] = Query(default=None, description="Comma-separated skills list"),
    top_k: int = Query(default=10, ge=1, le=50),
):
    """
    Matches src/services/api.js contract: POST /api/v1/recommend (accepts query params or JSON body).
    """
    req = payload or JobRecommendationRequest()
    skill_list = req.skills
    if not skill_list and skills:
        skill_list = [s.strip() for s in skills.split(",") if s.strip()]

    return recommend_jobs(
        skills=skill_list,
        resume_text=req.resume_text or "",
        predicted_role=role or req.predicted_role or "Data Scientist",
        predicted_domain=category or req.predicted_domain or "INFORMATION-TECHNOLOGY",
        years_experience=req.years_experience,
        category_filter=category or req.category_filter,
        top_k=req.top_k if payload else top_k,
    )


@router.post("/jobs/recommend")
def recommend_jobs_standard(payload: JobRecommendationRequest):
    """
    Recommends relevant jobs dynamically based on candidate skills, resume text, and role/domain.
    """
    return recommend_jobs(
        skills=payload.skills,
        resume_text=payload.resume_text or "",
        predicted_role=payload.predicted_role or "Data Scientist",
        predicted_domain=payload.predicted_domain or "INFORMATION-TECHNOLOGY",
        years_experience=payload.years_experience,
        category_filter=payload.category_filter,
        top_k=payload.top_k,
    )


@router.get("/jobs")
def get_jobs_catalog(
    category: Optional[str] = Query(default=None, description="Filter by category (e.g. INFORMATION-TECHNOLOGY, FINANCE, HR, SALES)"),
    search: Optional[str] = Query(default=None, description="Search keyword in title or skills"),
    limit: int = Query(default=25, ge=1, le=100),
):
    """
    Matches src/services/api.js contract: GET /api/v1/jobs.
    Returns real indexed jobs from the cleaned job corpus.
    """
    return list_catalog_jobs(category=category, search=search, limit=limit)


@router.post("/jobs/match-score")
def compute_job_match_score(payload: JobMatchScoreRequest):
    """
    Feature 3: Compares a candidate's resume/skills against a specific job ID or job description
    and returns a transparent Match Score (0-100%), matched/missing skills, and explanation.
    """
    return calculate_job_match_score(
        resume_text=payload.resume_text or "",
        candidate_skills=payload.candidate_skills,
        years_experience=payload.years_experience,
        candidate_domain=payload.candidate_domain or "INFORMATION-TECHNOLOGY",
        job_id=payload.job_id,
        job_title=payload.job_title,
        job_description=payload.job_description,
        job_required_skills=payload.job_required_skills,
    )

