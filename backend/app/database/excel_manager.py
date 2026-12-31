"""
CareerMatch AI — Stage 7 Excel Workbook Database Manager (OpenPyXL & Pandas)

Manages persistent user-scoped storage inside an Excel workbook (.xlsx) with 5 sheets:
- Users
- ResumeDetails
- AnalysisResults
- JobRecommendations
- AnalysisHistory

Key Safety & Integrity Features:
1. Preserves all existing sheets and records; never overwrites unrelated sheets.
2. Uses a serialized re-entrant lock (threading.RLock) + atomic temporary-file replacement
   (.tmp.xlsx -> os.replace) so concurrent writes never corrupt the workbook.
3. Deduplicates records by primary key / email.
4. Stores only PBKDF2-HMAC-SHA256 password hashes (never plain-text passwords).
"""

import json
import os
import shutil
import threading
import uuid
from datetime import datetime, timezone
from typing import Dict, List, Any, Optional

try:
    import openpyxl
    import pandas as pd
except ImportError:
    openpyxl = None
    pd = None

from backend.app.config import settings
from backend.app.utils.security import hash_password, verify_password

SHEET_SCHEMAS: Dict[str, List[str]] = {
    "Users": [
        "user_id",
        "full_name",
        "email",
        "password_hash",
        "target_role",
        "created_at",
        "last_login_at",
    ],
    "ResumeDetails": [
        "resume_id",
        "user_id",
        "user_email",
        "filename",
        "file_size_bytes",
        "word_count",
        "extracted_skills_json",
        "education_summary",
        "experience_years",
        "uploaded_at",
    ],
    "AnalysisResults": [
        "analysis_id",
        "resume_id",
        "user_id",
        "user_email",
        "predicted_role",
        "role_confidence_pct",
        "top_3_roles_json",
        "predicted_domain",
        "overall_resume_score",
        "role_readiness_pct",
        "skill_gap_json",
        "suggestions_json",
        "analyzed_at",
    ],
    "JobRecommendations": [
        "recommendation_id",
        "analysis_id",
        "user_id",
        "job_id",
        "job_title",
        "category",
        "match_score_pct",
        "matched_skills_json",
        "missing_skills_json",
        "created_at",
    ],
    "AnalysisHistory": [
        "history_id",
        "analysis_id",
        "resume_id",
        "user_id",
        "user_email",
        "filename",
        "predicted_role",
        "predicted_domain",
        "overall_resume_score",
        "top_match_score_pct",
        "recommended_jobs_count",
        "skills_identified_count",
        "status",
        "created_at",
    ],
}


