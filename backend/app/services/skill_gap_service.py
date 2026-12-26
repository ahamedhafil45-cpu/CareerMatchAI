"""
CareerMatch AI — Skill Gap Analysis Service (Feature 4)
"""

from typing import List, Dict, Any
from backend.app.ml.model_loader import model_registry

LEARNING_STEPS_TEMPLATES = {
    "python": "Complete hands-on data processing and automation projects using Python 3, standard libraries, and pytest.",
    "sql": "Practice complex joins, window functions, CTEs, and query indexing on PostgreSQL or MySQL.",
    "machine learning": "Build end-to-end supervised and unsupervised ML pipelines using scikit-learn with cross-validation.",
    "deep learning": "Implement neural network architectures in PyTorch or TensorFlow and deploy inference endpoints.",
    "docker": "Containerize multi-service applications using multi-stage Dockerfiles and Docker Compose.",
    "kubernetes": "Deploy scalable microservices on Kubernetes (EKS/GKE) with Helm charts, readiness probes, and HPA.",
    "aws": "Gain hands-on experience with core AWS services (EC2, S3, IAM, Lambda, RDS) and infrastructure automation.",
    "react": "Build responsive component-driven SPAs using React hooks, state management, and TypeScript.",
    "node.js": "Develop RESTful and GraphQL backend APIs with Node.js, Express.js, JWT auth, and database ORM integration.",
    "tableau": "Create interactive business intelligence dashboards and KPI scorecards in Tableau.",
    "power bi": "Build DAX-powered financial and operational analytics reports in Microsoft Power BI.",
}


def analyze_candidate_skill_gap(
    candidate_skills: List[str],
    target_role: str = "Data Scientist",
    resume_text: str = "",
) -> Dict[str, Any]:
    model_registry.load_all()

    skills_list = list(candidate_skills or [])
    if resume_text and not skills_list:
        extracted = model_registry.extract_skills(resume_text)
        skills_list = extracted["all_skills"]

    synonyms = model_registry.synonyms_map
    cand_set = {synonyms.get(s.lower().strip(), s.lower().strip()) for s in skills_list if s.strip()}

    benchmarks = model_registry.role_skill_benchmarks
    matched_role = target_role
    if target_role not in benchmarks:
        for r in benchmarks:
            if r.lower() == (target_role or "").strip().lower():
                matched_role = r
                break
        else:
            matched_role = "Data Scientist" if "Data Scientist" in benchmarks else list(benchmarks.keys())[0]

    role_data = benchmarks[matched_role]
    core_req = role_data.get("core_skills", [])
    sec_req = role_data.get("secondary_skills", [])

    matched_core = [s for s in core_req if s in cand_set]
    missing_core = [s for s in core_req if s not in cand_set]
    matched_sec = [s for s in sec_req if s in cand_set]
    missing_sec = [s for s in sec_req if s not in cand_set]

    req_union = set(core_req) | set(sec_req)
    additional_skills = sorted([s for s in cand_set if s not in req_union])[:18]

    denom = 2.0 * len(core_req) + 1.0 * len(sec_req)
    numer = 2.0 * len(matched_core) + 1.0 * len(matched_sec)
    readiness_pct = round(100.0 * numer / max(1.0, denom), 1)

    learning_recommendations = []
    for priority_idx, sk in enumerate(missing_core[:6], start=1):
        guide = LEARNING_STEPS_TEMPLATES.get(
            sk,
            f"Build a verifiable portfolio module demonstrating practical proficiency in {sk} for {matched_role} workflows.",
        )
        learning_recommendations.append({
            "skill": sk,
            "priority": "High Priority (Core Role Skill)",
            "step_order": priority_idx,
            "actionable_plan": guide,
        })

    for b_idx, sk in enumerate(missing_sec[:4], start=len(learning_recommendations) + 1):
        learning_recommendations.append({
            "skill": sk,
            "priority": "Medium Priority (Secondary Role Skill)",
            "step_order": b_idx,
            "actionable_plan": f"Incorporate {sk} into an existing project or technical case study to strengthen role breadth.",
        })

    return {
        "target_role": matched_role,
        "available_target_roles": sorted(list(benchmarks.keys())),
        "role_readiness_percentage": readiness_pct,
        "readiness_level": (
            "Strong Readiness" if readiness_pct >= 70.0
            else "Moderate Readiness" if readiness_pct >= 40.0
            else "Developing / High Skill Gap"
        ),
        "matched_core_skills": matched_core,
        "matched_secondary_skills": matched_sec,
        "matched_skills": matched_core + matched_sec,
        "missing_critical_skills": missing_core,
        "missing_bonus_skills": missing_sec,
        "missing_skills": missing_core + missing_sec,
        "additional_skills": additional_skills,
        "learning_recommendations": learning_recommendations,
    }

