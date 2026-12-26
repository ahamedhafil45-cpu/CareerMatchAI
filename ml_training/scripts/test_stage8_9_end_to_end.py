"""
CareerMatch AI — Stage 8 & Stage 9 Complete End-to-End Integration & Website Verification Suite
===============================================================================================
Executes all 10 required test suites from Stage 9:
  Test 1: Login, Registration, Invalid Credentials & User-Specific Access Isolation
  Test 2: Resume Upload Validation (Valid PDF, Invalid .txt, Empty/Scanned PDF)
  Test 3: Multi-Resume ML Analysis (4 distinct PDF resumes across different domains:
          Data Scientist, Full Stack Engineer, HR Manager, Financial Analyst)
  Test 4: Dynamic Job Recommendations (Verifies recommendations change per resume profile)
  Test 5: Job Match Score (Calibrated Ridge Regression across multiple resume + job pairs)
  Test 6: Skill Gap Analysis (30-role taxonomy comparison across multiple target roles)
  Test 7: Resume Suggestions (6-dimension NLP audit, ATS checks, faithful rewrites without invented facts)
  Test 8: Analysis History (Persistence, Detailed View, Record Deletion, Cross-User Protection)
  Test 9: Dashboard Summary (Live KPIs, Skills Distribution, Top Jobs, Recent Activity, Empty State)
  Test 10: Excel Workbook Persistence & Frontend Production Bundle Verification
"""

import io
import json
import os
import sys
import time
from pathlib import Path

import pymupdf as fitz  # PyMuPDF
from fastapi import HTTPException, UploadFile
from fastapi.openapi.docs import get_swagger_ui_html

PROJECT_ROOT = Path(__file__).resolve().parents[2]
if str(PROJECT_ROOT) not in sys.path:
    sys.path.insert(0, str(PROJECT_ROOT))

from backend.app.main import app, health_check as api_health_check
from backend.app.database.excel_manager import SHEET_SCHEMAS, excel_manager
from backend.app.schemas.api_schemas import (
    JobMatchScoreRequest,
    JobRecommendationRequest,
    ResumeSuggestionsRequest,
    SkillGapRequest,
    UserLoginRequest,
    UserRegisterRequest,
)
from backend.app.api.routes.auth import (
    get_current_user_profile,
    login_user,
    register_user,
)
from backend.app.api.routes.resume import analyze_resume_frontend_contract
from backend.app.api.routes.jobs import (
    compute_job_match_score as compute_job_match_score_endpoint,
    get_jobs_catalog as list_available_jobs,
    recommend_jobs_standard as recommend_jobs_endpoint,
)
from backend.app.api.routes.skill_gap import (
    get_available_benchmark_roles as get_supported_roles_endpoint,
    run_skill_gap_analysis as analyze_skill_gap_endpoint,
)
from backend.app.api.routes.suggestions import (
    generate_resume_improvement_suggestions as generate_suggestions_endpoint,
)
from backend.app.api.routes.history import (
    delete_analysis_record as delete_history_record,
    get_analysis_detail_frontend_contract as get_single_analysis_alias,
    list_history_frontend_contract as get_analysis_history_alias,
)
from backend.app.api.routes.dashboard import (
    get_user_dashboard_summary as get_dashboard_summary_endpoint,
)


def create_sample_pdf_bytes(resume_text: str) -> bytes:
    """Create a realistic selectable-text PDF in memory using PyMuPDF."""
    doc = fitz.open()
    page = doc.new_page()
    rect = fitz.Rect(45, 45, 550, 790)
    page.insert_textbox(rect, resume_text, fontsize=10.0, fontname="helv")
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def create_blank_scanned_pdf_bytes() -> bytes:
    """Create a blank/scanned PDF with 0 selectable text characters."""
    doc = fitz.open()
    doc.new_page()
    pdf_bytes = doc.tobytes()
    doc.close()
    return pdf_bytes


