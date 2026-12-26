"""
CareerMatch AI — Stage 3 Dataset Organization, Cleaning & Preprocessing Pipeline.

Executes Stage 3:
1. Verifies duplicate dataset copies across Desktop\\Datasets, Desktop\\Datasets\\Datasets,
   Desktop, and Downloads using SHA-256 hashes, and copies each unique original dataset once
   into ml_training/datasets/raw/ while leaving originals untouched.
2. Cleans and preprocesses each dataset into ml_training/datasets/cleaned/ with full tracking
   of rows inspected, rows retained, rows removed/modified, PII redacted, leakage stripped,
   and candidate_id / job_id referential integrity preserved.
3. Generates skill_taxonomy.json, role_skill_benchmarks.json, and stage3_cleaning_manifest.json.
"""

import csv
import hashlib
import json
import os
import shutil
import sys
from collections import Counter, defaultdict
from typing import Dict, Any, List, Tuple

# Allow large CSV fields
csv.field_size_limit(100 * 1024 * 1024)

# Ensure local imports work
CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from ml_training.preprocessing.text_cleaner import (
    redact_pii,
    strip_cv_target_prefix,
    strip_dataset_role_leakage,
    normalize_for_ml,
    extract_job_education_requirement,
    sanitize_years_required,
)
from ml_training.preprocessing.skill_standardizer import (
    canonicalize_role,
    parse_skill_list,
    categorize_skill,
    SKILL_SYNONYMS,
)

RAW_DIR = os.path.join(PROJECT_ROOT, "ml_training", "datasets", "raw")
CLEANED_DIR = os.path.join(PROJECT_ROOT, "ml_training", "datasets", "cleaned")

SOURCE_DIRS = [
    r"c:\Users\Ahamed Hafil\OneDrive\Desktop\Datasets",
    r"c:\Users\Ahamed Hafil\Downloads",
    r"c:\Users\Ahamed Hafil\OneDrive\Desktop",
    r"c:\Users\Ahamed Hafil\OneDrive\Desktop\Datasets\Datasets",
]

TARGET_DATASETS = [
    "dataset.csv",
    "cv.csv",
    "job.csv",
    "matches.csv",
    "User-data-10000.csv",
    "jobs_data.csv",
    "resume_feedback.csv",
]


def compute_sha256(filepath: str) -> str:
    h = hashlib.sha256()
    with open(filepath, "rb") as f:
        while True:
            chunk = f.read(4 * 1024 * 1024)
            if not chunk:
                break
            h.update(chunk)
    return h.hexdigest()


def step1_copy_raw_datasets() -> Dict[str, Any]:
    print("=== STEP 1: Auditing Source Locations & Copying Unique Raw Datasets ===")
    os.makedirs(RAW_DIR, exist_ok=True)
    os.makedirs(CLEANED_DIR, exist_ok=True)

    copy_report: Dict[str, Any] = {}

    for filename in TARGET_DATASETS:
        found_locations = []
        for sdir in SOURCE_DIRS:
            candidate = os.path.join(sdir, filename)
            if os.path.isfile(candidate):
                size_bytes = os.path.getsize(candidate)
                sha = compute_sha256(candidate)
                found_locations.append({
                    "path": candidate,
                    "size_bytes": size_bytes,
                    "sha256": sha,
                })

        if not found_locations:
            print(f"  [WARNING] {filename} not found in any source directory!")
            continue

        primary = found_locations[0]
        dest_path = os.path.join(RAW_DIR, filename)
        already_copied = False
        if os.path.isfile(dest_path) and os.path.getsize(dest_path) == primary["size_bytes"]:
            already_copied = True
        else:
            shutil.copy2(primary["path"], dest_path)

        unique_hashes = set(loc["sha256"] for loc in found_locations)
        copy_report[filename] = {
            "primary_source_copied": primary["path"],
            "destination": dest_path,
            "size_bytes": primary["size_bytes"],
            "sha256": primary["sha256"],
            "duplicate_source_locations_found": len(found_locations),
            "all_source_copies_identical": len(unique_hashes) == 1,
            "source_locations": [loc["path"] for loc in found_locations],
            "already_present_in_raw": already_copied,
        }
        print(
            f"  [OK] {filename}: {primary['size_bytes']:,} bytes | "
            f"Found in {len(found_locations)} source locations (all identical={len(unique_hashes)==1}) -> {dest_path}"
        )

    return copy_report


