"""
CareerMatch AI — Job Match Score Service (Feature 3)
Calculates transparent multi-factor match scores (0-100%), matched/missing skills,
and ML tier classifications without representing scores as hiring probabilities.
"""

from typing import List, Dict, Any, Optional
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity
from backend.app.ml.model_loader import model_registry
from ml_training.preprocessing.text_cleaner import normalize_for_ml


def calculate_job_match_score(
    resume_text: str = "",
    candidate_skills: Optional[List[str]] = None,
    years_experience: float = 2.0,
    candidate_domain: str = "INFORMATION-TECHNOLOGY",
    job_id: Optional[str] = None,
    job_title: Optional[str] = None,
    job_description: Optional[str] = None,
    job_required_skills: Optional[List[str]] = None,
) -> Dict[str, Any]:
    model_registry.load_all()

    cand_skills_list = list(candidate_skills or [])
    if not cand_skills_list and resume_text:
        cand_skills_list = model_registry.extract_skills(resume_text)["all_skills"]

    synonyms = model_registry.synonyms_map
    cand_skill_set = {synonyms.get(s.lower().strip(), s.lower().strip()) for s in cand_skills_list if s.strip()}

    # Locate target job from index if job_id is given
    jobs_index = model_registry.job_recommender_index.get("jobs", [])
    vectorizer = model_registry.job_recommender_index.get("vectorizer")

    target_job = None
    if job_id:
        for j in jobs_index:
            if str(j["job_id"]) == str(job_id):
                target_job = j
                break

    if target_job is not None:
        j_title = target_job["job_title"]
        j_cat = target_job["category"]
        j_yrs = float(target_job.get("years_required", 2.0))
        j_skills = [synonyms.get(s.lower().strip(), s.lower().strip()) for s in target_job.get("skills", [])]
        j_desc = target_job.get("job_description_clean", "")
    else:
        j_title = job_title or "Target Position"
        j_cat = candidate_domain or "INFORMATION-TECHNOLOGY"
        j_yrs = 2.0
        j_desc = normalize_for_ml(job_description or j_title)
        if job_required_skills:
            j_skills = [synonyms.get(s.lower().strip(), s.lower().strip()) for s in job_required_skills if s.strip()]
        else:
            j_skills = model_registry.extract_skills(j_desc)["all_skills"]

    j_skill_set = set(j_skills)
    matched_skills = sorted(list(cand_skill_set & j_skill_set))
    missing_skills = [s for s in j_skills if s not in cand_skill_set]

    # 1. Smoothed Skill Coverage Score
    denom = max(6, min(len(j_skills), 12)) if j_skills else 1
    sk_overlap = min(1.0, len(matched_skills) / float(denom)) if j_skills else 0.5

    # 2. Semantic TF-IDF Cosine Similarity
    cand_query = f"{' '.join(cand_skill_set)} {normalize_for_ml(resume_text)}"
    job_query = f"{j_title} {' '.join(j_skills)} {j_desc}"
    if vectorizer is not None and cand_query.strip() and job_query.strip():
        vecs = vectorizer.transform([cand_query, job_query])
        cos_val = float(cosine_similarity(vecs[0:1], vecs[1:2])[0, 0])
        sem_score = float(np.clip(cos_val * 2.2, 0.0, 1.0))
    else:
        sem_score = sk_overlap

    # 3. Domain / Category Alignment
    cat_score = 1.0 if (candidate_domain or "").upper() == (j_cat or "").upper() else 0.0

    # 4. Experience & Education Alignment
    if j_yrs <= 0.0 or years_experience >= j_yrs:
        exp_score = 1.0
    else:
        exp_score = max(0.25, round(years_experience / j_yrs, 4))
    edu_score = 1.0

    # 5. Calibrated Multi-Factor Match Score (0-100%)
    hybrid_raw = (
        0.45 * sk_overlap
        + 0.30 * sem_score
        + 0.15 * cat_score
        + 0.10 * (0.7 * exp_score + 0.3 * edu_score)
    )
    match_pct = round(float(np.clip(hybrid_raw * 100.0, 5.0, 99.0)), 1)

    # 6. Also query the trained Match Score Regressor & Tier Classifier (6 live features)
    X_live = np.array([[sem_score, sk_overlap, sk_overlap, cat_score, exp_score, edu_score]], dtype=np.float32)
    ml_reg_score = round(float(np.clip(model_registry.match_score_regressor.predict(X_live)[0] * 100.0, 5.0, 99.0)), 1)
    ml_tier = str(model_registry.match_tier_classifier.predict(X_live)[0])

    match_level = (
        "Strong Alignment" if match_pct >= 75.0
        else "Moderate Alignment" if match_pct >= 50.0
        else "Developing Alignment"
    )

    explanation = (
        f"Your profile achieves a {match_pct}% requirement alignment score with '{j_title}'. "
        f"You matched {len(matched_skills)} of {len(j_skills)} core job skills ({round(sk_overlap*100, 1)}% skill coverage), "
        f"with {round(sem_score*100, 1)}% semantic content similarity and {round(exp_score*100, 1)}% experience alignment. "
        "Note: This score measures technical and profile requirement alignment only, and is NOT a probability of being hired."
    )

    return {
        "job_id": job_id or "custom_job",
        "job_title": j_title,
        "job_category": j_cat,
        "match_score_percentage": match_pct,
        "ml_regressor_benchmark_score_pct": ml_reg_score,
        "ml_match_tier": ml_tier,
        "alignment_level": match_level,
        "component_scores": {
            "skill_coverage_percentage": round(sk_overlap * 100.0, 1),
            "semantic_similarity_percentage": round(sem_score * 100.0, 1),
            "domain_alignment_percentage": round(cat_score * 100.0, 1),
            "experience_alignment_percentage": round(exp_score * 100.0, 1),
        },
        "matched_skills": matched_skills,
        "missing_skills": missing_skills,
        "score_explanation": explanation,
        "disclaimer": model_registry.hybrid_scoring_config.get(
            "disclaimer",
            "This score represents Resume-to-Job Requirement Alignment (0-100%) and is NOT the probability of being hired.",
        ),
    }

