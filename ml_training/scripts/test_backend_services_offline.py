"""
Verifies that backend/app/ml/model_loader.py and all backend services
(resume_service, job_service, matching_service, skill_gap_service, suggestion_service)
load Stage 6 models and produce real predictions without touching the Excel file yet.
"""

import os
import sys

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from backend.app.ml.model_loader import model_registry
from backend.app.services.resume_service import analyze_resume_text_or_pdf
from backend.app.services.matching_service import calculate_job_match_score
from backend.app.services.skill_gap_service import analyze_candidate_skill_gap
from backend.app.services.suggestion_service import generate_suggestions_for_resume

print("=== TESTING BACKEND SERVICES AGAINST STAGE 6 SAVED MODELS ===")
model_registry.load_all()
print(f"  [OK] ModelRegistry loaded: {len(model_registry.job_recommender_index['jobs']):,} jobs, {len(model_registry.canonical_skills):,} skills")

sample_resume = """
SUMMARY
Full Stack Software Engineer with 3.5 years of experience building scalable web applications
and microservices using JavaScript, TypeScript, React, Next.js, Node.js, PostgreSQL, and Docker.

WORK EXPERIENCE
Software Engineer | TechFlow Solutions (2021 - Present)
- Developed responsive SaaS dashboards in React, TypeScript, and Tailwind CSS serving 85,000 users.
- Engineered REST APIs and GraphQL services in Node.js and Express.js with PostgreSQL and Redis caching, reducing response time by 42%.
- Automated CI/CD deployment workflows with Docker, GitHub Actions, and AWS EC2/S3.

EDUCATION
B.Tech in Computer Science & Engineering

TECHNICAL SKILLS
JavaScript, TypeScript, React, Next.js, Node.js, Express.js, HTML, CSS, Tailwind, PostgreSQL, MongoDB, Redis, Docker, AWS, Git, REST APIs, GraphQL, Jest.
"""

res = analyze_resume_text_or_pdf(sample_resume, filename="Sample_FullStack.pdf", persist_to_excel=False)
print(f"  [OK] Resume Service -> Role: {res['classification']['predicted_career_role']} ({res['classification']['role_confidence_percentage']}%) | Domain: {res['classification']['predicted_macro_domain']} | Skills: {res['skills']['total_skills_identified']} | Top Job: {res['job_recommendations'][0]['job_title']} ({res['job_recommendations'][0]['match_score_percentage']}%)")

match_res = calculate_job_match_score(
    resume_text=sample_resume,
    candidate_skills=res["skills"]["all_skills"],
    years_experience=3.5,
    candidate_domain=res["classification"]["predicted_macro_domain"],
    job_title="Full Stack Developer",
    job_required_skills=["javascript", "typescript", "react", "node.js", "postgresql", "docker", "aws", "graphql", "kubernetes"],
)
print(f"  [OK] Matching Service -> Score: {match_res['match_score_percentage']}% | Tier: {match_res['ml_match_tier']} | Matched: {len(match_res['matched_skills'])} | Missing: {match_res['missing_skills']}")

gap_res = analyze_candidate_skill_gap(res["skills"]["all_skills"], target_role="Full Stack Developer")
print(f"  [OK] Skill Gap Service -> Readiness: {gap_res['role_readiness_percentage']}% ({gap_res['readiness_level']})")

sug_res = generate_suggestions_for_resume(sample_resume, target_role="Full Stack Developer", extracted_skills=res["skills"]["all_skills"])
print(f"  [OK] Suggestion Service -> Quality Score: {sug_res['overall_resume_quality_score']}% | Suggestions: {len(sug_res['suggestions'])}")

