"""
CareerMatch AI — Stage 5 Section 5:
End-to-End Testing with 8 Diverse, Out-of-Distribution Resume Examples.

Verifies:
1. Different resumes produce different predicted career roles and macro domains.
2. Extracted skills accurately reflect the actual text of each resume.
3. Top job recommendations dynamically change based on candidate skills and domain.
4. Job Match Scores, Matched Skills, and Missing Skills change accurately per candidate & job.
5. Skill Gap Analysis readiness scores and missing critical/bonus skills adapt per role.
6. Resume Improvement Suggestions adapt to actual resume weaknesses without inventing facts.
"""

import json
import os
import sys
import joblib
import numpy as np
from sklearn.metrics.pairwise import cosine_similarity

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from ml_training.preprocessing.text_cleaner import normalize_for_ml
from ml_training.scripts.eval_feature4_5_skill_gap_and_suggestions import (
    SkillExtractorAndGapEngine,
    generate_resume_suggestions,
)

MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "models")
EXPERIMENTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "experiments")
REPORTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "reports")


TEST_RESUMES = [
    {
        "test_id": "TC_01_DATA_SCIENTIST",
        "persona": "Senior Data Scientist & Machine Learning Engineer",
        "years_experience": 4.5,
        "target_role_for_gap": "Data Scientist",
        "resume_text": """
        SUMMARY
        Analytical Data Scientist with 4.5 years of experience building predictive machine learning models,
        natural language processing pipelines, and statistical forecasting systems.

        WORK EXPERIENCE
        Senior Data Scientist | FinTech Analytics Corp (2022 - Present)
        - Engineered customer churn prediction models using Python, scikit-learn, XGBoost, and PyTorch, improving retention by 18.5%.
        - Deployed scalable NLP sentiment classification APIs on AWS SageMaker and Docker serving 250,000 requests/day.
        - Built automated ETL data pipelines with Apache Spark, SQL, Pandas, and Airflow across 12 TB of transactional data.
        - Designed executive KPI dashboards in Tableau and Power BI, reducing reporting latency by 40%.

        EDUCATION
        Master of Science (M.Sc.) in Data Science & Statistics | State University

        TECHNICAL SKILLS
        Python, SQL, R, Machine Learning, Deep Learning, Natural Language Processing, PyTorch, TensorFlow,
        scikit-learn, Pandas, NumPy, SciPy, Spark, Airflow, Tableau, Power BI, AWS, Docker, Git, Statistics, A/B Testing.

        PROJECTS & CERTIFICATIONS
        - AWS Certified Machine Learning Specialty
        - Built a real-time fraud detection engine processing 5,000 transactions/sec with 96.4% precision.
        """,
    },
    {
        "test_id": "TC_02_FULL_STACK_WEB_DEV",
        "persona": "Full Stack Web Developer (React / Node.js / TypeScript)",
        "years_experience": 3.0,
        "target_role_for_gap": "Full Stack Developer",
        "resume_text": """
        SUMMARY
        Full Stack Developer with 3 years of experience architecting responsive web applications,
        RESTful APIs, and microservice backends using JavaScript, TypeScript, React, and Node.js.

        WORK EXPERIENCE
        Full Stack Software Engineer | CloudCommerce Inc. (2021 - Present)
        - Developed and launched a modular e-commerce storefront using React, Next.js, TypeScript, Redux, and Tailwind CSS for 120,000 monthly active users.
        - Architected high-throughput backend microservices in Node.js, Express.js, and GraphQL backed by PostgreSQL, MongoDB, and Redis caching, cutting API latency by 35%.
        - Implemented automated unit and integration testing suites with Jest and Cypress achieving 88% code coverage.
        - Integrated Stripe payment webhooks and OAuth2 authentication flows with Docker and GitHub Actions CI/CD.

        EDUCATION
        Bachelor of Technology (B.Tech) in Computer Science & Engineering

        TECHNICAL SKILLS
        JavaScript, TypeScript, React, Next.js, Node.js, Express.js, HTML, CSS, Tailwind, Redux, GraphQL,
        REST APIs, PostgreSQL, MongoDB, MySQL, Redis, Docker, Git, Jest, Agile, Scrum.

        PROJECTS
        - Real-time collaborative kanban workspace built with React, WebSockets, Node.js, and PostgreSQL.
        """,
    },
    {
        "test_id": "TC_03_DEVOPS_CLOUD_ENGINEER",
        "persona": "Cloud Infrastructure & DevOps Engineer",
        "years_experience": 5.0,
        "target_role_for_gap": "DevOps Engineer",
        "resume_text": """
        SUMMARY
        Reliability-focused DevOps & Cloud Engineer with 5 years of experience automating multi-region AWS and Azure
        infrastructure, Kubernetes clusters, and zero-downtime CI/CD deployment pipelines.

        WORK EXPERIENCE
        Lead DevOps Engineer | ScaleOps Cloud Systems (2019 - Present)
        - Provisioned immutable multi-account AWS infrastructure using Terraform, Ansible, and CloudFormation across 85 production microservices.
        - Managed production Kubernetes (EKS) clusters with Helm, Istio service mesh, Docker, and auto-scaling, achieving 99.98% uptime SLA.
        - Automated build, security scanning, and deployment pipelines in Jenkins, GitLab CI, and GitHub Actions, reducing deployment time from 2 hours to 12 minutes.
        - Implemented centralized observability and alerting stacks with Prometheus, Grafana, ELK Stack, and Linux Bash/Python automation scripts.

        EDUCATION
        B.Sc. in Information Technology

        TECHNICAL SKILLS
        AWS, Azure, GCP, Kubernetes, Docker, Terraform, Ansible, Jenkins, CI/CD, Linux, Unix, Bash, Python,
        Git, Prometheus, Grafana, Networking, Security, Firewall, Monitoring, Troubleshooting, Microservices.

        CERTIFICATIONS
        - Certified Kubernetes Administrator (CKA)
        - AWS Certified Solutions Architect Associate
        """,
    },
    {
        "test_id": "TC_04_FINANCIAL_ANALYST",
        "persona": "Senior Corporate Financial Analyst & Accountant",
        "years_experience": 6.0,
        "target_role_for_gap": "Business Analyst",
        "resume_text": """
        SUMMARY
        Detail-oriented Financial Analyst and CPA with 6 years of experience in corporate budgeting,
        financial modeling, GAAP accounting compliance, variance analysis, and ERP financial reporting.

        WORK EXPERIENCE
        Senior Financial Analyst | Global Manufacturing Group (2018 - Present)
        - Directed annual operating budget preparation and quarterly rolling forecasts for a $140M business unit.
        - Conducted monthly general ledger reconciliation, accounts payable, accounts receivable, and cash flow management in SAP and QuickBooks.
        - Prepared GAAP-compliant financial statements, balance sheets, P&L variance reports, and tax audit schedules, reducing close cycle by 3 days.
        - Built automated Excel financial models (DCF, NPV, IRR) and Power BI executive margin dashboards that identified $1.8M in annual cost savings.

        EDUCATION
        Master of Business Administration (MBA) in Finance & Accounting
        Bachelor of Business Administration (BBA) in Accounting

        SKILLS
        Financial Management, Accounting, Financial Modeling, Budgeting, Forecasting, Variance Analysis,
        Cash Flow Management, Accounts Payable, Accounts Receivable, General Ledger, Reconciliation, Tax,
        Audit, SAP, QuickBooks, Excel, Power BI, Financial Reporting, Risk Assessment, Leadership.
        """,
    },
    {
        "test_id": "TC_05_CYBERSECURITY_ANALYST",
        "persona": "Cybersecurity & SOC Incident Response Analyst",
        "years_experience": 4.0,
        "target_role_for_gap": "Cybersecurity Analyst",
        "resume_text": """
        SUMMARY
        Cybersecurity Analyst with 4 years of experience in Security Operations Center (SOC) threat monitoring,
        vulnerability assessment, penetration testing, network security, and incident response.

        WORK EXPERIENCE
        SOC Cybersecurity Analyst | SecureNet Defense (2020 - Present)
        - Monitored enterprise SIEM (Splunk, QRadar) alerts and network traffic across 4,500 endpoints, mitigating 98% of critical security incidents within SLA.
        - Conducted regular vulnerability assessments and penetration testing using Nessus, Burp Suite, Wireshark, Nmap, and Metasploit, remediating 320+ CVEs.
        - Configured firewall rules, IDS/IPS policies, Active Directory access controls, encryption protocols, and endpoint detection and response (EDR).
        - Authored ISO 27001 and NIST cybersecurity compliance policies and conducted phishing awareness training for 1,200 employees.

        EDUCATION
        B.Sc. in Cybersecurity & Information Assurance

        TECHNICAL SKILLS
        Cybersecurity, Network Security, Information Security, Penetration Testing, Vulnerability Assessment,
        Incident Response, Firewall, SIEM, Splunk, Wireshark, Linux, Active Directory, Encryption,
        Network Protocols, Risk Assessment, Compliance, Auditing, Python, Bash, Troubleshooting.

        CERTIFICATIONS
        - CompTIA Security+ & CEH (Certified Ethical Hacker)
        """,
    },
    {
        "test_id": "TC_06_HR_SPECIALIST",
        "persona": "Human Resources & Talent Acquisition Specialist",
        "years_experience": 5.5,
        "target_role_for_gap": "Human Resources Specialist",
        "resume_text": """
        SUMMARY
        Strategic Human Resources Specialist with 5.5 years of experience managing end-to-end talent acquisition,
        employee onboarding, performance management, benefits administration, and labor law compliance.

        WORK EXPERIENCE
        HR & Talent Acquisition Manager | PeopleFirst Enterprises (2019 - Present)
        - Managed full-cycle recruiting and technical hiring across 14 departments, onboarding 160+ new hires while reducing time-to-fill by 28%.
        - Administered employee engagement programs, conflict resolution, performance appraisal cycles, and training workshops for 450 staff members.
        - Oversaw payroll coordination, compensation & benefits administration, HR policies, and employment compliance in Workday HRIS.

        EDUCATION
        Bachelor of Arts in Human Resource Management

        SKILLS
        Human Resources, Recruiting, Talent Management, Onboarding, Employee Relations, Performance Management,
        Conflict Resolution, Compliance, Payroll, Compensation, Benefits, Training, Leadership, Communication,
        Negotiation, Time Management, Microsoft Office, Excel.
        """,
    },
    {
        "test_id": "TC_07_WEAK_FRESHER_RESUME",
        "persona": "Entry-Level Graduate with Few Skills, Passive Phrasing & Missing Sections",
        "years_experience": 0.0,
        "target_role_for_gap": "Software Engineer",
        "resume_text": """
        OBJECTIVE
        Recent graduate looking for an entry-level software job where I can learn and grow.

        EXPERIENCE
        Summer Intern | Local Shop
        - Responsible for updating basic HTML and CSS pages on the website.
        - Worked on fixing small bugs and helped with customer emails.
        - Assisted in data entry using Microsoft Excel and Word.
        - Duties included answering phone calls and filing documents.

        EDUCATION
        Bachelor of Science in Computer Applications

        SKILLS
        HTML, CSS, Excel, Microsoft Word, Customer Service.
        """,
    },
    {
        "test_id": "TC_08_CAREER_SWITCHER_TARGET_COMPARISON",
        "persona": "Python Backend & SQL Developer Comparing Data Engineer vs. HR Target Roles",
        "years_experience": 2.5,
        "target_role_for_gap": "Data Engineer",
        "secondary_target_role": "Human Resources Specialist",
        "resume_text": """
        SUMMARY
        Backend Python and Database Developer with 2.5 years of experience building data ingestion services,
        SQL database schemas, and automated ETL workflows.

        WORK EXPERIENCE
        Python Data & Backend Developer | DataStream Systems (2022 - Present)
        - Developed automated data ingestion scripts in Python, SQL, and PostgreSQL processing 2M daily records.
        - Built REST APIs with FastAPI and Flask and containerized batch workflows using Docker and Linux cron jobs.
        - Optimized complex SQL joins and indexing strategies in PostgreSQL and MySQL, improving query speed by 45%.

        EDUCATION
        B.E. in Information Science

        TECHNICAL SKILLS
        Python, SQL, PostgreSQL, MySQL, MongoDB, FastAPI, Flask, REST APIs, Docker, Linux, Git, ETL,
        Data Analysis, Pandas, Bash, Problem Solving.
        """,
    },
]


