"""
CareerMatch AI — Resume Analyzer Service (Feature 1)
Extracts PDF text, predicts 30-class Career Role + 5-class Macro Domain,
extracts categorized skills, runs Skill Gap Analysis, Job Recommendation,
and Resume Suggestions, and persists results to the Excel Workbook Database.
"""

from typing import Dict, Any, Optional
import numpy as np
from backend.app.ml.model_loader import model_registry
from backend.app.utils.pdf_extractor import validate_and_extract_pdf, parse_resume_structure
from backend.app.services.job_service import recommend_jobs
from backend.app.services.skill_gap_service import analyze_candidate_skill_gap
from backend.app.services.suggestion_service import generate_suggestions_for_resume
from backend.app.database.excel_manager import excel_manager
from ml_training.preprocessing.text_cleaner import normalize_for_ml


def analyze_resume_text_or_pdf(
    resume_text: str,
    filename: str = "Uploaded_Resume.pdf",
    file_size_bytes: int = 0,
    page_count: int = 1,
    target_role: Optional[str] = None,
    user_id: str = "usr_default",
    user_email: str = "ahamedhafil@email.com",
    persist_to_excel: bool = True,
) -> Dict[str, Any]:
    model_registry.load_all()

    structure_meta = parse_resume_structure(resume_text, page_count=page_count, file_size_bytes=file_size_bytes)
    clean_text = normalize_for_ml(resume_text)

    # 1. Predict 30-Class Career Role
    X_role = model_registry.role_vectorizer.transform([clean_text])
    predicted_role = str(model_registry.role_classifier.predict(X_role)[0])
    role_probs = model_registry.role_classifier.predict_proba(X_role)[0]
    top3_idx = np.argsort(role_probs)[::-1][:3]
    top_3_roles = [
        {
            "role": str(model_registry.role_classifier.classes_[i]),
            "confidence_percentage": round(float(role_probs[i]) * 100.0, 2),
        }
        for i in top3_idx
    ]
    role_confidence_pct = top_3_roles[0]["confidence_percentage"]

    # 2. Predict 5-Class Macro Domain (with Role-to-Domain map override for high-confidence HR/Sales/Finance roles)
    X_dom = model_registry.domain_vectorizer.transform([clean_text])
    raw_dom = str(model_registry.domain_classifier.predict(X_dom)[0])
    if role_confidence_pct >= 25.0 and predicted_role in model_registry.role_to_domain_map:
        mapped_dom = model_registry.role_to_domain_map[predicted_role]
        predicted_domain = mapped_dom if mapped_dom != "INFORMATION-TECHNOLOGY" else raw_dom
    else:
        predicted_domain = raw_dom

    # 3. Extract Skills by Category
    skills_res = model_registry.extract_skills(resume_text)
    extracted_skills = skills_res["all_skills"]

    # 4. Run Skill Gap Analysis for Target Role (or Predicted Role if not specified)
    effective_target_role = target_role or predicted_role
    skill_gap = analyze_candidate_skill_gap(
        candidate_skills=extracted_skills,
        target_role=effective_target_role,
        resume_text=resume_text,
    )

    # 5. Generate Resume Improvement Suggestions
    suggestions = generate_suggestions_for_resume(
        resume_text=resume_text,
        target_role=effective_target_role,
        extracted_skills=extracted_skills,
    )

    # 6. Generate Top Job Recommendations
    rec_res = recommend_jobs(
        skills=extracted_skills,
        resume_text=resume_text,
        predicted_role=predicted_role,
        predicted_domain=predicted_domain,
        years_experience=structure_meta["estimated_years_experience"],
        top_k=10,
    )
    recommended_jobs = rec_res["recommendations"]

    # 7. Persist to Excel Workbook Database if enabled
    persistence_info = {"persisted": False}
    if persist_to_excel:
        excel_manager.ensure_workbook_initialized()
        saved_ids = excel_manager.save_complete_analysis(
            user_id=user_id,
            user_email=user_email,
            filename=filename,
            file_size_bytes=file_size_bytes,
            word_count=structure_meta["word_count"],
            extracted_skills=extracted_skills,
            education_summary=", ".join(structure_meta["education_extracted"]),
            experience_years=structure_meta["estimated_years_experience"],
            predicted_role=predicted_role,
            role_confidence_pct=role_confidence_pct,
            top_3_roles=top_3_roles,
            predicted_domain=predicted_domain,
            overall_resume_score=suggestions["overall_resume_quality_score"],
            role_readiness_pct=skill_gap["role_readiness_percentage"],
            skill_gap=skill_gap,
            suggestions=suggestions,
            recommended_jobs=recommended_jobs,
        )
        persistence_info = {"persisted": True, **saved_ids}

    return {
        "analysis_id": persistence_info.get("analysis_id", "anl_live_preview"),
        "resume_id": persistence_info.get("resume_id", "res_live_preview"),
        "filename": filename,
        "resume_text": resume_text,
        "file_metadata": structure_meta,
        "classification": {
            "predicted_career_role": predicted_role,
            "role_confidence_percentage": role_confidence_pct,
            "top_3_predicted_roles": top_3_roles,
            "predicted_macro_domain": predicted_domain,
        },
        "skills": {
            "total_skills_identified": skills_res["skill_count"],
            "all_skills": extracted_skills,
            "skills_by_category": skills_res["by_category"],
        },
        "resume_quality_score": suggestions["overall_resume_quality_score"],
        "skill_gap_analysis": skill_gap,
        "resume_suggestions": suggestions,
        "job_recommendations": recommended_jobs,
        "storage": persistence_info,
    }


def analyze_uploaded_pdf_bytes(
    file_bytes: bytes,
    filename: str,
    target_role: Optional[str] = None,
    user_id: str = "usr_default",
    user_email: str = "ahamedhafil@email.com",
    persist_to_excel: bool = True,
) -> Dict[str, Any]:
    full_text, pdf_meta = validate_and_extract_pdf(file_bytes, filename)
    return analyze_resume_text_or_pdf(
        resume_text=full_text,
        filename=filename,
        file_size_bytes=len(file_bytes),
        page_count=pdf_meta["page_count"],
        target_role=target_role,
        user_id=user_id,
        user_email=user_email,
        persist_to_excel=persist_to_excel,
    )

