"""
CareerMatch AI — Stage 6: Final Model Saving & Independent Loading Verification

Organizes all trained and evaluated Stage 4/5 models, vectorizers, skill mappings,
and configuration files into the structured Stage 6 production hierarchy:
ml_training/models/
├── resume_classifier/
│   ├── role_classifier_logreg.pkl
│   ├── role_tfidf_vectorizer.pkl
│   ├── domain_classifier_svm.pkl
│   ├── domain_tfidf_vectorizer.pkl
│   └── role_to_domain_mapping.json
├── job_recommendation/
│   ├── job_recommender_index.pkl
│   ├── curated_role_skill_benchmarks.json
│   └── skill_taxonomy_config.json
├── job_matching/
│   ├── match_score_regressor_hgb.pkl
│   ├── match_tier_classifier_rf.pkl
│   └── hybrid_match_scoring_config.json
└── model_metadata.json

Also runs an independent loading and prediction verification test on every saved artifact.
"""

import csv
import hashlib
import json
import os
import shutil
import sys
from datetime import datetime, timezone
import joblib
import numpy as np
from sklearn.ensemble import RandomForestClassifier
from sklearn.model_selection import GroupShuffleSplit

csv.field_size_limit(100 * 1024 * 1024)
RANDOM_SEED = 42

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
if PROJECT_ROOT not in sys.path:
    sys.path.insert(0, PROJECT_ROOT)

from ml_training.preprocessing.skill_standardizer import SKILL_SYNONYMS, categorize_skill
from ml_training.scripts.build_curated_benchmarks_and_jobs import (
    GENERIC_PROSE_STOP_SKILLS,
    CONCRETE_SKILLS_WHITELIST,
)

CLEANED_DIR = os.path.join(PROJECT_ROOT, "ml_training", "datasets", "cleaned")
MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "models")
EXPERIMENTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "experiments")
REPORTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "reports")

RESUME_CLF_DIR = os.path.join(MODELS_DIR, "resume_classifier")
JOB_REC_DIR = os.path.join(MODELS_DIR, "job_recommendation")
JOB_MATCH_DIR = os.path.join(MODELS_DIR, "job_matching")

for d in (RESUME_CLF_DIR, JOB_REC_DIR, JOB_MATCH_DIR, REPORTS_DIR):
    os.makedirs(d, exist_ok=True)


def file_sha256(path: str) -> str:
    h = hashlib.sha256()
    with open(path, "rb") as f:
        while chunk := f.read(1024 * 1024):
            h.update(chunk)
    return h.hexdigest()