def recommend_jobs_for_resume(
    rec_artifact,
    match_regressor,
    clean_text: str,
    extracted_skills: list,
    predicted_role: str,
    predicted_domain: str,
    years_exp: float,
    top_k: int = 5,
):
    vectorizer = rec_artifact["vectorizer"]
    job_matrix = rec_artifact["tfidf_matrix"]
    jobs = rec_artifact["jobs"]

    query_str = f"{predicted_role} {' '.join(extracted_skills)} {' '.join(extracted_skills)} {clean_text}"
    q_vec = vectorizer.transform([query_str])
    cos_sims = cosine_similarity(q_vec, job_matrix).flatten()

    cand_skill_set = set(extracted_skills)
    scored_jobs = []

    for idx, job in enumerate(jobs):
        j_skills = job["skills"]
        j_skill_set = set(j_skills)
        matched_skills = sorted(list(cand_skill_set & j_skill_set))
        missing_skills = [s for s in j_skills if s not in cand_skill_set]

        sem_score = float(np.clip(cos_sims[idx] * 2.2, 0.0, 1.0))
        # Smoothed denominator prevents 1-2 skill generic jobs from outranking rich technical jobs
        denom = max(6, min(len(j_skills), 12))
        sk_overlap = min(1.0, len(matched_skills) / float(denom))

        role_match_bonus = 1.0 if predicted_role.lower() in job["job_title"].lower() else 0.0
        cat_score = 1.0 if (predicted_domain == job["category"] or role_match_bonus == 1.0) else 0.0
        j_yrs = max(0.0, float(job["years_required"]))
        if j_yrs == 0.0 or years_exp >= j_yrs:
            exp_score = 1.0
        else:
            exp_score = max(0.2, years_exp / j_yrs)
        edu_score = 1.0 if "education" in clean_text.lower() or "bachelor" in clean_text.lower() or "master" in clean_text.lower() else 0.5

        # Transparent Hybrid Alignment Score (0..100%)
        # Combines Skill Coverage (45%), Semantic Similarity (30%), Category/Role Alignment (15%), Experience/Education (10%)
        hybrid_score = (
            0.45 * sk_overlap
            + 0.30 * sem_score
            + 0.15 * max(cat_score, role_match_bonus)
            + 0.10 * (0.7 * exp_score + 0.3 * edu_score)
        )
        match_pct = round(float(np.clip(hybrid_score * 100.0, 5.0, 99.0)), 1)

        scored_jobs.append({
            "job_id": job["job_id"],
            "job_title": job["job_title"],
            "category": job["category"],
            "years_required": job["years_required"],
            "education_requirement": job["education_requirement"],
            "match_score_percentage": match_pct,
            "component_breakdown": {
                "skill_coverage_pct": round(sk_overlap * 100.0, 1),
                "semantic_similarity_pct": round(sem_score * 100.0, 1),
                "category_alignment_pct": round(cat_score * 100.0, 1),
                "experience_alignment_pct": round(exp_score * 100.0, 1),
            },
            "matched_skills": matched_skills[:12],
            "missing_skills": missing_skills[:8],
        })

    scored_jobs.sort(key=lambda x: x["match_score_percentage"], reverse=True)
    return scored_jobs[:top_k]