class ExcelWorkbookManager:
    def __init__(self, workbook_path: Optional[str] = None):
        self.workbook_path = workbook_path or settings.EXCEL_DB_PATH
        self._lock = threading.RLock()
        self._users_cache: Optional[Dict[str, Dict[str, Any]]] = None

    def workbook_exists(self) -> bool:
        return os.path.isfile(self.workbook_path)

    def ensure_workbook_initialized(self) -> Dict[str, Any]:
        """
        Inspects existing workbook if present and ensures all 5 required sheets exist
        without modifying existing records. If the workbook does not exist yet, creates
        it atomically with the 5 structured sheets.
        """
        if openpyxl is None:
            raise RuntimeError("openpyxl is not installed. Run: pip install openpyxl pandas")

        with self._lock:
            os.makedirs(os.path.dirname(self.workbook_path), exist_ok=True)
            if os.path.isfile(self.workbook_path):
                wb = openpyxl.load_workbook(self.workbook_path)
                created_sheets = []
                for sheet_name, cols in SHEET_SCHEMAS.items():
                    if sheet_name not in wb.sheetnames:
                        ws = wb.create_sheet(title=sheet_name)
                        ws.append(cols)
                        created_sheets.append(sheet_name)
                if created_sheets:
                    self._atomic_save_workbook(wb)
                else:
                    wb.close()
                return {
                    "status": "existing_workbook_verified",
                    "path": self.workbook_path,
                    "sheets": list(SHEET_SCHEMAS.keys()),
                    "newly_added_sheets": created_sheets,
                }

            wb = openpyxl.Workbook()
            # Rename default sheet to first schema sheet
            first_sheet = wb.active
            first_name = list(SHEET_SCHEMAS.keys())[0]
            first_sheet.title = first_name
            first_sheet.append(SHEET_SCHEMAS[first_name])

            for sheet_name in list(SHEET_SCHEMAS.keys())[1:]:
                ws = wb.create_sheet(title=sheet_name)
                ws.append(SHEET_SCHEMAS[sheet_name])

            self._atomic_save_workbook(wb)
            return {
                "status": "new_workbook_created",
                "path": self.workbook_path,
                "sheets": list(SHEET_SCHEMAS.keys()),
            }

    def _atomic_save_workbook(self, wb) -> None:
        """
        Writes workbook to a temporary file and atomically replaces the target workbook
        to prevent partial writes or file corruption.
        """
        tmp_path = f"{self.workbook_path}.tmp.{uuid.uuid4().hex[:8]}.xlsx"
        try:
            wb.save(tmp_path)
            wb.close()
            shutil.move(tmp_path, self.workbook_path)
        finally:
            if os.path.isfile(tmp_path):
                try:
                    os.remove(tmp_path)
                except OSError:
                    pass

    def read_sheet_records(self, sheet_name: str) -> List[Dict[str, Any]]:
        """
        Reads all rows from a given sheet as a list of dictionaries.
        Returns [] if the workbook does not exist yet or sheet is empty.
        """
        if not self.workbook_exists():
            return []
        if openpyxl is None:
            raise RuntimeError("openpyxl is not installed.")

        with self._lock:
            wb = openpyxl.load_workbook(self.workbook_path, read_only=True, data_only=True)
            try:
                if sheet_name not in wb.sheetnames:
                    return []
                ws = wb[sheet_name]
                rows = list(ws.iter_rows(values_only=True))
                if len(rows) <= 1:
                    return []
                headers = [str(h) if h is not None else f"col_{i}" for i, h in enumerate(rows[0])]
                records = []
                for r in rows[1:]:
                    if all(cell is None or str(cell).strip() == "" for cell in r):
                        continue
                    rec = {}
                    for i, h in enumerate(headers):
                        rec[h] = r[i] if i < len(r) and r[i] is not None else ""
                    records.append(rec)
                return records
            finally:
                wb.close()

    def append_record(self, sheet_name: str, record: Dict[str, Any], primary_key: Optional[str] = None) -> Dict[str, Any]:
        """
        Appends a single record to sheet_name (or updates if primary_key already exists)
        using atomic temporary file replacement.
        """
        self.ensure_workbook_initialized()
        cols = SHEET_SCHEMAS[sheet_name]

        with self._lock:
            wb = openpyxl.load_workbook(self.workbook_path)
            ws = wb[sheet_name]
            rows = list(ws.iter_rows(values_only=False))
            headers = [cell.value for cell in rows[0]] if rows else cols

            updated = False
            if primary_key and primary_key in headers and len(rows) > 1:
                pk_idx = headers.index(primary_key)
                target_val = str(record.get(primary_key, "")).strip()
                for row_cells in rows[1:]:
                    if str(row_cells[pk_idx].value or "").strip() == target_val:
                        for c_idx, h in enumerate(headers):
                            if h in record:
                                row_cells[c_idx].value = record[h]
                        updated = True
                        break

            if not updated:
                ws.append([record.get(col, "") for col in cols])

            self._atomic_save_workbook(wb)
            if sheet_name == "Users":
                self._users_cache = None
            return record

    # -------------------------------------------------------------------------
    # User Management Operations
    # -------------------------------------------------------------------------
    def _load_users_cache_locked(self) -> Dict[str, Dict[str, Any]]:
        if self._users_cache is None:
            cache: Dict[str, Dict[str, Any]] = {}
            for u in self.read_sheet_records("Users"):
                em = str(u.get("email", "")).strip().lower()
                if em:
                    cache[em] = u
            self._users_cache = cache
        return self._users_cache

    def get_user_by_email(self, email: str) -> Optional[Dict[str, Any]]:
        norm_email = (email or "").strip().lower()
        if not norm_email:
            return None
        with self._lock:
            cache = self._load_users_cache_locked()
            user = cache.get(norm_email)
            return dict(user) if user else None

    def register_or_get_user(self, full_name: str, email: str, password: str, target_role: str = "Data Scientist") -> Dict[str, Any]:
        norm_email = email.strip().lower()
        existing = self.get_user_by_email(norm_email)
        if existing:
            return existing

        now_iso = datetime.now(timezone.utc).isoformat()
        user_record = {
            "user_id": f"usr_{uuid.uuid4().hex[:10]}",
            "full_name": full_name.strip() or norm_email.split("@")[0].title(),
            "email": norm_email,
            "password_hash": hash_password(password),
            "target_role": target_role,
            "created_at": now_iso,
            "last_login_at": now_iso,
        }
        return self.append_record("Users", user_record, primary_key="email")

    def upsert_user(self, full_name: str, email: str, password: str, target_role: str = "Data Scientist") -> Dict[str, Any]:
        """
        Creates a new user or updates an existing user's full_name and password_hash
        so that registering an account from the Create Account page always persists the chosen password.
        """
        norm_email = email.strip().lower()
        existing = self.get_user_by_email(norm_email)
        now_iso = datetime.now(timezone.utc).isoformat()
        if existing:
            existing["full_name"] = full_name.strip() or existing.get("full_name") or norm_email.split("@")[0].title()
            existing["password_hash"] = hash_password(password)
            existing["target_role"] = target_role or existing.get("target_role") or "Data Scientist"
            existing["last_login_at"] = now_iso
            return self.append_record("Users", existing, primary_key="user_id")

        user_record = {
            "user_id": f"usr_{uuid.uuid4().hex[:10]}",
            "full_name": full_name.strip() or norm_email.split("@")[0].title(),
            "email": norm_email,
            "password_hash": hash_password(password),
            "target_role": target_role or "Data Scientist",
            "created_at": now_iso,
            "last_login_at": now_iso,
        }
        return self.append_record("Users", user_record, primary_key="email")

    def authenticate_user(self, email: str, password: str, defer_last_login_write: bool = False) -> Optional[Dict[str, Any]]:
        user = self.get_user_by_email(email)
        if not user:
            return None
        if not verify_password(password, str(user.get("password_hash", ""))):
            return None
        user["last_login_at"] = datetime.now(timezone.utc).isoformat()
        if not defer_last_login_write:
            self.append_record("Users", user, primary_key="user_id")
        return user

    def update_user_last_login(self, user: Dict[str, Any]) -> None:
        if not user or not user.get("user_id"):
            return
        self.append_record("Users", user, primary_key="user_id")

    # -------------------------------------------------------------------------
    # Analysis & History Persistence Operations
    # -------------------------------------------------------------------------
    def save_complete_analysis(
        self,
        user_id: str,
        user_email: str,
        filename: str,
        file_size_bytes: int,
        word_count: int,
        extracted_skills: List[str],
        education_summary: str,
        experience_years: float,
        predicted_role: str,
        role_confidence_pct: float,
        top_3_roles: List[Dict[str, Any]],
        predicted_domain: str,
        overall_resume_score: float,
        role_readiness_pct: float,
        skill_gap: Dict[str, Any],
        suggestions: Dict[str, Any],
        recommended_jobs: List[Dict[str, Any]],
    ) -> Dict[str, str]:
        self.ensure_workbook_initialized()
        now_iso = datetime.now(timezone.utc).isoformat()
        resume_id = f"res_{uuid.uuid4().hex[:10]}"
        analysis_id = f"anl_{uuid.uuid4().hex[:10]}"
        history_id = f"hst_{uuid.uuid4().hex[:10]}"

        # 1. Save ResumeDetails
        self.append_record(
            "ResumeDetails",
            {
                "resume_id": resume_id,
                "user_id": user_id,
                "user_email": user_email,
                "filename": filename,
                "file_size_bytes": file_size_bytes,
                "word_count": word_count,
                "extracted_skills_json": json.dumps(extracted_skills),
                "education_summary": education_summary,
                "experience_years": experience_years,
                "uploaded_at": now_iso,
            },
            primary_key="resume_id",
        )

        # 2. Save AnalysisResults
        self.append_record(
            "AnalysisResults",
            {
                "analysis_id": analysis_id,
                "resume_id": resume_id,
                "user_id": user_id,
                "user_email": user_email,
                "predicted_role": predicted_role,
                "role_confidence_pct": role_confidence_pct,
                "top_3_roles_json": json.dumps(top_3_roles),
                "predicted_domain": predicted_domain,
                "overall_resume_score": overall_resume_score,
                "role_readiness_pct": role_readiness_pct,
                "skill_gap_json": json.dumps(skill_gap),
                "suggestions_json": json.dumps(suggestions),
                "analyzed_at": now_iso,
            },
            primary_key="analysis_id",
        )

        # 3. Save top JobRecommendations
        top_match_score = 0.0
        for job in recommended_jobs[:10]:
            m_score = float(job.get("match_score_percentage", 0.0))
            if m_score > top_match_score:
                top_match_score = m_score
            self.append_record(
                "JobRecommendations",
                {
                    "recommendation_id": f"rec_{uuid.uuid4().hex[:10]}",
                    "analysis_id": analysis_id,
                    "user_id": user_id,
                    "job_id": str(job.get("job_id", "")),
                    "job_title": str(job.get("job_title", "")),
                    "category": str(job.get("category", "")),
                    "match_score_pct": m_score,
                    "matched_skills_json": json.dumps(job.get("matched_skills", [])),
                    "missing_skills_json": json.dumps(job.get("missing_skills", [])),
                    "created_at": now_iso,
                },
                primary_key="recommendation_id",
            )

        # 4. Save AnalysisHistory summary row
        self.append_record(
            "AnalysisHistory",
            {
                "history_id": history_id,
                "analysis_id": analysis_id,
                "resume_id": resume_id,
                "user_id": user_id,
                "user_email": user_email,
                "filename": filename,
                "predicted_role": predicted_role,
                "predicted_domain": predicted_domain,
                "overall_resume_score": overall_resume_score,
                "top_match_score_pct": round(top_match_score, 1),
                "recommended_jobs_count": len(recommended_jobs),
                "skills_identified_count": len(extracted_skills),
                "status": "Completed",
                "created_at": now_iso,
            },
            primary_key="history_id",
        )

        return {
            "resume_id": resume_id,
            "analysis_id": analysis_id,
            "history_id": history_id,
            "analyzed_at": now_iso,
        }

    def get_user_history(self, user_email: str) -> List[Dict[str, Any]]:
        norm_email = (user_email or "").strip().lower()
        rows = self.read_sheet_records("AnalysisHistory")
        filtered = [
            r for r in rows
            if not norm_email or str(r.get("user_email", "")).strip().lower() == norm_email
        ]
        filtered.sort(key=lambda x: str(x.get("created_at", "")), reverse=True)
        return filtered

    def get_analysis_by_id(self, analysis_id: str, user_email: Optional[str] = None) -> Optional[Dict[str, Any]]:
        target_id = (analysis_id or "").strip()
        if not target_id:
            return None
        analyses = self.read_sheet_records("AnalysisResults")
        found_analysis = None
        for row in analyses:
            if str(row.get("analysis_id", "")).strip() == target_id:
                if user_email and str(row.get("user_email", "")).strip().lower() != user_email.strip().lower():
                    return None
                found_analysis = row
                break
        if not found_analysis:
            return None

        resumes = self.read_sheet_records("ResumeDetails")
        resume_row = next(
            (r for r in resumes if str(r.get("resume_id", "")) == str(found_analysis.get("resume_id", ""))),
            {},
        )
        recs = [
            r for r in self.read_sheet_records("JobRecommendations")
            if str(r.get("analysis_id", "")) == target_id
        ]

        return {
            "analysis_id": found_analysis["analysis_id"],
            "resume_id": found_analysis["resume_id"],
            "user_id": found_analysis["user_id"],
            "user_email": found_analysis["user_email"],
            "filename": resume_row.get("filename", "Resume.pdf"),
            "file_size_bytes": int(resume_row.get("file_size_bytes") or 0),
            "word_count": int(resume_row.get("word_count") or 0),
            "extracted_skills": json.loads(resume_row.get("extracted_skills_json") or "[]"),
            "education_summary": resume_row.get("education_summary", ""),
            "experience_years": float(resume_row.get("experience_years") or 0.0),
            "predicted_role": found_analysis["predicted_role"],
            "role_confidence_pct": float(found_analysis.get("role_confidence_pct") or 0.0),
            "top_3_roles": json.loads(found_analysis.get("top_3_roles_json") or "[]"),
            "predicted_domain": found_analysis["predicted_domain"],
            "overall_resume_score": float(found_analysis.get("overall_resume_score") or 0.0),
            "role_readiness_pct": float(found_analysis.get("role_readiness_pct") or 0.0),
            "skill_gap": json.loads(found_analysis.get("skill_gap_json") or "{}"),
            "suggestions": json.loads(found_analysis.get("suggestions_json") or "{}"),
            "recommended_jobs": [
                {
                    "job_id": r["job_id"],
                    "job_title": r["job_title"],
                    "category": r["category"],
                    "match_score_percentage": float(r.get("match_score_pct") or 0.0),
                    "matched_skills": json.loads(r.get("matched_skills_json") or "[]"),
                    "missing_skills": json.loads(r.get("missing_skills_json") or "[]"),
                }
                for r in recs
            ],
            "analyzed_at": found_analysis["analyzed_at"],
        }

    def delete_analysis_by_id(self, analysis_id: str, user_email: str) -> bool:
        if not self.workbook_exists():
            return False
        target_id = (analysis_id or "").strip()
        norm_email = (user_email or "").strip().lower()

        with self._lock:
            wb = openpyxl.load_workbook(self.workbook_path)
            ws_anl = wb["AnalysisResults"]
            anl_rows = list(ws_anl.iter_rows(values_only=False))
            if len(anl_rows) <= 1:
                wb.close()
                return False

            headers = [c.value for c in anl_rows[0]]
            aid_idx = headers.index("analysis_id")
            email_idx = headers.index("user_email")
            rid_idx = headers.index("resume_id")

            resume_id_to_del = None
            row_idx_to_del = None
            for idx, r in enumerate(anl_rows[1:], start=2):
                if str(r[aid_idx].value or "").strip() == target_id:
                    if str(r[email_idx].value or "").strip().lower() != norm_email:
                        wb.close()
                        raise PermissionError("You are not authorized to delete another user's analysis record.")
                    row_idx_to_del = idx
                    resume_id_to_del = str(r[rid_idx].value or "").strip()
                    break

            if row_idx_to_del is None:
                wb.close()
                return False

            ws_anl.delete_rows(row_idx_to_del, 1)

            # Remove matching rows in AnalysisHistory, JobRecommendations, ResumeDetails
            for sheet_name, col_name, match_val in [
                ("AnalysisHistory", "analysis_id", target_id),
                ("JobRecommendations", "analysis_id", target_id),
                ("ResumeDetails", "resume_id", resume_id_to_del),
            ]:
                if not match_val or sheet_name not in wb.sheetnames:
                    continue
                ws = wb[sheet_name]
                s_rows = list(ws.iter_rows(values_only=True))
                if len(s_rows) <= 1:
                    continue
                c_idx = list(s_rows[0]).index(col_name)
                # Delete bottom-up so row indices don't shift
                for r_num in range(len(s_rows), 1, -1):
                    if str(s_rows[r_num - 1][c_idx] or "").strip() == match_val:
                        ws.delete_rows(r_num, 1)

            self._atomic_save_workbook(wb)
            return True


excel_manager = ExcelWorkbookManager()

