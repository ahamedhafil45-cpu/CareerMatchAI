"""
CareerMatch AI — Skill Gap Analysis Routes (/api/v1/skill-gap)
"""

from fastapi import APIRouter
from backend.app.schemas.api_schemas import SkillGapRequest
from backend.app.services.skill_gap_service import analyze_candidate_skill_gap
from backend.app.ml.model_loader import model_registry

router = APIRouter(prefix="/skill-gap", tags=["Feature 4: Skill Gap Analysis"])


@router.post("/analyze")
def run_skill_gap_analysis(payload: SkillGapRequest):
    return analyze_candidate_skill_gap(
        candidate_skills=payload.candidate_skills,
        target_role=payload.target_role,
        resume_text=payload.resume_text or "",
    )


@router.get("/roles")
def get_available_benchmark_roles():
    model_registry.load_all()
    roles = []
    for role_name, data in sorted(model_registry.role_skill_benchmarks.items()):
        roles.append({
            "role": role_name,
            "sample_count": data.get("sample_count", 0),
            "core_skills": data.get("core_skills", []),
            "secondary_skills": data.get("secondary_skills", []),
        })
    return {"total_roles": len(roles), "roles": roles}

