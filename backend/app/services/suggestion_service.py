"""
CareerMatch AI — Resume Improvement Suggestions Service (Feature 5)
Uses the 6-Dimension Transparent NLP Diagnostic Engine.
Never invents qualifications, projects, or work experience.
"""

from typing import List, Dict, Any, Optional
from backend.app.ml.model_loader import model_registry
from backend.app.services.skill_gap_service import analyze_candidate_skill_gap
from ml_training.scripts.eval_feature4_5_skill_gap_and_suggestions import generate_resume_suggestions


def generate_suggestions_for_resume(
    resume_text: str,
    target_role: str = "Data Scientist",
    extracted_skills: Optional[List[str]] = None,
) -> Dict[str, Any]:
    model_registry.load_all()

    if extracted_skills is None:
        ext = model_registry.extract_skills(resume_text)
        skills_list = ext["all_skills"]
    else:
        skills_list = list(extracted_skills)

    gap_res = analyze_candidate_skill_gap(skills_list, target_role=target_role, resume_text=resume_text)
    diag = generate_resume_suggestions(resume_text, skills_list, gap_res)

    return {
        "target_role": gap_res["target_role"],
        "overall_resume_quality_score": diag["overall_resume_quality_score"],
        "dimension_scores": diag["dimension_scores"],
        "diagnostics": diag["diagnostics"],
        "missing_role_keywords": gap_res["missing_critical_skills"][:8],
        "matched_role_keywords": gap_res["matched_skills"][:12],
        "suggestions": diag["suggestions"],
        "integrity_note": "All suggestions are derived strictly from the uploaded resume content and target role benchmarks without fabricating qualifications or experience.",
    }

