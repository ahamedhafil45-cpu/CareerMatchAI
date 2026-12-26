"""
CareerMatch AI — Smart Job Recommendation Service (Feature 2)
Recommends jobs dynamically from the 1,197 indexed real dataset jobs based on
actual candidate skills, resume text, predicted role/domain, and experience.
"""

from typing import List, Dict, Any, Optional
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from backend.app.ml.model_loader import model_registry
from ml_training.preprocessing.text_cleaner import normalize_for_ml


def recommend_jobs(
    skills: Optional[List[str]] = None,
    resume_text: str = "",
    predicted_role: str = "Data Scientist",
    predicted_domain: str = "INFORMATION-TECHNOLOGY",
    years_experience: float = 2.0,
    category_filter: Optional[str] = None,
    top_k: int = 10,
) -> Dict[str, Any]:
    model_registry.load_all()

    cand_skills = list(skills or [])
    if not cand_skills and resume_text:
        cand_skills = model_registry.extract_skills(resume_text)["all_skills"]

    synonyms = model_registry.synonyms_map
    cand_skill_set = {synonyms.get(s.lower().strip(), s.lower().strip()) for s in cand_skills if s.strip()}

    rec_index = model_registry.job_recommender_index
    vectorizer = rec_index["vectorizer"]
    job_matrix = rec_index["tfidf_matrix"]
    jobs = rec_index["jobs"]

    clean_resume = normalize_for_ml(resume_text)
    query_str = f"{predicted_role} {' '.join(cand_skill_set)} {' '.join(cand_skill_set)} {clean_resume}"
    q_vec = vectorizer.transform([query_str])
    cos_sims = cosine_similarity(q_vec, job_matrix).flatten()

    scored_jobs = []
    for idx, job in enumerate(jobs):
        if category_filter and category_filter.upper() != "ALL":
            if job["category"].upper() != category_filter.strip().upper():
                continue

        j_skills = job.get("skills", [])
        j_skill_set = set(j_skills)
        matched = sorted(list(cand_skill_set & j_skill_set))
        missing = [s for s in j_skills if s not in cand_skill_set]

        sem_score = float(np.clip(cos_sims[idx] * 2.2, 0.0, 1.0))
        denom = max(6, min(len(j_skills), 12))
        sk_overlap = min(1.0, len(matched) / float(denom))

        role_bonus = 1.0 if (predicted_role and predicted_role.lower() in job["job_title"].lower()) else 0.0
        cat_score = 1.0 if ((predicted_domain or "").upper() == job["category"].upper() or role_bonus == 1.0) else 0.0

        j_yrs = max(0.0, float(job.get("years_required", 2.0)))
        exp_score = 1.0 if (j_yrs == 0.0 or years_experience >= j_yrs) else max(0.25, years_experience / j_yrs)
        edu_score = 1.0

        hybrid_score = (
            0.45 * sk_overlap
            + 0.30 * sem_score
            + 0.15 * max(cat_score, role_bonus)
            + 0.10 * (0.7 * exp_score + 0.3 * edu_score)
        )
        match_pct = round(float(np.clip(hybrid_score * 100.0, 5.0, 99.0)), 1)

        scored_jobs.append({
            "job_id": job["job_id"],
            "job_title": job["job_title"],
            "category": job["category"],
            "years_required": job["years_required"],
            "education_requirement": job.get("education_requirement", "Bachelor's Degree"),
            "required_skills": j_skills[:16],
            "matched_skills": matched[:14],
            "missing_skills": missing[:10],
            "match_score_percentage": match_pct,
            "component_breakdown": {
                "skill_coverage_pct": round(sk_overlap * 100.0, 1),
                "semantic_similarity_pct": round(sem_score * 100.0, 1),
                "domain_alignment_pct": round(max(cat_score, role_bonus) * 100.0, 1),
                "experience_alignment_pct": round(exp_score * 100.0, 1),
            },
            "description_excerpt": job.get("job_description_clean", "")[:320],
        })

    scored_jobs.sort(key=lambda x: x["match_score_percentage"], reverse=True)
    top_recommendations = scored_jobs[: max(1, min(top_k, 50))]

    return {
        "candidate_skills_used": sorted(list(cand_skill_set)),
        "predicted_role": predicted_role,
        "predicted_domain": predicted_domain,
        "total_jobs_evaluated": len(scored_jobs),
        "recommended_jobs_count": len(top_recommendations),
        "recommendations": top_recommendations,
    }


def list_catalog_jobs(
    category: Optional[str] = None,
    search: Optional[str] = None,
    limit: int = 25,
) -> Dict[str, Any]:
    model_registry.load_all()
    jobs = model_registry.job_recommender_index.get("jobs", [])

    filtered = []
    q = (search or "").strip().lower()
    cat = (category or "").strip().upper()

    for j in jobs:
        if cat and cat != "ALL" and j["category"].upper() != cat:
            continue
        if q:
            haystack = f"{j['job_title']} {j['category']} {' '.join(j.get('skills', []))}".lower()
            if q not in haystack:
                continue
        filtered.append({
            "job_id": j["job_id"],
            "job_title": j["job_title"],
            "category": j["category"],
            "years_required": j["years_required"],
            "education_requirement": j.get("education_requirement", "Bachelor's Degree"),
            "required_skills": j.get("skills", [])[:15],
            "description_excerpt": j.get("job_description_clean", "")[:300],
        })
        if len(filtered) >= max(1, min(limit, 100)):
            break

    return {
        "total_indexed_jobs": len(jobs),
        "returned_count": len(filtered),
        "jobs": filtered,
    }