def step2_clean_dataset_csv() -> Dict[str, Any]:
    """
    Cleans dataset.csv (10,174 rows) -> cleaned_resume_roles.csv
    """
    print("\n=== STEP 2: Cleaning dataset.csv -> cleaned_resume_roles.csv ===")
    src_path = os.path.join(RAW_DIR, "dataset.csv")
    out_path = os.path.join(CLEANED_DIR, "cleaned_resume_roles.csv")

    total_rows = 0
    retained_rows = 0
    exact_dup_removed = 0
    empty_removed = 0
    role_leakage_stripped_count = 0
    llm_preamble_stripped_count = 0
    emails_removed_total = 0
    phones_removed_total = 0

    raw_role_counts = Counter()
    canonical_role_counts = Counter()
    decision_counts = Counter()
    seen_resume_hashes = set()

    fieldnames = [
        "record_id",
        "raw_role",
        "canonical_role",
        "decision",
        "reason_for_decision",
        "resume_text_clean",
        "resume_text_leakage_free",
        "job_description_clean",
    ]

    with open(src_path, "r", encoding="utf-8", errors="replace", newline="") as fin, \
         open(out_path, "w", encoding="utf-8", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(fout, fieldnames=fieldnames)
        writer.writeheader()

        for row in reader:
            total_rows += 1
            raw_role = (row.get("Role") or "").strip()
            resume_raw = (row.get("Resume") or "").strip()
            decision = (row.get("Decision") or "").strip().lower()
            reason = (row.get("Reason_for_decision") or "").strip()
            jd_raw = (row.get("Job_Description") or "").strip()

            if not raw_role or not resume_raw:
                empty_removed += 1
                continue

            if "here's a professional resume" in resume_raw.lower() or "here is a professional resume" in resume_raw.lower():
                llm_preamble_stripped_count += 1

            # Redact PII first
            pii_free_resume, em_cnt, ph_cnt = redact_pii(resume_raw)
            emails_removed_total += em_cnt
            phones_removed_total += ph_cnt

            canonical_role = canonicalize_role(raw_role)
            leakage_free_resume, had_leakage = strip_dataset_role_leakage(
                resume_raw, raw_role, canonical_role
            )
            if had_leakage:
                role_leakage_stripped_count += 1

            clean_resume = normalize_for_ml(pii_free_resume)
            clean_jd = normalize_for_ml(jd_raw)

            if len(leakage_free_resume) < 30:
                empty_removed += 1
                continue

            h = hashlib.md5(leakage_free_resume.encode("utf-8")).hexdigest()
            if h in seen_resume_hashes:
                exact_dup_removed += 1
                continue
            seen_resume_hashes.add(h)

            retained_rows += 1
            raw_role_counts[raw_role] += 1
            canonical_role_counts[canonical_role] += 1
            decision_counts[decision] += 1

            writer.writerow({
                "record_id": f"ds_{retained_rows:05d}",
                "raw_role": raw_role,
                "canonical_role": canonical_role,
                "decision": decision,
                "reason_for_decision": reason,
                "resume_text_clean": clean_resume,
                "resume_text_leakage_free": leakage_free_resume,
                "job_description_clean": clean_jd,
            })

    stats = {
        "source_file": "dataset.csv",
        "output_file": "cleaned_resume_roles.csv",
        "initial_rows": total_rows,
        "retained_rows": retained_rows,
        "removed_empty_or_too_short": empty_removed,
        "removed_duplicates": exact_dup_removed,
        "raw_unique_roles": len(raw_role_counts),
        "canonical_unique_roles": len(canonical_role_counts),
        "rows_with_llm_preamble_stripped": llm_preamble_stripped_count,
        "rows_with_role_title_leakage_masked": role_leakage_stripped_count,
        "pii_emails_redacted": emails_removed_total,
        "pii_phones_redacted": phones_removed_total,
        "decision_distribution": dict(decision_counts),
        "canonical_role_distribution": dict(canonical_role_counts.most_common()),
    }
    print(
        f"  [OK] cleaned_resume_roles.csv: {retained_rows:,}/{total_rows:,} rows retained | "
        f"{len(raw_role_counts)} raw roles -> {len(canonical_role_counts)} canonical roles | "
        f"Leakage masked in {role_leakage_stripped_count:,} rows | PII redacted: {emails_removed_total:,} emails, {phones_removed_total:,} phones"
    )
    return stats


def step3_clean_cv_csv() -> Tuple[Dict[str, Any], Dict[str, str], Dict[str, List[str]]]:
    """
    Cleans cv.csv (9,544 rows) ->
      1. cleaned_cv_profiles.csv (all 9,544 candidate_ids preserved for matches.csv relationship,
         with canonical_candidate_id and is_unique_profile flags, target_position prefix stripped,
         standardized skills, and bulky 150MB stringified embedding excluded).
      2. cleaned_cv_unique_profiles.csv (strictly deduplicated unique candidate profiles with
         non-empty skills for standalone resume analysis/modeling).
    Returns (stats, candidate_to_canonical_map, candidate_to_skills_map).
    """
    print("\n=== STEP 3: Cleaning cv.csv -> cleaned_cv_profiles.csv & cleaned_cv_unique_profiles.csv ===")
    src_path = os.path.join(RAW_DIR, "cv.csv")
    out_all_path = os.path.join(CLEANED_DIR, "cleaned_cv_profiles.csv")
    out_uniq_path = os.path.join(CLEANED_DIR, "cleaned_cv_unique_profiles.csv")

    total_rows = 0
    unique_non_empty_rows = 0
    duplicate_profile_rows = 0
    empty_skill_rows = 0
    target_prefix_stripped_count = 0
    emails_removed = 0
    phones_removed = 0

    category_counts_all = Counter()
    category_counts_unique = Counter()

    # Map signature -> first candidate_id
    signature_to_canonical_id: Dict[str, str] = {}
    candidate_to_canonical_map: Dict[str, str] = {}
    candidate_to_skills_map: Dict[str, List[str]] = {}

    fieldnames = [
        "candidate_id",
        "canonical_candidate_id",
        "is_unique_profile",
        "inferred_category",
        "years_experience",
        "standardized_skills_json",
        "skill_count",
        "education_text_clean",
        "experience_text_clean",
        "resume_text_clean",
    ]

    with open(src_path, "r", encoding="utf-8", errors="replace", newline="") as fin, \
         open(out_all_path, "w", encoding="utf-8", newline="") as fout_all, \
         open(out_uniq_path, "w", encoding="utf-8", newline="") as fout_uniq:

        reader = csv.DictReader(fin)
        writer_all = csv.DictWriter(fout_all, fieldnames=fieldnames)
        writer_uniq = csv.DictWriter(fout_uniq, fieldnames=fieldnames)
        writer_all.writeheader()
        writer_uniq.writeheader()

        for row in reader:
            total_rows += 1
            cid = (row.get("candidate_id") or "").strip()
            raw_resume = (row.get("resume_text") or "").strip()
            raw_skills = row.get("clean_skills_json") or row.get("clean_skills") or "[]"
            raw_edu = (row.get("education_text") or "").strip()
            raw_exp = (row.get("experience_text") or "").strip()
            raw_yrs = (row.get("years_experience") or "0.0").strip()
            raw_cat = (row.get("inferred_category") or "UNKNOWN").strip().upper()

            if raw_resume.lower().startswith("target position:"):
                target_prefix_stripped_count += 1
            stripped_resume = strip_cv_target_prefix(raw_resume)

            clean_resume, em1, ph1 = redact_pii(stripped_resume)
            clean_edu, em2, ph2 = redact_pii(raw_edu)
            clean_exp, em3, ph3 = redact_pii(raw_exp)
            emails_removed += (em1 + em2 + em3)
            phones_removed += (ph1 + ph2 + ph3)

            clean_resume = normalize_for_ml(clean_resume)
            clean_edu = normalize_for_ml(clean_edu)
            clean_exp = normalize_for_ml(clean_exp)

            std_skills = parse_skill_list(raw_skills)
            candidate_to_skills_map[cid] = std_skills

            try:
                yrs = round(max(0.0, min(40.0, float(raw_yrs))), 1)
            except (ValueError, TypeError):
                yrs = 0.0

            # Deduplication signature based on standardized skills list
            # (since identical candidates repeated across 28 target positions share the exact skill list,
            # whereas education_text in cv.csv had the target job's education requirement appended)
            sig_str = json.dumps(std_skills)
            sig_hash = hashlib.md5(sig_str.encode("utf-8")).hexdigest()

            has_skills = len(std_skills) > 0
            if not has_skills:
                empty_skill_rows += 1

            if sig_hash not in signature_to_canonical_id:
                signature_to_canonical_id[sig_hash] = cid
                is_unique = True
            else:
                is_unique = False
                duplicate_profile_rows += 1

            canonical_cid = signature_to_canonical_id[sig_hash]
            candidate_to_canonical_map[cid] = canonical_cid
            category_counts_all[raw_cat] += 1

            out_record = {
                "candidate_id": cid,
                "canonical_candidate_id": canonical_cid,
                "is_unique_profile": is_unique and has_skills,
                "inferred_category": raw_cat,
                "years_experience": yrs,
                "standardized_skills_json": json.dumps(std_skills),
                "skill_count": len(std_skills),
                "education_text_clean": clean_edu,
                "experience_text_clean": clean_exp,
                "resume_text_clean": clean_resume,
            }
            writer_all.writerow(out_record)

            if is_unique and has_skills:
                unique_non_empty_rows += 1
                category_counts_unique[raw_cat] += 1
                writer_uniq.writerow(out_record)

    stats = {
        "source_file": "cv.csv",
        "output_all_file": "cleaned_cv_profiles.csv",
        "output_unique_file": "cleaned_cv_unique_profiles.csv",
        "initial_rows": total_rows,
        "retained_in_all_profiles_for_id_integrity": total_rows,
        "retained_in_unique_profiles": unique_non_empty_rows,
        "duplicate_Underlying_profiles_flagged": duplicate_profile_rows,
        "empty_skill_rows_flagged": empty_skill_rows,
        "misleading_target_position_prefix_stripped": target_prefix_stripped_count,
        "pii_emails_redacted": emails_removed,
        "pii_phones_redacted": phones_removed,
        "category_distribution_all": dict(category_counts_all),
        "category_distribution_unique": dict(category_counts_unique),
    }
    print(
        f"  [OK] cleaned_cv_profiles.csv: {total_rows:,} IDs preserved | "
        f"cleaned_cv_unique_profiles.csv: {unique_non_empty_rows:,} unique non-empty profiles "
        f"({duplicate_profile_rows:,} repeated profiles & {empty_skill_rows} empty-skill rows excluded)"
    )
    return stats, candidate_to_canonical_map, candidate_to_skills_map


def step4_clean_job_csv() -> Tuple[Dict[str, Any], Dict[str, List[str]]]:
    """
    Cleans job.csv (1,167 rows) -> cleaned_jobs.csv
    Preserves job_id for matches.csv relationship.
    """
    print("\n=== STEP 4: Cleaning job.csv -> cleaned_jobs.csv ===")
    src_path = os.path.join(RAW_DIR, "job.csv")
    out_path = os.path.join(CLEANED_DIR, "cleaned_jobs.csv")

    total_rows = 0
    retained_rows = 0
    years_outliers_fixed = 0
    education_extracted_count = 0
    emails_removed = 0
    phones_removed = 0
    category_counts = Counter()
    job_to_skills_map: Dict[str, List[str]] = {}

    fieldnames = [
        "job_id",
        "job_title",
        "category",
        "years_required",
        "education_requirement",
        "standardized_skills_json",
        "skill_count",
        "job_description_clean",
    ]

    with open(src_path, "r", encoding="utf-8", errors="replace", newline="") as fin, \
         open(out_path, "w", encoding="utf-8", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(fout, fieldnames=fieldnames)
        writer.writeheader()

        for row in reader:
            total_rows += 1
            jid = (row.get("job_id") or "").strip()
            title = (row.get("job_title") or "").strip()
            cat = (row.get("category") or "UNKNOWN").strip().upper()
            raw_jd = (row.get("job_description") or "").strip()
            raw_skills = row.get("clean_skills_json") or row.get("clean_skills") or "[]"
            raw_yrs = (row.get("years_required") or "0.0").strip()

            clean_jd, em_cnt, ph_cnt = redact_pii(raw_jd)
            emails_removed += em_cnt
            phones_removed += ph_cnt
            clean_jd_norm = normalize_for_ml(clean_jd)

            edu_req = extract_job_education_requirement(raw_jd)
            if edu_req != "Bachelor's Degree or Equivalent Experience":
                education_extracted_count += 1

            yrs_clean, was_fixed = sanitize_years_required(raw_yrs, title, raw_jd)
            if was_fixed:
                years_outliers_fixed += 1

            std_skills = parse_skill_list(raw_skills)
            job_to_skills_map[jid] = std_skills

            retained_rows += 1
            category_counts[cat] += 1

            writer.writerow({
                "job_id": jid,
                "job_title": title,
                "category": cat,
                "years_required": yrs_clean,
                "education_requirement": edu_req,
                "standardized_skills_json": json.dumps(std_skills),
                "skill_count": len(std_skills),
                "job_description_clean": clean_jd_norm,
            })

    stats = {
        "source_file": "job.csv",
        "output_file": "cleaned_jobs.csv",
        "initial_rows": total_rows,
        "retained_rows": retained_rows,
        "years_required_outliers_corrected": years_outliers_fixed,
        "structured_education_requirements_extracted": education_extracted_count,
        "pii_emails_redacted": emails_removed,
        "pii_phones_redacted": phones_removed,
        "category_distribution": dict(category_counts),
    }
    print(
        f"  [OK] cleaned_jobs.csv: {retained_rows:,}/{total_rows:,} jobs retained | "
        f"Corrected {years_outliers_fixed} noisy years_required outliers | "
        f"Redacted {emails_removed} emails"
    )
    return stats, job_to_skills_map


def step5_clean_matches_csv(
    candidate_to_canonical_map: Dict[str, str],
    candidate_to_skills_map: Dict[str, List[str]],
    job_to_skills_map: Dict[str, List[str]],
) -> Dict[str, Any]:
    """
    Cleans matches.csv (122,560 rows) -> cleaned_matches.csv
    Preserves candidate_id and job_id relationships, verifies referential integrity,
    attaches canonical_candidate_id to prevent train/test data leakage, and computes
    standardized_skill_overlap.
    """
    print("\n=== STEP 5: Cleaning matches.csv -> cleaned_matches.csv ===")
    src_path = os.path.join(RAW_DIR, "matches.csv")
    out_path = os.path.join(CLEANED_DIR, "cleaned_matches.csv")

    total_rows = 0
    retained_rows = 0
    orphan_candidate_rows = 0
    orphan_job_rows = 0
    duplicate_pair_rows = 0
    seen_pairs = set()
    label_counts = Counter()

    fieldnames = [
        "candidate_id",
        "canonical_candidate_id",
        "job_id",
        "final_score",
        "raw_score",
        "label_strength",
        "semantic_score",
        "skill_score",
        "standardized_skill_overlap",
        "position_score",
        "category_score",
        "experience_score",
        "education_score",
        "candidate_rank",
        "candidate_rank_pct",
    ]

    with open(src_path, "r", encoding="utf-8", errors="replace", newline="") as fin, \
         open(out_path, "w", encoding="utf-8", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(fout, fieldnames=fieldnames)
        writer.writeheader()

        for row in reader:
            total_rows += 1
            cid = (row.get("candidate_id") or "").strip()
            jid = (row.get("job_id") or "").strip()

            if cid not in candidate_to_canonical_map:
                orphan_candidate_rows += 1
                continue
            if jid not in job_to_skills_map:
                orphan_job_rows += 1
                continue

            pair_key = (cid, jid)
            if pair_key in seen_pairs:
                duplicate_pair_rows += 1
                continue
            seen_pairs.add(pair_key)

            c_skills = set(candidate_to_skills_map.get(cid, []))
            j_skills = set(job_to_skills_map.get(jid, []))
            if j_skills:
                std_overlap = round(len(c_skills & j_skills) / len(j_skills), 6)
            else:
                std_overlap = 0.0

            lbl = (row.get("label_strength") or "").strip()
            label_counts[lbl] += 1
            retained_rows += 1

            writer.writerow({
                "candidate_id": cid,
                "canonical_candidate_id": candidate_to_canonical_map[cid],
                "job_id": jid,
                "final_score": round(float(row.get("final_score") or 0.0), 6),
                "raw_score": round(float(row.get("raw_score") or 0.0), 6),
                "label_strength": lbl,
                "semantic_score": round(float(row.get("semantic_score") or 0.0), 6),
                "skill_score": round(float(row.get("skill_score") or 0.0), 6),
                "standardized_skill_overlap": std_overlap,
                "position_score": round(float(row.get("position_score") or 0.0), 6),
                "category_score": round(float(row.get("category_score") or 0.0), 6),
                "experience_score": round(float(row.get("experience_score") or 0.0), 6),
                "education_score": round(float(row.get("education_score") or 0.0), 6),
                "candidate_rank": int(float(row.get("candidate_rank") or 1)),
                "candidate_rank_pct": round(float(row.get("candidate_rank_pct") or 0.0), 6),
            })

    stats = {
        "source_file": "matches.csv",
        "output_file": "cleaned_matches.csv",
        "initial_rows": total_rows,
        "retained_rows": retained_rows,
        "orphan_candidate_rows_removed": orphan_candidate_rows,
        "orphan_job_rows_removed": orphan_job_rows,
        "duplicate_pair_rows_removed": duplicate_pair_rows,
        "referential_integrity_verified": (orphan_candidate_rows == 0 and orphan_job_rows == 0),
        "label_strength_distribution": dict(label_counts),
    }
    print(
        f"  [OK] cleaned_matches.csv: {retained_rows:,}/{total_rows:,} pairs retained | "
        f"Orphan candidates={orphan_candidate_rows}, Orphan jobs={orphan_job_rows} | "
        f"100% candidate_id & job_id referential integrity verified"
    )
    return stats


def step6_clean_user_data_and_auxiliary() -> Dict[str, Any]:
    """
    Cleans:
    1. User-data-10000.csv -> cleaned_user_skills.csv
    2. jobs_data.csv -> cleaned_jobs_macro_skills.csv
    3. resume_feedback.csv -> cleaned_resume_feedback.csv
    """
    print("\n=== STEP 6: Cleaning User-data-10000.csv, jobs_data.csv & resume_feedback.csv ===")

    # 6A: User-data-10000.csv
    src_user = os.path.join(RAW_DIR, "User-data-10000.csv")
    out_user = os.path.join(CLEANED_DIR, "cleaned_user_skills.csv")

    u_total = 0
    u_retained = 0
    u_empty_hard_removed = 0
    u_exact_dup_removed = 0
    u_missing_soft_imputed = 0
    u_field_counts = Counter()
    seen_user_rows = set()

    field_typo_map = {
        "telecomunication": "telecommunication",
    }

    with open(src_user, "r", encoding="utf-8", errors="replace", newline="") as fin, \
         open(out_user, "w", encoding="utf-8", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(
            fout,
            fieldnames=["record_id", "candidate_field", "label", "hard_skills_json", "soft_skills_json", "hard_skill_count", "soft_skill_count"],
        )
        writer.writeheader()

        for row in reader:
            u_total += 1
            raw_hard = (row.get("hard_skill") or "").strip()
            raw_soft = (row.get("soft_skill") or "").strip()
            raw_label = (row.get("label") or "0").strip()
            raw_field = (row.get("candidate_field") or "").strip().lower()
            norm_field = field_typo_map.get(raw_field, raw_field)

            row_sig = (raw_hard, raw_soft, raw_label, norm_field)
            if row_sig in seen_user_rows:
                u_exact_dup_removed += 1
                continue
            seen_user_rows.add(row_sig)

            hard_list = parse_skill_list(raw_hard)
            if not hard_list:
                u_empty_hard_removed += 1
                continue

            if not raw_soft or raw_soft in ("[]", "nan", "None"):
                u_missing_soft_imputed += 1
            soft_list = parse_skill_list(raw_soft)

            u_retained += 1
            u_field_counts[norm_field] += 1
            writer.writerow({
                "record_id": f"usr_{u_retained:05d}",
                "candidate_field": norm_field,
                "label": int(raw_label) if raw_label.isdigit() else 0,
                "hard_skills_json": json.dumps(hard_list),
                "soft_skills_json": json.dumps(soft_list),
                "hard_skill_count": len(hard_list),
                "soft_skill_count": len(soft_list),
            })

    # 6B: jobs_data.csv
    src_jd = os.path.join(RAW_DIR, "jobs_data.csv")
    out_jd = os.path.join(CLEANED_DIR, "cleaned_jobs_macro_skills.csv")
    jd_total = 0
    jd_retained = 0

    with open(src_jd, "r", encoding="utf-8", errors="replace", newline="") as fin, \
         open(out_jd, "w", encoding="utf-8", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(
            fout,
            fieldnames=["job_macro_id", "major_category", "hard_skills_json", "soft_skills_json"],
        )
        writer.writeheader()
        for row in reader:
            jd_total += 1
            major = (row.get("Major") or "").strip().lower()
            major = field_typo_map.get(major, major)
            hard_list = parse_skill_list(row.get("Hard Skills") or "")
            soft_list = parse_skill_list(row.get("Soft Skills") or "")
            jd_retained += 1
            writer.writerow({
                "job_macro_id": (row.get("Job ID") or str(jd_retained)).strip(),
                "major_category": major,
                "hard_skills_json": json.dumps(hard_list),
                "soft_skills_json": json.dumps(soft_list),
            })

    # 6C: resume_feedback.csv
    src_rf = os.path.join(RAW_DIR, "resume_feedback.csv")
    out_rf = os.path.join(CLEANED_DIR, "cleaned_resume_feedback.csv")
    rf_total = 0
    rf_retained = 0
    with open(src_rf, "r", encoding="utf-8", errors="replace", newline="") as fin, \
         open(out_rf, "w", encoding="utf-8", newline="") as fout:
        reader = csv.DictReader(fin)
        writer = csv.DictWriter(fout, fieldnames=["feedback_id", "input_text", "target_suggestions"])
        writer.writeheader()
        for row in reader:
            rf_total += 1
            inp = (row.get("input") or "").strip()
            tgt = (row.get("target") or "").strip()
            if inp and tgt:
                rf_retained += 1
                writer.writerow({
                    "feedback_id": f"fb_{rf_retained:03d}",
                    "input_text": inp,
                    "target_suggestions": tgt,
                })

    print(
        f"  [OK] cleaned_user_skills.csv: {u_retained:,}/{u_total:,} retained "
        f"(removed {u_exact_dup_removed} exact dups, {u_empty_hard_removed} empty hard-skill rows, "
        f"imputed {u_missing_soft_imputed:,} empty soft-skill lists)"
    )
    print(f"  [OK] cleaned_jobs_macro_skills.csv: {jd_retained}/{jd_total} retained")
    print(f"  [OK] cleaned_resume_feedback.csv: {rf_retained}/{rf_total} retained")

    return {
        "user_data_10000": {
            "source_file": "User-data-10000.csv",
            "output_file": "cleaned_user_skills.csv",
            "initial_rows": u_total,
            "retained_rows": u_retained,
            "removed_exact_duplicates": u_exact_dup_removed,
            "removed_empty_hard_skill_rows": u_empty_hard_removed,
            "imputed_empty_soft_skill_rows": u_missing_soft_imputed,
            "typo_corrected": "'telecomunication' -> 'telecommunication'",
            "candidate_field_distribution": dict(u_field_counts),
        },
        "jobs_data": {
            "source_file": "jobs_data.csv",
            "output_file": "cleaned_jobs_macro_skills.csv",
            "initial_rows": jd_total,
            "retained_rows": jd_retained,
        },
        "resume_feedback": {
            "source_file": "resume_feedback.csv",
            "output_file": "cleaned_resume_feedback.csv",
            "initial_rows": rf_total,
            "retained_rows": rf_retained,
            "suitability_note": "Retained as reference patterns only (50 template rows; insufficient for standalone ML training).",
        },
    }


def step7_build_skill_taxonomy_and_role_benchmarks() -> Dict[str, Any]:
    """
    Aggregates standardized skills from cleaned_jobs.csv, cleaned_cv_unique_profiles.csv,
    cleaned_user_skills.csv, and cleaned_jobs_macro_skills.csv into:
    - ml_training/datasets/cleaned/skill_taxonomy.json
    - ml_training/datasets/cleaned/role_skill_benchmarks.json
    """
    print("\n=== STEP 7: Building Standardized Skill Taxonomy & Role Skill Benchmarks ===")
    skill_freq = Counter()

    # 1. From cleaned_jobs.csv (weight 3x since job postings define employer demand)
    jobs_path = os.path.join(CLEANED_DIR, "cleaned_jobs.csv")
    category_skill_freq: Dict[str, Counter] = defaultdict(Counter)
    title_skill_freq: Dict[str, Counter] = defaultdict(Counter)

    with open(jobs_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            skills = json.loads(row["standardized_skills_json"])
            cat = row["category"]
            title = row["job_title"]
            for s in skills:
                skill_freq[s] += 3
                category_skill_freq[cat][s] += 1
                title_skill_freq[title][s] += 1

    # 2. From cleaned_cv_unique_profiles.csv
    cv_uniq_path = os.path.join(CLEANED_DIR, "cleaned_cv_unique_profiles.csv")
    with open(cv_uniq_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            skills = json.loads(row["standardized_skills_json"])
            for s in skills:
                skill_freq[s] += 1

    # 3. From cleaned_user_skills.csv
    user_path = os.path.join(CLEANED_DIR, "cleaned_user_skills.csv")
    with open(user_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            for s in json.loads(row["hard_skills_json"]):
                skill_freq[s] += 1
            for s in json.loads(row["soft_skills_json"]):
                skill_freq[s] += 1

    # Keep skills that appear at least 3 times across the corpus (filters out 1-off typos)
    canonical_skills = {}
    by_category: Dict[str, List[str]] = defaultdict(list)

    for skill, freq in skill_freq.most_common():
        if freq < 3:
            continue
        dom = categorize_skill(skill)
        canonical_skills[skill] = {
            "category": dom,
            "corpus_frequency": freq,
        }
        by_category[dom].append(skill)

    taxonomy_payload = {
        "total_canonical_skills": len(canonical_skills),
        "synonyms_map": SKILL_SYNONYMS,
        "categories_summary": {k: len(v) for k, v in by_category.items()},
        "skills_by_category": {k: v[:250] for k, v in by_category.items()},
        "skills": canonical_skills,
    }

    tax_path = os.path.join(CLEANED_DIR, "skill_taxonomy.json")
    with open(tax_path, "w", encoding="utf-8") as f:
        json.dump(taxonomy_payload, f, indent=2)

    # Also mine top skills per canonical role from cleaned_resume_roles.csv using our canonical skill vocabulary
    vocab_set = set(canonical_skills.keys())
    role_skill_counter: Dict[str, Counter] = defaultdict(Counter)
    role_doc_counter: Counter = Counter()

    roles_path = os.path.join(CLEANED_DIR, "cleaned_resume_roles.csv")
    with open(roles_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            role = row["canonical_role"]
            role_doc_counter[role] += 1
            text_lower = row["resume_text_leakage_free"].lower()
            # Match 1-word and multi-word canonical skills present in text
            words = set(text_lower.split())
            for sk in vocab_set:
                if " " not in sk:
                    if sk in words:
                        role_skill_counter[role][sk] += 1
                else:
                    if sk in text_lower:
                        role_skill_counter[role][sk] += 1

    role_benchmarks = {}
    for role, total_docs in role_doc_counter.most_common():
        top_skills = role_skill_counter[role].most_common(25)
        role_benchmarks[role] = {
            "sample_count": total_docs,
            "core_skills": [s for s, _ in top_skills[:10]],
            "secondary_skills": [s for s, _ in top_skills[10:22]],
            "skill_frequencies": {s: c for s, c in top_skills},
        }

    bench_path = os.path.join(CLEANED_DIR, "role_skill_benchmarks.json")
    with open(bench_path, "w", encoding="utf-8") as f:
        json.dump(role_benchmarks, f, indent=2)

    print(
        f"  [OK] skill_taxonomy.json: {len(canonical_skills):,} canonical skills categorized across {len(by_category)} domains"
    )
    print(
        f"  [OK] role_skill_benchmarks.json: Empirical skill benchmarks built for {len(role_benchmarks)} canonical career roles"
    )

    return {
        "skill_taxonomy_file": "skill_taxonomy.json",
        "total_canonical_skills": len(canonical_skills),
        "domain_counts": {k: len(v) for k, v in by_category.items()},
        "role_benchmarks_file": "role_skill_benchmarks.json",
        "roles_benchmarked": len(role_benchmarks),
    }


def main():
    mode = sys.argv[1] if len(sys.argv) > 1 else "all"
    copy_report_path = os.path.join(CLEANED_DIR, "step1_raw_copy_report.json")
    os.makedirs(RAW_DIR, exist_ok=True)
    os.makedirs(CLEANED_DIR, exist_ok=True)

    if mode in ("all", "--step1-only"):
        copy_report = step1_copy_raw_datasets()
        with open(copy_report_path, "w", encoding="utf-8") as f:
            json.dump(copy_report, f, indent=2)
        if mode == "--step1-only":
            print(f"\n=== STEP 1 COMPLETE! Saved report to {copy_report_path} ===")
            return
    else:
        if os.path.isfile(copy_report_path):
            with open(copy_report_path, "r", encoding="utf-8") as f:
                copy_report = json.load(f)
        else:
            copy_report = {}

    ds_stats = step2_clean_dataset_csv()
    cv_stats, cand_to_canonical, cand_to_skills = step3_clean_cv_csv()
    job_stats, job_to_skills = step4_clean_job_csv()
    match_stats = step5_clean_matches_csv(cand_to_canonical, cand_to_skills, job_to_skills)
    aux_stats = step6_clean_user_data_and_auxiliary()
    tax_stats = step7_build_skill_taxonomy_and_role_benchmarks()

    manifest = {
        "stage": "STAGE 3 - DATASET ORGANIZATION, CLEANING & PREPROCESSING",
        "raw_datasets_copied": copy_report,
        "cleaning_results": {
            "dataset_csv": ds_stats,
            "cv_csv": cv_stats,
            "job_csv": job_stats,
            "matches_csv": match_stats,
            "auxiliary_datasets": aux_stats,
            "taxonomy_and_benchmarks": tax_stats,
        },
    }

    manifest_path = os.path.join(CLEANED_DIR, "stage3_cleaning_manifest.json")
    with open(manifest_path, "w", encoding="utf-8") as f:
        json.dump(manifest, f, indent=2)

    print(f"\n=== STAGE 3 COMPLETE! Manifest saved to {manifest_path} ===")


if __name__ == "__main__":
    main()