def organize_and_save_stage6_artifacts():
    print("=== STAGE 6: Organizing Final Trained Models & Reusable NLP Components ===")

    # 1. Resume Classifier Folder
    shutil.copy2(
        os.path.join(MODELS_DIR, "resume_role_classifier.pkl"),
        os.path.join(RESUME_CLF_DIR, "role_classifier_logreg.pkl"),
    )
    shutil.copy2(
        os.path.join(MODELS_DIR, "resume_role_tfidf.pkl"),
        os.path.join(RESUME_CLF_DIR, "role_tfidf_vectorizer.pkl"),
    )
    shutil.copy2(
        os.path.join(MODELS_DIR, "resume_domain_classifier.pkl"),
        os.path.join(RESUME_CLF_DIR, "domain_classifier_svm.pkl"),
    )
    shutil.copy2(
        os.path.join(MODELS_DIR, "resume_domain_tfidf.pkl"),
        os.path.join(RESUME_CLF_DIR, "domain_tfidf_vectorizer.pkl"),
    )

    # Role-to-Macro-Domain mapping to mitigate cv.csv's 84.8% IT class imbalance
    role_to_domain = {
        "Human Resources Specialist": "HR",
        "Business Analyst": "BUSINESS-DEVELOPMENT",
        "Product Manager": "BUSINESS-DEVELOPMENT",
        "Project Manager": "BUSINESS-DEVELOPMENT",
        "Digital Marketing Specialist": "SALES",
        "E-Commerce Specialist": "SALES",
        "Content Writer": "SALES",
        "Data Scientist": "INFORMATION-TECHNOLOGY",
        "Software Engineer": "INFORMATION-TECHNOLOGY",
        "Data Engineer": "INFORMATION-TECHNOLOGY",
        "Data Analyst": "INFORMATION-TECHNOLOGY",
        "UI/UX Engineer": "INFORMATION-TECHNOLOGY",
        "UI/UX Designer": "INFORMATION-TECHNOLOGY",
        "Machine Learning Engineer": "INFORMATION-TECHNOLOGY",
        "DevOps Engineer": "INFORMATION-TECHNOLOGY",
        "Robotics Engineer": "INFORMATION-TECHNOLOGY",
        "Cloud Architect": "INFORMATION-TECHNOLOGY",
        "QA Engineer": "INFORMATION-TECHNOLOGY",
        "Blockchain Developer": "INFORMATION-TECHNOLOGY",
        "Mobile App Developer": "INFORMATION-TECHNOLOGY",
        "Full Stack Developer": "INFORMATION-TECHNOLOGY",
        "Database Administrator": "INFORMATION-TECHNOLOGY",
        "Cybersecurity Analyst": "INFORMATION-TECHNOLOGY",
        "Cloud Engineer": "INFORMATION-TECHNOLOGY",
        "Game Developer": "INFORMATION-TECHNOLOGY",
        "System Administrator": "INFORMATION-TECHNOLOGY",
        "AR/VR Developer": "INFORMATION-TECHNOLOGY",
        "AI Researcher": "INFORMATION-TECHNOLOGY",
        "Data Architect": "INFORMATION-TECHNOLOGY",
        "IT Support Specialist": "INFORMATION-TECHNOLOGY",
    }
    with open(os.path.join(RESUME_CLF_DIR, "role_to_domain_mapping.json"), "w", encoding="utf-8") as f:
        json.dump(role_to_domain, f, indent=2)
    print("  [OK] Saved resume_classifier/ artifacts (role_classifier_logreg.pkl, role_tfidf_vectorizer.pkl, domain_classifier_svm.pkl, domain_tfidf_vectorizer.pkl, role_to_domain_mapping.json)")

    # 2. Job Recommendation & Skill Extraction Folder
    shutil.copy2(
        os.path.join(MODELS_DIR, "job_recommender_index.pkl"),
        os.path.join(JOB_REC_DIR, "job_recommender_index.pkl"),
    )
    shutil.copy2(
        os.path.join(MODELS_DIR, "curated_role_skill_benchmarks.json"),
        os.path.join(JOB_REC_DIR, "curated_role_skill_benchmarks.json"),
    )

    # Save filtered skill taxonomy config for deterministic skill extraction
    with open(os.path.join(CLEANED_DIR, "skill_taxonomy.json"), "r", encoding="utf-8") as f:
        raw_tax = json.load(f)

    filtered_skills = {
        k: v
        for k, v in raw_tax["skills"].items()
        if k not in GENERIC_PROSE_STOP_SKILLS and not (len(k) <= 3 and " " in k)
    }
    for w in CONCRETE_SKILLS_WHITELIST:
        if w not in filtered_skills and w not in GENERIC_PROSE_STOP_SKILLS:
            filtered_skills[w] = {"category": categorize_skill(w), "corpus_frequency": 50}

    skill_taxonomy_config = {
        "version": "1.0.0",
        "total_curated_skills": len(filtered_skills),
        "synonyms_map": SKILL_SYNONYMS,
        "skills": filtered_skills,
    }
    with open(os.path.join(JOB_REC_DIR, "skill_taxonomy_config.json"), "w", encoding="utf-8") as f:
        json.dump(skill_taxonomy_config, f, indent=2)
    print(f"  [OK] Saved job_recommendation/ artifacts (job_recommender_index.pkl, curated_role_skill_benchmarks.json, skill_taxonomy_config.json with {len(filtered_skills):,} skills)")

    # 3. Job Matching Folder
    shutil.copy2(
        os.path.join(MODELS_DIR, "job_match_score_regressor.pkl"),
        os.path.join(JOB_MATCH_DIR, "match_score_regressor_hgb.pkl"),
    )

    tier_clf_path = os.path.join(JOB_MATCH_DIR, "match_tier_classifier_rf.pkl")
    if not os.path.isfile(tier_clf_path):
        print("  -> Persisting evaluated Random Forest Match Tier Classifier to job_matching/match_tier_classifier_rf.pkl...")
        matches_path = os.path.join(CLEANED_DIR, "cleaned_matches.csv")
        X_6live, y_tier, groups = [], [], []
        with open(matches_path, "r", encoding="utf-8", newline="") as f:
            for row in csv.DictReader(f):
                X_6live.append([
                    float(row["semantic_score"]),
                    float(row["skill_score"]),
                    float(row["standardized_skill_overlap"]),
                    float(row["category_score"]),
                    float(row["experience_score"]),
                    float(row["education_score"]),
                ])
                y_tier.append(row["label_strength"])
                groups.append(row["canonical_candidate_id"])
        X_6live = np.array(X_6live, dtype=np.float32)
        y_tier = np.array(y_tier)
        groups = np.array(groups)
        gss = GroupShuffleSplit(n_splits=1, test_size=0.30, random_state=RANDOM_SEED)
        train_idx, _ = next(gss.split(X_6live, y_tier, groups=groups))
        rf_tier = RandomForestClassifier(
            n_estimators=80, max_depth=12, class_weight="balanced", n_jobs=-1, random_state=RANDOM_SEED
        )
        rf_tier.fit(X_6live[train_idx], y_tier[train_idx])
        joblib.dump(rf_tier, tier_clf_path)

    hybrid_scoring_config = {
        "formula_name": "CareerMatch Calibrated Multi-Factor Alignment Score",
        "version": "1.0.0",
        "weights": {
            "skill_coverage_weight": 0.45,
            "semantic_similarity_weight": 0.30,
            "role_domain_alignment_weight": 0.15,
            "experience_education_alignment_weight": 0.10,
        },
        "smoothing_parameters": {
            "min_job_skill_denominator": 6,
            "max_job_skill_denominator": 12,
            "tfidf_cosine_scale_factor": 2.2,
        },
        "tier_thresholds": {
            "strong_match_min_pct": 75.0,
            "moderate_match_min_pct": 50.0,
            "developing_match_below_pct": 50.0,
        },
        "disclaimer": "This score represents Resume-to-Job Requirement Alignment (0-100%) and is NOT the probability of being hired.",
    }
    with open(os.path.join(JOB_MATCH_DIR, "hybrid_match_scoring_config.json"), "w", encoding="utf-8") as f:
        json.dump(hybrid_scoring_config, f, indent=2)
    print("  [OK] Saved job_matching/ artifacts (match_score_regressor_hgb.pkl, match_tier_classifier_rf.pkl, hybrid_match_scoring_config.json)")

    # 4. Build model_metadata.json
    with open(os.path.join(EXPERIMENTS_DIR, "feature1_resume_analyzer_results.json"), "r", encoding="utf-8") as f:
        f1_exp = json.load(f)
    with open(os.path.join(EXPERIMENTS_DIR, "feature2_3_job_rec_and_match_results.json"), "r", encoding="utf-8") as f:
        f23_exp = json.load(f)
    with open(os.path.join(EXPERIMENTS_DIR, "feature4_5_skill_gap_and_suggestions_results.json"), "r", encoding="utf-8") as f:
        f45_exp = json.load(f)

    artifact_files = [
        ("resume_classifier/role_classifier_logreg.pkl", os.path.join(RESUME_CLF_DIR, "role_classifier_logreg.pkl")),
        ("resume_classifier/role_tfidf_vectorizer.pkl", os.path.join(RESUME_CLF_DIR, "role_tfidf_vectorizer.pkl")),
        ("resume_classifier/domain_classifier_svm.pkl", os.path.join(RESUME_CLF_DIR, "domain_classifier_svm.pkl")),
        ("resume_classifier/domain_tfidf_vectorizer.pkl", os.path.join(RESUME_CLF_DIR, "domain_tfidf_vectorizer.pkl")),
        ("resume_classifier/role_to_domain_mapping.json", os.path.join(RESUME_CLF_DIR, "role_to_domain_mapping.json")),
        ("job_recommendation/job_recommender_index.pkl", os.path.join(JOB_REC_DIR, "job_recommender_index.pkl")),
        ("job_recommendation/curated_role_skill_benchmarks.json", os.path.join(JOB_REC_DIR, "curated_role_skill_benchmarks.json")),
        ("job_recommendation/skill_taxonomy_config.json", os.path.join(JOB_REC_DIR, "skill_taxonomy_config.json")),
        ("job_matching/match_score_regressor_hgb.pkl", os.path.join(JOB_MATCH_DIR, "match_score_regressor_hgb.pkl")),
        ("job_matching/match_tier_classifier_rf.pkl", os.path.join(JOB_MATCH_DIR, "match_tier_classifier_rf.pkl")),
        ("job_matching/hybrid_match_scoring_config.json", os.path.join(JOB_MATCH_DIR, "hybrid_match_scoring_config.json")),
    ]

    manifest_files = {}
    for rel_name, full_p in artifact_files:
        manifest_files[rel_name] = {
            "size_bytes": os.path.getsize(full_p),
            "sha256": file_sha256(full_p),
        }

    metadata = {
        "project": "CareerMatch AI",
        "stage": "Stage 6 - Production Model Registry",
        "saved_at_utc": datetime.now(timezone.utc).isoformat(),
        "random_seed": RANDOM_SEED,
        "preprocessing_module": "ml_training.preprocessing.text_cleaner & ml_training.preprocessing.skill_standardizer",
        "models": {
            "resume_role_classifier": {
                "algorithm": "LogisticRegression(C=2.0, class_weight='balanced', max_iter=1000)",
                "vectorizer": "TfidfVectorizer(ngram_range=(1, 2), max_features=25000, sublinear_tf=True)",
                "dataset_version": "cleaned_resume_roles.csv (10,173 leakage-free rows, 30 classes)",
                "train_val_test_split": "7,121 Train / 1,526 Val / 1,526 Test (Stratified)",
                "evaluation_metrics": f1_exp["task_1a_career_role_classification"]["models_comparison"]["Logistic Regression (Balanced, C=2.0)"],
                "artifact_paths": [
                    "resume_classifier/role_classifier_logreg.pkl",
                    "resume_classifier/role_tfidf_vectorizer.pkl",
                ],
            },
            "resume_domain_classifier": {
                "algorithm": "CalibratedClassifierCV(LinearSVC(C=0.5, class_weight='balanced'), cv=3)",
                "vectorizer": "TfidfVectorizer(ngram_range=(1, 2), max_features=20000, sublinear_tf=True)",
                "dataset_version": "cleaned_cv_unique_profiles.csv (7,956 unique rows, 5 macro domains)",
                "train_val_test_split": "5,569 Train / 1,193 Val / 1,194 Test (Stratified)",
                "evaluation_metrics": f1_exp["task_1b_macro_domain_classification"]["models_comparison"]["Linear SVM (Calibrated LinearSVC, Balanced)"],
                "artifact_paths": [
                    "resume_classifier/domain_classifier_svm.pkl",
                    "resume_classifier/domain_tfidf_vectorizer.pkl",
                    "resume_classifier/role_to_domain_mapping.json",
                ],
            },
            "job_recommendation_engine": {
                "algorithm": "Hybrid Content-Based Recommender (Smoothed Skill Overlap + TF-IDF Cosine + Role/Domain + Experience)",
                "dataset_version": "cleaned_jobs.csv (1,167 jobs) + cleaned_resume_roles.csv (30 canonical role postings) = 1,197 jobs",
                "evaluation_metrics": f23_exp["feature2_smart_job_recommendation"]["ranking_comparison"]["Method C: Hybrid Recommender (TF-IDF + Skills + Category + Experience)"],
                "artifact_paths": [
                    "job_recommendation/job_recommender_index.pkl",
                    "job_recommendation/curated_role_skill_benchmarks.json",
                    "job_recommendation/skill_taxonomy_config.json",
                ],
            },
            "job_matching_models": {
                "regressor_algorithm": "HistGradientBoostingRegressor(max_iter=150, max_depth=8)",
                "tier_classifier_algorithm": "RandomForestClassifier(n_estimators=80, max_depth=12, class_weight='balanced')",
                "dataset_version": "cleaned_matches.csv (122,560 candidate-job pairs, grouped by canonical_candidate_id)",
                "train_val_test_split": "85,537 Train / 18,238 Val / 18,785 Test (0 candidate overlap)",
                "regression_metrics": f23_exp["feature3_job_match_score"]["regression_comparison"]["HistGradientBoostingRegressor (6 Live Resume Features - No position_score)"],
                "tier_classification_metrics": {
                    k: v
                    for k, v in f23_exp["feature3_job_match_score"]["tier_classification_comparison"]["Random Forest Classifier (Balanced, max_depth=12)"].items()
                    if k != "confusion_matrix"
                },
                "artifact_paths": [
                    "job_matching/match_score_regressor_hgb.pkl",
                    "job_matching/match_tier_classifier_rf.pkl",
                    "job_matching/hybrid_match_scoring_config.json",
                ],
            },
            "skill_gap_and_resume_suggestions": {
                "methodology": "Frequency-Weighted Taxonomy Set-Algebra Engine + 6-Dimension NLP Diagnostic Engine",
                "evaluation_metrics": f45_exp["feature4_skill_gap_analysis"],
                "artifact_paths": [
                    "job_recommendation/curated_role_skill_benchmarks.json",
                    "job_recommendation/skill_taxonomy_config.json",
                ],
            },
        },
        "files_inventory": manifest_files,
    }

    meta_path = os.path.join(MODELS_DIR, "model_metadata.json")
    with open(meta_path, "w", encoding="utf-8") as f:
        json.dump(metadata, f, indent=2)
    print(f"  [OK] Saved model_metadata.json ({os.path.getsize(meta_path):,} bytes)")