def run_stage8_9_verification():
    print("==========================================================================")
    print("CAREERMATCH AI - STAGE 8 & STAGE 9 COMPLETE E2E VERIFICATION SUITE")
    print("==========================================================================")

    init_res = excel_manager.ensure_workbook_initialized()
    # Seed default user account if not already registered
    default_user = excel_manager.register_or_get_user(
        full_name="Ahamed Hafil",
        email="ahamedhafil@email.com",
        password="CareerMatch@2026",
        target_role="Data Scientist",
    )

    results = {
        "stage": "Stage 8 & Stage 9 Complete Frontend-Backend Integration & Website Testing",
        "workbook_path": init_res["path"],
        "tests": {},
        "multi_resume_comparison": [],
        "job_match_matrix": [],
        "skill_gap_comparisons": [],
        "excel_sheet_counts": {},
        "passed_count": 0,
        "failed_count": 0,
    }

    def record_test(test_id: str, title: str, passed: bool, details: dict):
        results["tests"][test_id] = {
            "title": title,
            "status": "Passed" if passed else "Failed",
            "details": details,
        }
        if passed:
            results["passed_count"] += 1
        else:
            results["failed_count"] += 1
        status_label = "PASSED" if passed else "FAILED"
        print(f"  [{status_label}] {test_id}: {title}")

    unique_suffix = int(time.time()) % 100000

    # =========================================================================
    # TEST 1: Login, Registration, Invalid Credentials & User Isolation
    # =========================================================================
    try:
        # 1a. Login default portal user (Ahamed Hafil)
        login_default = login_user(
            UserLoginRequest(email="ahamedhafil@email.com", password="CareerMatch@2026")
        )
        user_default = login_default["user"]
        me_default = get_current_user_profile(current_user=user_default)

        # 1b. Register fresh Test User B and Test User C
        user_b_email = f"priya.fullstack.{unique_suffix}@careermatch.ai"
        reg_b = register_user(
            UserRegisterRequest(
                full_name="Priya Nair",
                email=user_b_email,
                password="Stage9Password!",
                target_role="Full Stack Developer",
            )
        )
        user_b = reg_b["user"]

        user_c_email = f"marcus.hr.{unique_suffix}@careermatch.ai"
        reg_c = register_user(
            UserRegisterRequest(
                full_name="Marcus Vance",
                email=user_c_email,
                password="Stage9Password!",
                target_role="HR Specialist",
            )
        )
        user_c = reg_c["user"]

        # 1c. Invalid password attempt must return HTTP 401
        invalid_status = 200
        invalid_detail = ""
        try:
            login_user(
                UserLoginRequest(email="ahamedhafil@email.com", password="WrongPassword999")
            )
        except HTTPException as exc:
            invalid_status = exc.status_code
            invalid_detail = exc.detail

        # 1d. Duplicate registration must return HTTP 409
        dup_status = 200
        try:
            register_user(
                UserRegisterRequest(
                    full_name="Duplicate Account",
                    email="ahamedhafil@email.com",
                    password="CareerMatch@2026",
                )
            )
        except HTTPException as exc:
            dup_status = exc.status_code

        # 1e. Empty dashboard state for newly registered user_b before any resume upload
        empty_dash = get_dashboard_summary_endpoint(current_user=user_b)

        test1_passed = (
            bool(login_default.get("access_token"))
            and me_default["user"]["email"] == "ahamedhafil@email.com"
            and invalid_status == 401
            and dup_status == 409
            and empty_dash["has_data"] is False
            and empty_dash["kpis"]["total_resume_analyses"] == 0
        )
        record_test(
            "Test_1_Login_And_User_Access",
            "Login, Registration, Invalid Credentials (HTTP 401), Duplicate Check (HTTP 409) & Empty State",
            test1_passed,
            {
                "primary_user": user_default["email"],
                "jwt_issued": True,
                "invalid_password_http_status": invalid_status,
                "invalid_password_message": invalid_detail,
                "duplicate_email_http_status": dup_status,
                "new_user_empty_dashboard_has_data": empty_dash["has_data"],
                "new_user_empty_dashboard_kpis": empty_dash["kpis"],
            },
        )
    except Exception as exc:
        record_test("Test_1_Login_And_User_Access", "Login & User Access", False, {"error": str(exc)})

    # =========================================================================
    # TEST 2: Resume Upload Validation (Valid PDF, Invalid .txt, Empty/Scanned PDF)
    # =========================================================================
    try:
        # 2a. Non-PDF file (.txt) upload must be rejected (HTTP 400 or 422)
        txt_status = 200
        txt_detail = ""
        try:
            bad_txt = UploadFile(
                filename="candidate_notes.txt",
                file=io.BytesIO(b"Plain text file instead of PDF"),
            )
            analyze_resume_frontend_contract(resume=bad_txt, target_role=None, current_user=user_b)
        except HTTPException as exc:
            txt_status = exc.status_code
            txt_detail = exc.detail

        # 2b. Scanned/Blank image-only PDF (0 selectable text) must be rejected with HTTP 422
        scanned_status = 200
        scanned_detail = ""
        try:
            blank_pdf = UploadFile(
                filename="scanned_image_only.pdf",
                file=io.BytesIO(create_blank_scanned_pdf_bytes()),
            )
            analyze_resume_frontend_contract(resume=blank_pdf, target_role=None, current_user=user_b)
        except HTTPException as exc:
            scanned_status = exc.status_code
            scanned_detail = exc.detail

        test2_passed = (txt_status in (400, 422)) and (scanned_status == 422)
        record_test(
            "Test_2_Resume_Upload_Validation",
            "Resume Upload Validation (.txt rejected & scanned/blank PDF rejected with clear user messages)",
            test2_passed,
            {
                "non_pdf_txt_status": txt_status,
                "non_pdf_txt_message": txt_detail,
                "scanned_blank_pdf_status": scanned_status,
                "scanned_blank_pdf_message": scanned_detail,
            },
        )
    except Exception as exc:
        record_test("Test_2_Resume_Upload_Validation", "Resume Upload Validation", False, {"error": str(exc)})

    # =========================================================================
    # TEST 3: Multi-Resume Analysis (4 Distinct PDF Resumes across Domains)
    # =========================================================================
    resumes_to_test = [
        {
            "label": "Data Scientist Resume",
            "filename": "Ahamed_Hafil_Senior_Data_Scientist.pdf",
            "user": user_default,
            "target_role": "Data Scientist",
            "text": """
            Ahamed Hafil
            Senior Data Scientist & Machine Learning Engineer
            Email: ahamedhafil@email.com | Location: Colombo | GitHub: github.com/ahamedhafil | LinkedIn: linkedin.com/in/ahamedhafil

            PROFESSIONAL SUMMARY
            Data Scientist with 4.5 years of experience developing predictive machine learning models,
            natural language processing pipelines, deep learning architectures, and interactive analytics dashboards.

            WORK EXPERIENCE
            Senior Data Scientist | AI Insights Lab (2022 - Present)
            - Engineered churn prediction and resume classification models in Python, scikit-learn, PyTorch, and TensorFlow, increasing retention by 24%.
            - Built automated ETL pipelines with SQL, Apache Spark, Pandas, and Airflow processing 10 TB of structured and unstructured data.
            - Designed executive KPI visualizations in Tableau and Power BI, reducing reporting cycle time by 35%.

            Machine Learning Engineer | DataPulse Systems (2020 - 2022)
            - Deployed FastAPI model inference microservices using Docker and AWS ECS, cutting p95 latency by 40%.

            EDUCATION
            Master of Science (M.Sc.) in Data Science & Artificial Intelligence - University of Moratuwa (2018 - 2020)

            TECHNICAL SKILLS
            Python, SQL, R, Machine Learning, Deep Learning, Natural Language Processing, PyTorch, TensorFlow,
            scikit-learn, Pandas, NumPy, Spark, Airflow, Tableau, Power BI, FastAPI, AWS, Docker, Git, Statistics.

            PROJECTS
            - CareerMatch AI Platform: Built an end-to-end resume intelligence and job recommendation engine using Python, FastAPI, Scikit-Learn, and React.
            - Real-Time Fraud Detection Pipeline: Designed anomaly detection models using Isolation Forests and PyTorch.

            CERTIFICATIONS
            - AWS Certified Machine Learning Specialty
            - TensorFlow Developer Certificate
            """,
        },
        {
            "label": "Full Stack Developer Resume",
            "filename": "Priya_Nair_FullStack_Engineer.pdf",
            "user": user_b,
            "target_role": "Full Stack Developer",
            "text": """
            Priya Nair
            Full Stack Software Engineer
            Email: priya.nair@cloudscale.dev | Location: Bengaluru | GitHub: github.com/priyanair | LinkedIn: linkedin.com/in/priyanair

            SUMMARY
            Full Stack Software Engineer with 3.5 years of experience building modern web applications using React, TypeScript,
            Next.js, Node.js, Express, PostgreSQL, MongoDB, and Docker.

            EXPERIENCE
            Full Stack Engineer | CloudScale Web Technologies (2022 - Present)
            - Developed modular React 19 and TypeScript SaaS dashboards styled with Tailwind CSS, increasing user engagement by 31%.
            - Engineered high-throughput REST API and GraphQL backend services in Node.js, Express, PostgreSQL, and Redis handling 20,000+ RPM.
            - Automated CI/CD deployment pipelines using GitHub Actions, Docker, and Jest unit testing with 92% coverage.

            EDUCATION
            Bachelor of Technology (B.Tech) in Information Technology - NIT Surathkal (2018 - 2022)

            SKILLS
            JavaScript, TypeScript, React, Next.js, Node.js, Express, HTML, CSS, Tailwind CSS, Redux,
            PostgreSQL, MongoDB, Redis, GraphQL, REST API, Docker, Git, Jest, Webpack.

            PROJECTS
            - Collaborative Kanban Workspace: Built real-time multi-tenant boards using React, TypeScript, Node.js, Socket.io, and MongoDB.
            """,
        },
        {
            "label": "HR Specialist Resume",
            "filename": "Marcus_Vance_HR_Talent_Manager.pdf",
            "user": user_c,
            "target_role": "HR Specialist",
            "text": """
            Marcus Vance
            Senior Human Resources Manager & Talent Acquisition Lead
            Email: marcus.vance@apexglobal.org | Location: London | LinkedIn: linkedin.com/in/marcusvance

            PROFESSIONAL SUMMARY
            Strategic Human Resources Manager with 7 years of experience leading full-cycle talent acquisition, employee relations,
            onboarding, performance management, HRIS administration, compensation planning, and labor law compliance.

            WORK EXPERIENCE
            Human Resources Manager | Apex Global Enterprises (2021 - Present)
            - Directed corporate and technical recruiting across 4 offices, hiring 180+ professionals annually and reducing time-to-hire by 28%.
            - Led Workday HRIS implementation, employee onboarding redesign, and performance management frameworks, improving employee retention by 19%.

            Senior Talent Acquisition Partner | Horizon HR Consulting (2018 - 2021)
            - Managed executive recruitment pipelines, benefits administration, payroll coordination, and leadership training programs.

            EDUCATION
            Master of Business Administration (MBA) in Human Resource Management - University of Warwick (2016 - 2018)

            SKILLS
            Recruiting, Talent Acquisition, Employee Relations, Onboarding, Performance Management, HRIS,
            Workday, Payroll, Benefits Administration, Training and Development, Compliance, Leadership, Communication.
            """,
        },
        {
            "label": "Financial Analyst Resume",
            "filename": "Elena_Rostova_Financial_Analyst.pdf",
            "user": user_c,
            "target_role": "Financial Analyst",
            "text": """
            Elena Rostova
            Senior Financial Analyst & Corporate FP&A Specialist
            Email: elena.rostova@capitalpartners.com | Location: New York | LinkedIn: linkedin.com/in/elenarostova

            SUMMARY
            Detail-oriented Senior Financial Analyst with 5 years of experience in financial modeling, DCF valuation,
            budgeting, forecasting, variance analysis, GAAP accounting, Excel, SQL, and Power BI reporting.

            WORK EXPERIENCE
            Senior Financial Analyst | Meridian Capital Partners (2021 - Present)
            - Built 3-statement financial models, DCF valuations, and quarterly revenue forecasts managing a $140M operating budget.
            - Conducted monthly variance analysis and P&L audits using Excel, SQL, SAP, and Power BI, identifying $1.8M in cost efficiencies.

            EDUCATION
            Bachelor of Science (B.Sc.) in Finance and Accounting - New York University (2016 - 2020)

            SKILLS
            Financial Modeling, Financial Analysis, Valuation, Budgeting, Forecasting, Accounting, GAAP,
            Excel, SQL, Power BI, Tableau, SAP, Risk Management, Corporate Finance, Economics.
            """,
        },
    ]

    analyzed_outputs = []
    try:
        for item in resumes_to_test:
            pdf_bytes = create_sample_pdf_bytes(item["text"])
            upload = UploadFile(filename=item["filename"], file=io.BytesIO(pdf_bytes))
            out = analyze_resume_frontend_contract(
                resume=upload,
                target_role=item["target_role"],
                current_user=item["user"],
            )
            analyzed_outputs.append(out)
            results["multi_resume_comparison"].append(
                {
                    "label": item["label"],
                    "filename": item["filename"],
                    "analysis_id": out["analysis_id"],
                    "predicted_career_role": out["classification"]["predicted_career_role"],
                    "predicted_macro_domain": out["classification"]["predicted_macro_domain"],
                    "role_confidence_percentage": out["classification"]["role_confidence_percentage"],
                    "total_skills_identified": out["skills"]["total_skills_identified"],
                    "sample_skills": out["skills"]["all_skills"][:8],
                    "resume_quality_score": out["resume_quality_score"],
                    "top_recommended_job": out["job_recommendations"][0]["job_title"] if out["job_recommendations"] else None,
                    "top_job_match_score": out["job_recommendations"][0]["match_score_percentage"] if out["job_recommendations"] else 0,
                }
            )

        predicted_roles = [o["classification"]["predicted_career_role"] for o in analyzed_outputs]
        predicted_domains = [o["classification"]["predicted_macro_domain"] for o in analyzed_outputs]
        skill_sets = [set(o["skills"]["all_skills"]) for o in analyzed_outputs]
        has_resume_text = all(bool(o.get("resume_text")) for o in analyzed_outputs)

        # Ensure distinct skills and distinct predicted roles/domains across the 4 resumes
        distinct_skills = len({frozenset(s) for s in skill_sets}) == 4
        distinct_roles_or_domains = len(set(predicted_roles)) >= 3 or len(set(predicted_domains)) >= 3

        test3_passed = (
            len(analyzed_outputs) == 4
            and distinct_skills
            and distinct_roles_or_domains
            and has_resume_text
        )
        record_test(
            "Test_3_Multi_Resume_ML_Analysis",
            "Multi-Resume ML Analysis across 4 Distinct PDFs (Data Scientist, Full Stack, HR Specialist, Financial Analyst)",
            test3_passed,
            {
                "resumes_analyzed": len(analyzed_outputs),
                "predicted_roles": predicted_roles,
                "predicted_domains": predicted_domains,
                "skills_counts": [len(s) for s in skill_sets],
                "distinct_skills_verified": distinct_skills,
                "distinct_predictions_verified": distinct_roles_or_domains,
                "resume_text_returned_for_live_reaudit": has_resume_text,
            },
        )
    except Exception as exc:
        record_test("Test_3_Multi_Resume_ML_Analysis", "Multi-Resume ML Analysis", False, {"error": str(exc)})

    # =========================================================================
    # TEST 4: Dynamic Job Recommendations across Different Profiles
    # =========================================================================
    try:
        ds_out, fs_out, hr_out, fin_out = analyzed_outputs

        rec_ds = recommend_jobs_endpoint(
            JobRecommendationRequest(
                skills=ds_out["skills"]["all_skills"],
                predicted_role=ds_out["classification"]["predicted_career_role"],
                predicted_domain=ds_out["classification"]["predicted_macro_domain"],
                years_experience=4.5,
                top_k=5,
            )
        )
        rec_fs = recommend_jobs_endpoint(
            JobRecommendationRequest(
                skills=fs_out["skills"]["all_skills"],
                predicted_role=fs_out["classification"]["predicted_career_role"],
                predicted_domain=fs_out["classification"]["predicted_macro_domain"],
                years_experience=3.5,
                top_k=5,
            )
        )
        rec_hr = recommend_jobs_endpoint(
            JobRecommendationRequest(
                skills=hr_out["skills"]["all_skills"],
                predicted_role=hr_out["classification"]["predicted_career_role"],
                predicted_domain=hr_out["classification"]["predicted_macro_domain"],
                years_experience=7.0,
                top_k=5,
            )
        )

        ds_titles = [j["job_title"] for j in rec_ds["recommendations"]]
        fs_titles = [j["job_title"] for j in rec_fs["recommendations"]]
        hr_titles = [j["job_title"] for j in rec_hr["recommendations"]]

        catalog = list_available_jobs(category=None, search=None, limit=12)

        dynamic_verified = (ds_titles != fs_titles) and (ds_titles != hr_titles) and (fs_titles != hr_titles)
        test4_passed = (
            dynamic_verified
            and len(rec_ds["recommendations"]) == 5
            and catalog["returned_count"] == 12
        )
        record_test(
            "Test_4_Dynamic_Job_Recommendations",
            "Dynamic TF-IDF + Cosine + Skill Overlap Job Recommendations per Candidate Profile",
            test4_passed,
            {
                "data_scientist_top3_jobs": ds_titles[:3],
                "fullstack_top3_jobs": fs_titles[:3],
                "hr_manager_top3_jobs": hr_titles[:3],
                "recommendations_change_dynamically": dynamic_verified,
                "catalog_total_jobs": catalog["total_indexed_jobs"],
            },
        )
    except Exception as exc:
        record_test("Test_4_Dynamic_Job_Recommendations", "Dynamic Job Recommendations", False, {"error": str(exc)})

    # =========================================================================
    # TEST 5: Calibrated Job Match Score across Aligned & Mismatched Pairs
    # =========================================================================
    try:
        ds_skills = analyzed_outputs[0]["skills"]["all_skills"]
        hr_skills = analyzed_outputs[2]["skills"]["all_skills"]

        ml_job_req = ["python", "sql", "machine learning", "deep learning", "pytorch", "tensorflow", "scikit-learn", "docker", "aws"]
        hr_job_req = ["recruiting", "talent acquisition", "employee relations", "onboarding", "performance management", "hris", "workday", "payroll"]

        # Pair 1: Data Scientist vs Senior ML Engineer Job (Aligned)
        ms_aligned_ds = compute_job_match_score_endpoint(
            JobMatchScoreRequest(
                candidate_skills=ds_skills,
                years_experience=4.5,
                candidate_domain="INFORMATION-TECHNOLOGY",
                job_title="Senior Machine Learning Engineer",
                job_required_skills=ml_job_req,
            )
        )
        # Pair 2: Data Scientist vs HR Manager Job (Cross-Domain Mismatch)
        ms_mismatch = compute_job_match_score_endpoint(
            JobMatchScoreRequest(
                candidate_skills=ds_skills,
                years_experience=4.5,
                candidate_domain="INFORMATION-TECHNOLOGY",
                job_title="Human Resources Manager",
                job_required_skills=hr_job_req,
            )
        )
        # Pair 3: HR Manager vs HR Manager Job (Aligned)
        ms_aligned_hr = compute_job_match_score_endpoint(
            JobMatchScoreRequest(
                candidate_skills=hr_skills,
                years_experience=7.0,
                candidate_domain="HR",
                job_title="Human Resources Manager",
                job_required_skills=hr_job_req,
            )
        )

        results["job_match_matrix"] = [
            {
                "candidate": "Data Scientist",
                "target_job": "Senior Machine Learning Engineer",
                "match_score_percentage": ms_aligned_ds["match_score_percentage"],
                "ml_match_tier": ms_aligned_ds["ml_match_tier"],
                "matched_skills_count": len(ms_aligned_ds["matched_skills"]),
                "missing_skills_count": len(ms_aligned_ds["missing_skills"]),
            },
            {
                "candidate": "Data Scientist",
                "target_job": "Human Resources Manager",
                "match_score_percentage": ms_mismatch["match_score_percentage"],
                "ml_match_tier": ms_mismatch["ml_match_tier"],
                "matched_skills_count": len(ms_mismatch["matched_skills"]),
                "missing_skills_count": len(ms_mismatch["missing_skills"]),
            },
            {
                "candidate": "HR Specialist",
                "target_job": "Human Resources Manager",
                "match_score_percentage": ms_aligned_hr["match_score_percentage"],
                "ml_match_tier": ms_aligned_hr["ml_match_tier"],
                "matched_skills_count": len(ms_aligned_hr["matched_skills"]),
                "missing_skills_count": len(ms_aligned_hr["missing_skills"]),
            },
        ]

        test5_passed = (
            ms_aligned_ds["match_score_percentage"] > ms_mismatch["match_score_percentage"] + 30.0
            and ms_aligned_hr["match_score_percentage"] > ms_mismatch["match_score_percentage"] + 30.0
        )
        record_test(
            "Test_5_Job_Match_Score",
            "Calibrated Ridge Regression + MLP Tier Job Match Scoring across Aligned & Mismatched Pairs",
            test5_passed,
            {
                "ds_vs_ml_engineer_score": ms_aligned_ds["match_score_percentage"],
                "ds_vs_hr_manager_score": ms_mismatch["match_score_percentage"],
                "hr_vs_hr_manager_score": ms_aligned_hr["match_score_percentage"],
            },
        )
    except Exception as exc:
        record_test("Test_5_Job_Match_Score", "Job Match Score", False, {"error": str(exc)})

    # =========================================================================
    # TEST 6: Skill Gap Analysis across 30 Benchmark Roles
    # =========================================================================
    try:
        roles_info = get_supported_roles_endpoint()
        ds_skills = analyzed_outputs[0]["skills"]["all_skills"]

        gap_ds = analyze_skill_gap_endpoint(
            SkillGapRequest(candidate_skills=ds_skills, target_role="Data Scientist")
        )
        gap_devops = analyze_skill_gap_endpoint(
            SkillGapRequest(candidate_skills=ds_skills, target_role="DevOps Engineer")
        )
        gap_fullstack = analyze_skill_gap_endpoint(
            SkillGapRequest(candidate_skills=ds_skills, target_role="Full Stack Developer")
        )

        results["skill_gap_comparisons"] = [
            {
                "target_role": gap_ds["target_role"],
                "role_readiness_percentage": gap_ds["role_readiness_percentage"],
                "readiness_level": gap_ds["readiness_level"],
                "matched_skills": gap_ds["matched_skills"],
                "missing_critical_skills": gap_ds["missing_critical_skills"],
            },
            {
                "target_role": gap_devops["target_role"],
                "role_readiness_percentage": gap_devops["role_readiness_percentage"],
                "readiness_level": gap_devops["readiness_level"],
                "matched_skills": gap_devops["matched_skills"],
                "missing_critical_skills": gap_devops["missing_critical_skills"],
            },
            {
                "target_role": gap_fullstack["target_role"],
                "role_readiness_percentage": gap_fullstack["role_readiness_percentage"],
                "readiness_level": gap_fullstack["readiness_level"],
                "matched_skills": gap_fullstack["matched_skills"],
                "missing_critical_skills": gap_fullstack["missing_critical_skills"],
            },
        ]

        test6_passed = (
            roles_info["total_roles"] >= 30
            and gap_ds["role_readiness_percentage"] > gap_devops["role_readiness_percentage"]
            and gap_ds["missing_critical_skills"] != gap_devops["missing_critical_skills"]
            and len(gap_devops["learning_recommendations"]) > 0
        )
        record_test(
            "Test_6_Skill_Gap_Analysis",
            "Skill Gap Analysis across 30 Benchmark Roles (Matched, Missing, Additional & Learning Roadmap)",
            test6_passed,
            {
                "total_supported_roles": roles_info["total_roles"],
                "ds_readiness_pct": gap_ds["role_readiness_percentage"],
                "devops_readiness_pct": gap_devops["role_readiness_percentage"],
                "fullstack_readiness_pct": gap_fullstack["role_readiness_percentage"],
            },
        )
    except Exception as exc:
        record_test("Test_6_Skill_Gap_Analysis", "Skill Gap Analysis", False, {"error": str(exc)})

    # =========================================================================
    # TEST 7: Resume Suggestions Engine (Strong vs Weak Resume Audit)
    # =========================================================================
    try:
        strong_sug = generate_suggestions_endpoint(
            ResumeSuggestionsRequest(
                resume_text=analyzed_outputs[0]["resume_text"],
                target_role="Data Scientist",
            )
        )
        weak_sug = generate_suggestions_endpoint(
            ResumeSuggestionsRequest(
                resume_text=(
                    "OBJECTIVE: Looking for a developer job. "
                    "EXPERIENCE: Intern at XYZ Co. Responsible for updating HTML pages. "
                    "Worked on fixing CSS bugs and helped with manual testing. "
                    "Duties included attending team meetings. "
                    "EDUCATION: B.Sc in Computer Science. SKILLS: HTML, CSS, JavaScript."
                ),
                target_role="Full Stack Developer",
            )
        )

        test7_passed = (
            strong_sug["overall_resume_quality_score"] > weak_sug["overall_resume_quality_score"]
            and len(weak_sug["diagnostics"]["weak_phrases_detected"]) >= 2
            and len(weak_sug["suggestions"]) >= 3
            and len(strong_sug["dimension_scores"]) >= 5
        )
        record_test(
            "Test_7_Resume_Suggestions",
            "6-Dimension NLP Resume Audit, Weak Phrase Detection & Faithful Improvement Suggestions",
            test7_passed,
            {
                "strong_resume_quality_score": strong_sug["overall_resume_quality_score"],
                "weak_resume_quality_score": weak_sug["overall_resume_quality_score"],
                "weak_phrases_detected": weak_sug["diagnostics"]["weak_phrases_detected"],
                "suggestions_count_for_weak_resume": len(weak_sug["suggestions"]),
                "dimension_score_keys": list(strong_sug["dimension_scores"].keys()),
            },
        )
    except Exception as exc:
        record_test("Test_7_Resume_Suggestions", "Resume Suggestions", False, {"error": str(exc)})

    # =========================================================================
    # TEST 8: Analysis History (Persistence, Detail View, Delete & Isolation)
    # =========================================================================
    try:
        # User C uploaded 2 resumes (HR Specialist + Financial Analyst)
        hist_c_before = get_analysis_history_alias(current_user=user_c)
        c_count_before = hist_c_before["total_records"]
        fin_analysis_id = analyzed_outputs[3]["analysis_id"]

        # Retrieve detailed record
        detail_c = get_single_analysis_alias(analysis_id=fin_analysis_id, current_user=user_c)

        # Verify User B cannot delete User C's analysis (must raise HTTP 403)
        cross_del_status = 200
        try:
            delete_history_record(analysis_id=fin_analysis_id, current_user=user_b)
        except HTTPException as exc:
            cross_del_status = exc.status_code

        # Now User C deletes their own Financial Analyst record
        del_c_res = delete_history_record(analysis_id=fin_analysis_id, current_user=user_c)
        hist_c_after = get_analysis_history_alias(current_user=user_c)

        # Verify primary user (Ahamed Hafil) still has their Data Scientist analysis intact
        hist_default = get_analysis_history_alias(current_user=user_default)

        test8_passed = (
            c_count_before == 2
            and detail_c["analysis_id"] == fin_analysis_id
            and cross_del_status == 403
            and del_c_res["status"] == "deleted"
            and hist_c_after["total_records"] == 1
            and hist_default["total_records"] >= 1
        )
        record_test(
            "Test_8_Analysis_History",
            "Analysis History Persistence, Detail View, Record Deletion & Cross-User HTTP 403 Isolation",
            test8_passed,
            {
                "user_c_records_before_delete": c_count_before,
                "detail_lookup_verified": detail_c["analysis_id"] == fin_analysis_id,
                "cross_user_delete_http_status": cross_del_status,
                "user_c_records_after_delete": hist_c_after["total_records"],
                "primary_user_records_count": hist_default["total_records"],
            },
        )
    except Exception as exc:
        record_test("Test_8_Analysis_History", "Analysis History", False, {"error": str(exc)})

    # =========================================================================
    # TEST 9: Dashboard Summary (Live Metrics, Charts, Top Jobs & Activity)
    # =========================================================================
    try:
        dash_default = get_dashboard_summary_endpoint(current_user=user_default)
        kpis = dash_default["kpis"]

        test9_passed = (
            dash_default["has_data"] is True
            and kpis["total_resume_analyses"] >= 1
            and kpis["recommended_jobs_count"] >= 1
            and kpis["average_job_match_score"] > 0
            and kpis["total_identified_skills"] >= 10
            and len(dash_default["skills_distribution"]) >= 1
            and len(dash_default["top_job_recommendations"]) >= 1
            and len(dash_default["recent_activities"]) >= 1
        )
        record_test(
            "Test_9_Dashboard_Live_Summary",
            "Dashboard Live KPIs, Skills Distribution Chart, Top Jobs & Recent Activity Feed",
            test9_passed,
            {
                "has_data": dash_default["has_data"],
                "kpis": kpis,
                "skills_distribution_categories": len(dash_default["skills_distribution"]),
                "top_job_recommendations_count": len(dash_default["top_job_recommendations"]),
                "recent_activities_count": len(dash_default["recent_activities"]),
            },
        )
    except Exception as exc:
        record_test("Test_9_Dashboard_Live_Summary", "Dashboard Summary", False, {"error": str(exc)})

    # =========================================================================
    # TEST 10: Excel Workbook Integrity, Swagger Docs & Vite Build Verification
    # =========================================================================
    try:
        sheet_counts = {}
        for s_name in SHEET_SCHEMAS:
            rows = excel_manager.read_sheet_records(s_name)
            sheet_counts[s_name] = len(rows)
        results["excel_sheet_counts"] = sheet_counts

        swagger_resp = get_swagger_ui_html(openapi_url=app.openapi_url, title=f"{app.title} - Swagger UI")
        oa_spec = app.openapi()
        hlth = api_health_check()

        dist_index = PROJECT_ROOT / "dist" / "index.html"
        dist_exists = dist_index.exists()

        test10_passed = (
            all(cnt >= 1 for cnt in sheet_counts.values())
            and swagger_resp.status_code == 200
            and len(oa_spec.get("paths", {})) >= 14
            and hlth["status"] == "healthy"
            and dist_exists
        )
        record_test(
            "Test_10_Excel_Swagger_And_Frontend_Build",
            "Excel 5-Worksheet Persistence, FastAPI Swagger (/docs) & Vite Production Build",
            test10_passed,
            {
                "excel_sheet_row_counts": sheet_counts,
                "swagger_http_status": swagger_resp.status_code,
                "openapi_paths_count": len(oa_spec.get("paths", {})),
                "health_status": hlth["status"],
                "vite_production_bundle_built": dist_exists,
            },
        )
    except Exception as exc:
        record_test("Test_10_Excel_Swagger_And_Frontend_Build", "Excel, Swagger & Build", False, {"error": str(exc)})

    # Save JSON report
    out_path = PROJECT_ROOT / "ml_training" / "experiments" / "stage8_9_e2e_test_results.json"
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with open(out_path, "w", encoding="utf-8") as f:
        json.dump(results, f, indent=2)

    print("==========================================================================")
    print(f"STAGE 8 & 9 SUMMARY: {results['passed_count']} PASSED | {results['failed_count']} FAILED")
    print(f"Report saved to: {out_path}")
    print("==========================================================================")

    if results["failed_count"] > 0:
        sys.exit(1)


if __name__ == "__main__":
    run_stage8_9_verification()
