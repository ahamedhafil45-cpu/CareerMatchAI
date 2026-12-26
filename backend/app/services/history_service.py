"""
CareerMatch AI — Analysis History & Dashboard Aggregation Service (Features 6 & Dashboard)
Calculates all Dashboard KPIs, Skills Distribution, Recent Analyses, and Top Recommendations
strictly from actual stored records in the Excel Workbook Database (never hardcoded).
"""

import json
from collections import Counter
from typing import Dict, Any, List, Optional
from backend.app.database.excel_manager import excel_manager
from backend.app.ml.model_loader import model_registry


def get_user_analysis_history(user_email: str) -> Dict[str, Any]:
    records = excel_manager.get_user_history(user_email)
    return {
        "user_email": user_email,
        "total_records": len(records),
        "history": records,
    }


def get_single_analysis_detail(analysis_id: str, user_email: Optional[str] = None) -> Optional[Dict[str, Any]]:
    return excel_manager.get_analysis_by_id(analysis_id, user_email=user_email)


def delete_user_analysis(analysis_id: str, user_email: str) -> bool:
    return excel_manager.delete_analysis_by_id(analysis_id, user_email=user_email)


def get_dashboard_statistics(user_email: str) -> Dict[str, Any]:
    """
    Computes all Dashboard statistics strictly from actual user records stored
    in the Excel workbook. Returns zero / empty states when no records exist.
    """
    model_registry.load_all()
    history_rows = excel_manager.get_user_history(user_email)

    if not history_rows:
        return {
            "user_email": user_email,
            "has_data": False,
            "kpis": {
                "total_resume_analyses": 0,
                "recommended_jobs_count": 0,
                "average_job_match_score": 0.0,
                "total_identified_skills": 0,
            },
            "latest_resume_overview": None,
            "top_job_recommendations": [],
            "skills_distribution": [],
            "recent_analyses": [],
            "recent_activities": [],
        }

    total_analyses = len(history_rows)
    latest_summary = history_rows[0]
    latest_detail = excel_manager.get_analysis_by_id(str(latest_summary.get("analysis_id", "")), user_email=user_email)

    # Aggregate unique skills across user's resumes or latest resume
    all_resumes = [
        r for r in excel_manager.read_sheet_records("ResumeDetails")
        if str(r.get("user_email", "")).strip().lower() == user_email.strip().lower()
    ]
    unique_user_skills = set()
    for r in all_resumes:
        try:
            for sk in json.loads(r.get("extracted_skills_json") or "[]"):
                unique_user_skills.add(sk)
        except Exception:
            pass

    # Aggregate recommended jobs and average match score for user
    all_recs = [
        r for r in excel_manager.read_sheet_records("JobRecommendations")
        if str(r.get("analysis_id", "")) in {str(h.get("analysis_id", "")) for h in history_rows}
    ]

    if all_recs:
        avg_match_score = round(
            sum(float(r.get("match_score_pct") or 0.0) for r in all_recs) / len(all_recs),
            1,
        )
    else:
        avg_match_score = round(
            sum(float(h.get("top_match_score_pct") or 0.0) for h in history_rows) / len(history_rows),
            1,
        )

    # Skills distribution by category from canonical taxonomy
    cat_counter = Counter()
    for sk in unique_user_skills:
        cat = model_registry.canonical_skills.get(sk, {}).get("category", "Business, Finance & Domain Skills")
        cat_counter[cat] += 1

    total_sk = max(1, len(unique_user_skills))
    skills_distribution = [
        {
            "category": cat,
            "skill_count": cnt,
            "percentage": round(100.0 * cnt / total_sk, 1),
        }
        for cat, cnt in cat_counter.most_common()
    ]

    # Top job recommendations from latest analysis
    top_jobs = latest_detail.get("recommended_jobs", [])[:5] if latest_detail else []

    # Recent activities built from actual history rows
    recent_activities = [
        {
            "activity_id": f"act_{h.get('history_id', idx)}",
            "type": "resume_analyzed",
            "title": f"Analyzed {h.get('filename', 'Resume.pdf')}",
            "description": f"Predicted role: {h.get('predicted_role')} | Resume score: {h.get('overall_resume_score')}% | Top job match: {h.get('top_match_score_pct')}%",
            "timestamp": h.get("created_at", ""),
        }
        for idx, h in enumerate(history_rows[:6])
    ]

    return {
        "user_email": user_email,
        "has_data": True,
        "kpis": {
            "total_resume_analyses": total_analyses,
            "recommended_jobs_count": len(all_recs),
            "average_job_match_score": avg_match_score,
            "total_identified_skills": len(unique_user_skills),
        },
        "latest_resume_overview": {
            "analysis_id": latest_summary.get("analysis_id"),
            "filename": latest_summary.get("filename"),
            "predicted_role": latest_summary.get("predicted_role"),
            "predicted_domain": latest_summary.get("predicted_domain"),
            "overall_resume_score": float(latest_summary.get("overall_resume_score") or 0.0),
            "top_match_score_pct": float(latest_summary.get("top_match_score_pct") or 0.0),
            "top_skills": (latest_detail.get("extracted_skills", [])[:8] if latest_detail else []),
            "uploaded_at": latest_summary.get("created_at"),
        },
        "top_job_recommendations": top_jobs,
        "skills_distribution": skills_distribution,
        "recent_analyses": history_rows[:5],
        "recent_activities": recent_activities,
    }