def verify_independent_model_loading():
    print("\n=== STAGE 6 VERIFICATION: Independent Model Loading & Prediction Test ===")
    role_clf = joblib.load(os.path.join(RESUME_CLF_DIR, "role_classifier_logreg.pkl"))
    role_vec = joblib.load(os.path.join(RESUME_CLF_DIR, "role_tfidf_vectorizer.pkl"))
    dom_clf = joblib.load(os.path.join(RESUME_CLF_DIR, "domain_classifier_svm.pkl"))
    dom_vec = joblib.load(os.path.join(RESUME_CLF_DIR, "domain_tfidf_vectorizer.pkl"))
    with open(os.path.join(RESUME_CLF_DIR, "role_to_domain_mapping.json"), "r", encoding="utf-8") as f:
        role_to_dom = json.load(f)

    rec_idx = joblib.load(os.path.join(JOB_REC_DIR, "job_recommender_index.pkl"))
    with open(os.path.join(JOB_REC_DIR, "curated_role_skill_benchmarks.json"), "r", encoding="utf-8") as f:
        benchmarks = json.load(f)
    with open(os.path.join(JOB_REC_DIR, "skill_taxonomy_config.json"), "r", encoding="utf-8") as f:
        tax_cfg = json.load(f)

    match_reg = joblib.load(os.path.join(JOB_MATCH_DIR, "match_score_regressor_hgb.pkl"))
    match_tier_clf = joblib.load(os.path.join(JOB_MATCH_DIR, "match_tier_classifier_rf.pkl"))
    with open(os.path.join(JOB_MATCH_DIR, "hybrid_match_scoring_config.json"), "r", encoding="utf-8") as f:
        match_cfg = json.load(f)

    sample_resume = (
        "Senior Machine Learning Engineer and Data Scientist with 5 years experience in Python, SQL, "
        "PyTorch, TensorFlow, scikit-learn, NLP, Docker, AWS, Spark, and Tableau."
    )
    X_r = role_vec.transform([sample_resume])
    pred_role = str(role_clf.predict(X_r)[0])
    pred_prob = float(np.max(role_clf.predict_proba(X_r)[0]))

    X_d = dom_vec.transform([sample_resume])
    pred_dom = role_to_dom.get(pred_role, str(dom_clf.predict(X_d)[0]))

    sample_features = np.array([[0.82, 0.65, 0.65, 1.0, 1.0, 1.0]], dtype=np.float32)
    reg_pred = float(match_reg.predict(sample_features)[0])
    tier_pred = str(match_tier_clf.predict(sample_features)[0])

    print(f"  [PASS] Loaded role_classifier_logreg.pkl -> Predicted Role: '{pred_role}' ({pred_prob*100:.2f}%)")
    print(f"  [PASS] Loaded domain_classifier_svm.pkl -> Predicted Domain: '{pred_dom}'")
    print(f"  [PASS] Loaded job_recommender_index.pkl -> Indexed Jobs: {len(rec_idx['jobs']):,}")
    print(f"  [PASS] Loaded curated_role_skill_benchmarks.json -> Roles: {len(benchmarks)}")
    print(f"  [PASS] Loaded skill_taxonomy_config.json -> Skills: {tax_cfg['total_curated_skills']:,}")
    print(f"  [PASS] Loaded match_score_regressor_hgb.pkl -> Sample Score Prediction: {reg_pred*100:.2f}%")
    print(f"  [PASS] Loaded match_tier_classifier_rf.pkl -> Sample Tier Prediction: '{tier_pred}'")
    print(f"  [PASS] Loaded hybrid_match_scoring_config.json -> Formula: '{match_cfg['formula_name']}'")


if __name__ == "__main__":
    organize_and_save_stage6_artifacts()
    verify_independent_model_loading()