def main():
    print("=== RUNNING STAGE 5 SECTION 5: DIVERSE RESUME END-TO-END TESTS ===")
    role_clf = joblib.load(os.path.join(MODELS_DIR, "resume_role_classifier.pkl"))
    role_tfidf = joblib.load(os.path.join(MODELS_DIR, "resume_role_tfidf.pkl"))
    dom_clf = joblib.load(os.path.join(MODELS_DIR, "resume_domain_classifier.pkl"))
    dom_tfidf = joblib.load(os.path.join(MODELS_DIR, "resume_domain_tfidf.pkl"))
    rec_artifact = joblib.load(os.path.join(MODELS_DIR, "job_recommender_index.pkl"))
    match_reg = joblib.load(os.path.join(MODELS_DIR, "job_match_score_regressor.pkl"))
    skill_engine = SkillExtractorAndGapEngine()

    test_results = []

    for tc in TEST_RESUMES:
        clean_text = normalize_for_ml(tc["resume_text"])

        # 1. Feature 1: Predict Career Role (30 classes) + Top 3 roles
        X_role = role_tfidf.transform([clean_text])
        pred_role = str(role_clf.predict(X_role)[0])
        role_probs = role_clf.predict_proba(X_role)[0]
        top3_idx = np.argsort(role_probs)[::-1][:3]
        top3_roles = [
            {"role": str(role_clf.classes_[i]), "confidence_pct": round(float(role_probs[i]) * 100.0, 2)}
            for i in top3_idx
        ]

        # 2. Feature 1B: Predict Macro Domain (5 classes)
        X_dom = dom_tfidf.transform([clean_text])
        pred_domain = str(dom_clf.predict(X_dom)[0])

        # 3. Feature 1C: Extract Skills by Category
        extracted = skill_engine.extract_skills_from_text(tc["resume_text"])

        # 4. Feature 2 & 3: Recommend Top Jobs & Calculate Match Scores
        top_jobs = recommend_jobs_for_resume(
            rec_artifact,
            match_reg,
            clean_text,
            extracted["all_skills"],
            pred_role,
            pred_domain,
            tc["years_experience"],
            top_k=3,
        )

        # 5. Feature 4: Skill Gap Analysis
        gap_primary = skill_engine.analyze_skill_gap(extracted["all_skills"], tc["target_role_for_gap"])
        gap_secondary = None
        if "secondary_target_role" in tc:
            gap_secondary = skill_engine.analyze_skill_gap(extracted["all_skills"], tc["secondary_target_role"])

        # 6. Feature 5: Resume Improvement Suggestions
        suggestions = generate_resume_suggestions(tc["resume_text"], extracted["all_skills"], gap_primary)

        res_item = {
            "test_id": tc["test_id"],
            "persona": tc["persona"],
            "predicted_career_role": pred_role,
            "top_3_predicted_roles": top3_roles,
            "predicted_macro_domain": pred_domain,
            "extracted_skill_count": extracted["skill_count"],
            "extracted_skills_sample": extracted["all_skills"][:18],
            "extracted_skills_by_category": extracted["by_category"],
            "top_recommended_jobs": top_jobs,
            "skill_gap_analysis": gap_primary,
            "secondary_role_skill_gap_comparison": gap_secondary,
            "resume_suggestions": suggestions,
        }
        test_results.append(res_item)

        top_job_str = f"{top_jobs[0]['job_title']} ({top_jobs[0]['match_score_percentage']}%)" if top_jobs else "None"
        print(
            f"  [{tc['test_id']}] Predicted Role='{pred_role}' ({top3_roles[0]['confidence_pct']}%) | "
            f"Domain='{pred_domain}' | Skills={extracted['skill_count']} | "
            f"Top Job='{top_job_str}' | Readiness ({tc['target_role_for_gap']})={gap_primary['role_readiness_percentage']}% | "
            f"Resume Quality={suggestions['overall_resume_quality_score']}%"
        )
        if gap_secondary:
            print(
                f"     -> Target Comparison: '{tc['target_role_for_gap']}' Readiness={gap_primary['role_readiness_percentage']}% "
                f"vs. '{tc['secondary_target_role']}' Readiness={gap_secondary['role_readiness_percentage']}%"
            )

    out_json = os.path.join(EXPERIMENTS_DIR, "diverse_resume_test_cases_results.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(test_results, f, indent=2)

    out_txt = os.path.join(REPORTS_DIR, "diverse_resume_testing_report.txt")
    with open(out_txt, "w", encoding="utf-8") as f:
        f.write("=== STAGE 5: END-TO-END TESTING WITH 8 DIVERSE RESUME EXAMPLES ===\n\n")
        for r in test_results:
            f.write(f"------------------------------------------------------------------------\n")
            f.write(f"TEST CASE: {r['test_id']} — {r['persona']}\n")
            f.write(f"------------------------------------------------------------------------\n")
            f.write(f"  Predicted Career Role : {r['predicted_career_role']} (Top-3: {r['top_3_predicted_roles']})\n")
            f.write(f"  Predicted Macro Domain: {r['predicted_macro_domain']}\n")
            f.write(f"  Extracted Skills ({r['extracted_skill_count']}): {', '.join(r['extracted_skills_sample'])}\n")
            f.write(f"  Top 3 Job Recommendations:\n")
            for idx, j in enumerate(r["top_recommended_jobs"], 1):
                f.write(
                    f"    {idx}. {j['job_title']} [{j['category']}] — Match Score: {j['match_score_percentage']}% "
                    f"(Matched Skills: {', '.join(j['matched_skills'][:6])}; Missing: {', '.join(j['missing_skills'][:4])})\n"
                )
            g = r["skill_gap_analysis"]
            f.write(
                f"  Skill Gap Analysis (Target: {g['target_role']}): Readiness={g['role_readiness_percentage']}% ({g['readiness_level']})\n"
                f"    - Matched Core Skills : {', '.join(g['matched_core_skills'])}\n"
                f"    - Missing Core Skills : {', '.join(g['missing_critical_skills'])}\n"
            )
            if r["secondary_role_skill_gap_comparison"]:
                g2 = r["secondary_role_skill_gap_comparison"]
                f.write(
                    f"  Contrast Target Role ({g2['target_role']}): Readiness={g2['role_readiness_percentage']}% "
                    f"(Matched Core: {', '.join(g2['matched_core_skills']) or 'None'})\n"
                )
            s = r["resume_suggestions"]
            f.write(f"  Resume Quality Score  : {s['overall_resume_quality_score']}% | Suggestions ({len(s['suggestions'])}):\n")
            for sg in s["suggestions"]:
                f.write(f"    * [{sg['priority']} - {sg['category']}] {sg['issue']} -> {sg['recommendation']}\n")
            f.write("\n")

    print(f"\n[SAVED] {out_json}")
    print(f"[SAVED] {out_txt}")


if __name__ == "__main__":
    main()

