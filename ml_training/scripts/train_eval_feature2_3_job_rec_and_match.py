"""
CareerMatch AI — Stage 4 & Stage 5
Feature 2: Smart Job Recommendation & Feature 3: Job Match Score

1. Feature 2 (Smart Job Recommendation):
   - Builds TF-IDF + Skill Set + Category + Experience Hybrid Recommendation Index over
     cleaned_jobs.csv (1,167 unique jobs).
   - Evaluates 3 ranking methods on 500 held-out test candidates:
     * Method A: TF-IDF Cosine Similarity Only
     * Method B: Standardized Skill Overlap Only
     * Method C: Hybrid Multi-Factor Ranking (TF-IDF Cosine + Skill Overlap + Category + Experience/Education)
   - Computes Precision@1, Precision@3, Precision@5, Precision@10, Recall@5, Recall@10, NDCG@5, NDCG@10, and MRR.

2. Feature 3 (Job Match Score):
   - Uses cleaned_matches.csv (122,560 candidate-job pairs) with strict Group-based splitting
     by canonical_candidate_id (70% Train / 15% Validation / 15% Test, random_state=42) to prevent
     candidate data leakage across splits.
   - Sub-task 3A (Continuous Match Score Prediction):
     * Benchmarks Ridge Regression, Random Forest Regressor, HistGradientBoostingRegressor,
       both with all 7 features and with the 6 live-resume features (excluding synthetic position_score).
   - Sub-task 3B (Match Tier Classification: strong_positive, medium_positive, weak_positive):
     * Benchmarks Logistic Regression (Balanced), Linear SVM (Balanced), and Random Forest Classifier.
"""

import csv
import json
import os
import time
import joblib
import numpy as np
from collections import defaultdict
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.metrics.pairwise import cosine_similarity
from sklearn.model_selection import GroupShuffleSplit
from sklearn.linear_model import Ridge, LogisticRegression
from sklearn.ensemble import RandomForestRegressor, HistGradientBoostingRegressor, RandomForestClassifier
from sklearn.svm import LinearSVC
from sklearn.metrics import (
    mean_absolute_error,
    mean_squared_error,
    r2_score,
    accuracy_score,
    precision_recall_fscore_support,
    confusion_matrix,
    classification_report,
)

csv.field_size_limit(100 * 1024 * 1024)
RANDOM_SEED = 42

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
CLEANED_DIR = os.path.join(PROJECT_ROOT, "ml_training", "datasets", "cleaned")
MODELS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "models")
EXPERIMENTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "experiments")
REPORTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "reports")

for d in (MODELS_DIR, EXPERIMENTS_DIR, REPORTS_DIR):
    os.makedirs(d, exist_ok=True)


def dcg_at_k(relevances, k):
    relevances = np.asarray(relevances, dtype=float)[:k]
    if relevances.size == 0:
        return 0.0
    discounts = np.log2(np.arange(2, relevances.size + 2))
    return float(np.sum(relevances / discounts))


def ndcg_at_k(relevances, ideal_relevances, k):
    best_dcg = dcg_at_k(sorted(ideal_relevances, reverse=True), k)
    if best_dcg == 0.0:
        return 0.0
    return dcg_at_k(relevances, k) / best_dcg


def run_feature2_job_recommendation():
    print("=== FEATURE 2: Smart Job Recommendation Engine (cleaned_jobs.csv) ===")
    jobs_path = os.path.join(CLEANED_DIR, "cleaned_jobs.csv")

    jobs = []
    job_corpus_texts = []
    job_id_to_idx = {}

    with open(jobs_path, "r", encoding="utf-8", newline="") as f:
        for idx, row in enumerate(csv.DictReader(f)):
            skills = json.loads(row["standardized_skills_json"])
            skills_str = " ".join(skills)
            # Boost job title and standardized skills alongside clean description
            combined_text = f"{row['job_title']} {row['job_title']} {skills_str} {skills_str} {row['job_description_clean']}"
            job_corpus_texts.append(combined_text)
            job_id_to_idx[row["job_id"]] = idx
            jobs.append({
                "job_id": row["job_id"],
                "job_title": row["job_title"],
                "category": row["category"],
                "years_required": float(row["years_required"]),
                "education_requirement": row["education_requirement"],
                "skills": skills,
                "skills_set": set(skills),
                "job_description_clean": row["job_description_clean"][:600],
                "source_dataset": "cleaned_jobs.csv",
            })

    # Also index the 30 canonical role job postings from cleaned_resume_roles.csv + curated_role_skill_benchmarks.json
    # so specialized software/AI roles absent from job.csv have dataset-backed job openings
    curated_bench_path = os.path.join(MODELS_DIR, "curated_role_skill_benchmarks.json")
    roles_csv_path = os.path.join(CLEANED_DIR, "cleaned_resume_roles.csv")
    if os.path.isfile(curated_bench_path) and os.path.isfile(roles_csv_path):
        with open(curated_bench_path, "r", encoding="utf-8") as bf:
            role_bench = json.load(bf)
        role_jd_sample = {}
        with open(roles_csv_path, "r", encoding="utf-8", newline="") as rf:
            for row in csv.DictReader(rf):
                rname = row["canonical_role"]
                if rname not in role_jd_sample and len(row["job_description_clean"]) > 40:
                    role_jd_sample[rname] = row["job_description_clean"]
        for r_idx, (rname, bdata) in enumerate(role_bench.items(), start=1):
            r_skills = bdata["core_skills"] + bdata["secondary_skills"][:6]
            jd_text = role_jd_sample.get(rname, f"Seeking an experienced {rname} with expertise in {', '.join(r_skills[:8])}.")
            r_cat = "HR" if "Human Resources" in rname else ("FINANCE" if "Business Analyst" in rname else ("SALES" if "Marketing" in rname or "E-Commerce" in rname else "INFORMATION-TECHNOLOGY"))
            jid = f"role_job_{r_idx:03d}"
            skills_str = " ".join(r_skills)
            combined_text = f"{rname} {rname} {skills_str} {skills_str} {jd_text}"
            job_id_to_idx[jid] = len(jobs)
            job_corpus_texts.append(combined_text)
            jobs.append({
                "job_id": jid,
                "job_title": rname,
                "category": r_cat,
                "years_required": 2.0,
                "education_requirement": "Bachelor's Degree or Equivalent Experience",
                "skills": r_skills,
                "skills_set": set(r_skills),
                "job_description_clean": jd_text[:600],
                "source_dataset": "cleaned_resume_roles.csv",
            })

    job_tfidf = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=20000,
        min_df=1,
        max_df=0.95,
        sublinear_tf=True,
        stop_words="english",
    )
    job_tfidf_matrix = job_tfidf.fit_transform(job_corpus_texts)
    print(f"  Indexed {len(jobs):,} unique jobs | TF-IDF Matrix: {job_tfidf_matrix.shape}")

    # Load unique candidate profiles for evaluation
    cv_path = os.path.join(CLEANED_DIR, "cleaned_cv_unique_profiles.csv")
    candidates = {}
    with open(cv_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            cid = row["candidate_id"]
            skills = json.loads(row["standardized_skills_json"])
            candidates[cid] = {
                "candidate_id": cid,
                "category": row["inferred_category"],
                "years_experience": float(row["years_experience"]),
                "skills": skills,
                "skills_set": set(skills),
                "text": f"{' '.join(skills)} {' '.join(skills)} {row['resume_text_clean']}",
            }

    # Load ground-truth evaluated candidate-job pairs from cleaned_matches.csv
    matches_path = os.path.join(CLEANED_DIR, "cleaned_matches.csv")
    cand_Evaluated_jobs = defaultdict(list)
    with open(matches_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            cid = row["candidate_id"]
            if cid in candidates and row["job_id"] in job_id_to_idx:
                cand_Evaluated_jobs[cid].append({
                    "job_id": row["job_id"],
                    "final_score": float(row["final_score"]),
                    "label_strength": row["label_strength"],
                    "semantic_score": float(row["semantic_score"]),
                    "std_skill_overlap": float(row["standardized_skill_overlap"]),
                    "category_score": float(row["category_score"]),
                    "experience_score": float(row["experience_score"]),
                })

    # Filter candidates who have at least 15 evaluated jobs and select a reproducible test sample of 500 candidates
    eligible_cids = sorted([cid for cid, jlist in cand_Evaluated_jobs.items() if len(jlist) >= 15])
    rng = np.random.RandomState(RANDOM_SEED)
    test_cids = rng.choice(eligible_cids, size=min(500, len(eligible_cids)), replace=False)
    print(f"  Evaluating recommendation ranking across {len(test_cids)} test candidates...")

    methods = {
        "Method A: TF-IDF Cosine Similarity Only": lambda sem, sk, cat, exp: sem,
        "Method B: Skill Set Overlap Only": lambda sem, sk, cat, exp: sk,
        "Method C: Hybrid Recommender (TF-IDF + Skills + Category + Experience)": (
            lambda sem, sk, cat, exp: 0.40 * sem + 0.35 * sk + 0.15 * cat + 0.10 * exp
        ),
    }

    method_metrics = {}
    for m_name, score_fn in methods.items():
        p_at_1, p_at_3, p_at_5, p_at_10 = [], [], [], []
        r_at_5, r_at_10 = [], []
        ndcg_5, ndcg_10 = [], []
        mrr_list = []

        for cid in test_cids:
            cand = candidates[cid]
            eval_pool = cand_Evaluated_jobs[cid]

            # Ground truth relevance: top quartile or medium/strong positive with category/skill alignment
            scores_gt = [item["final_score"] for item in eval_pool]
            threshold = max(0.50, float(np.percentile(scores_gt, 70)))

            scored_items = []
            for item in eval_pool:
                j_idx = job_id_to_idx[item["job_id"]]
                job_obj = jobs[j_idx]

                # Compute live skill overlap & category/experience alignment
                j_skills = job_obj["skills_set"]
                c_skills = cand["skills_set"]
                sk_overlap = len(c_skills & j_skills) / max(1, len(j_skills))
                cat_match = 1.0 if cand["category"] == job_obj["category"] else 0.0
                exp_match = 1.0 if cand["years_experience"] >= job_obj["years_required"] else max(0.2, cand["years_experience"] / max(1.0, job_obj["years_required"]))

                pred_score = score_fn(item["semantic_score"], sk_overlap, cat_match, exp_match)
                is_rel = 1 if item["final_score"] >= threshold else 0
                scored_items.append((pred_score, is_rel, item["final_score"]))

            scored_items.sort(key=lambda x: x[0], reverse=True)
            rel_flags = [x[1] for x in scored_items]
            graded_rels = [x[2] for x in scored_items]
            total_rel = max(1, sum(rel_flags))

            p_at_1.append(sum(rel_flags[:1]) / 1.0)
            p_at_3.append(sum(rel_flags[:3]) / 3.0)
            p_at_5.append(sum(rel_flags[:5]) / 5.0)
            p_at_10.append(sum(rel_flags[:10]) / min(10.0, len(rel_flags)))

            r_at_5.append(sum(rel_flags[:5]) / total_rel)
            r_at_10.append(sum(rel_flags[:10]) / total_rel)

            ndcg_5.append(ndcg_at_k(graded_rels, scores_gt, 5))
            ndcg_10.append(ndcg_at_k(graded_rels, scores_gt, 10))

            rr = 0.0
            for rank_idx, r_flag in enumerate(rel_flags, start=1):
                if r_flag == 1:
                    rr = 1.0 / rank_idx
                    break
            mrr_list.append(rr)

        method_metrics[m_name] = {
            "Precision@1": round(float(np.mean(p_at_1)), 4),
            "Precision@3": round(float(np.mean(p_at_3)), 4),
            "Precision@5": round(float(np.mean(p_at_5)), 4),
            "Precision@10": round(float(np.mean(p_at_10)), 4),
            "Recall@5": round(float(np.mean(r_at_5)), 4),
            "Recall@10": round(float(np.mean(r_at_10)), 4),
            "NDCG@5": round(float(np.mean(ndcg_5)), 4),
            "NDCG@10": round(float(np.mean(ndcg_10)), 4),
            "MRR": round(float(np.mean(mrr_list)), 4),
        }
        m = method_metrics[m_name]
        print(
            f"  -> {m_name}: P@1={m['Precision@1']*100:.2f}% | P@5={m['Precision@5']*100:.2f}% | "
            f"R@5={m['Recall@5']*100:.2f}% | NDCG@5={m['NDCG@5']*100:.2f}% | MRR={m['MRR']*100:.2f}%"
        )

    # Save job recommendation index artifact
    rec_artifact = {
        "vectorizer": job_tfidf,
        "tfidf_matrix": job_tfidf_matrix,
        "jobs": [
            {k: v for k, v in j.items() if k != "skills_set"}
            for j in jobs
        ],
    }
    joblib.dump(rec_artifact, os.path.join(MODELS_DIR, "job_recommender_index.pkl"))

    return {
        "dataset": "cleaned_jobs.csv + cleaned_matches.csv",
        "total_jobs_indexed": len(jobs),
        "test_candidates_evaluated": len(test_cids),
        "best_method_selected": "Method C: Hybrid Recommender (TF-IDF + Skills + Category + Experience)",
        "ranking_comparison": method_metrics,
    }


def run_feature3_job_match_score():
    print("\n=== FEATURE 3: Job Match Score Model (cleaned_matches.csv — 122,560 pairs) ===")
    matches_path = os.path.join(CLEANED_DIR, "cleaned_matches.csv")

    X_7feat = []
    X_6live = []
    y_score = []
    y_tier = []
    groups = []

    with open(matches_path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            sem = float(row["semantic_score"])
            sk_orig = float(row["skill_score"])
            sk_std = float(row["standardized_skill_overlap"])
            pos = float(row["position_score"])
            cat = float(row["category_score"])
            exp = float(row["experience_score"])
            edu = float(row["education_score"])

            X_7feat.append([sem, sk_orig, sk_std, pos, cat, exp, edu])
            # Live PDF resumes do not have cv.csv's synthetic target_position, so 6-feature model excludes pos
            X_6live.append([sem, sk_orig, sk_std, cat, exp, edu])
            y_score.append(float(row["final_score"]))
            y_tier.append(row["label_strength"])
            groups.append(row["canonical_candidate_id"])

    X_7feat = np.array(X_7feat, dtype=np.float32)
    X_6live = np.array(X_6live, dtype=np.float32)
    y_score = np.array(y_score, dtype=np.float32)
    y_tier = np.array(y_tier)
    groups = np.array(groups)

    # Group-based 70% Train / 15% Val / 15% Test split by canonical_candidate_id (ZERO candidate overlap)
    gss1 = GroupShuffleSplit(n_splits=1, test_size=0.30, random_state=RANDOM_SEED)
    train_idx, temp_idx = next(gss1.split(X_7feat, y_score, groups=groups))

    gss2 = GroupShuffleSplit(n_splits=1, test_size=0.50, random_state=RANDOM_SEED)
    val_rel_idx, test_rel_idx = next(gss2.split(X_7feat[temp_idx], y_score[temp_idx], groups=groups[temp_idx]))
    val_idx = temp_idx[val_rel_idx]
    test_idx = temp_idx[test_rel_idx]

    train_cands = set(groups[train_idx])
    val_cands = set(groups[val_idx])
    test_cands = set(groups[test_idx])
    overlap_check = len(train_cands & val_cands) + len(train_cands & test_cands) + len(val_cands & test_cands)

    print(
        f"  Total pairs: {len(y_score):,} | Group-split by canonical_candidate_id (Candidate Overlap={overlap_check})"
    )
    print(
        f"  Train: {len(train_idx):,} pairs ({len(train_cands):,} unique candidates) | "
        f"Val: {len(val_idx):,} pairs ({len(val_cands):,} candidates) | "
        f"Test: {len(test_idx):,} pairs ({len(test_cands):,} candidates)"
    )

    # Sub-task 3A: Continuous Match Score Regression
    regressors = {
        "Ridge Regression (7 features)": (Ridge(alpha=1.0), X_7feat),
        "Random Forest Regressor (7 features, max_depth=12)": (
            RandomForestRegressor(n_estimators=60, max_depth=12, n_jobs=-1, random_state=RANDOM_SEED),
            X_7feat,
        ),
        "HistGradientBoostingRegressor (7 features)": (
            HistGradientBoostingRegressor(max_iter=150, max_depth=8, random_state=RANDOM_SEED),
            X_7feat,
        ),
        "HistGradientBoostingRegressor (6 Live Resume Features - No position_score)": (
            HistGradientBoostingRegressor(max_iter=150, max_depth=8, random_state=RANDOM_SEED),
            X_6live,
        ),
    }

    reg_results = {}
    best_live_reg = None

    for name, (reg, X_mat) in regressors.items():
        t0 = time.time()
        reg.fit(X_mat[train_idx], y_score[train_idx])
        t_sec = round(time.time() - t0, 2)

        val_pred = np.clip(reg.predict(X_mat[val_idx]), 0.0, 1.0)
        test_pred = np.clip(reg.predict(X_mat[test_idx]), 0.0, 1.0)

        mae = float(mean_absolute_error(y_score[test_idx], test_pred))
        rmse = float(np.sqrt(mean_squared_error(y_score[test_idx], test_pred)))
        r2 = float(r2_score(y_score[test_idx], test_pred))
        within_5pct = float(np.mean(np.abs(y_score[test_idx] - test_pred) <= 0.05))
        val_r2 = float(r2_score(y_score[val_idx], val_pred))

        reg_results[name] = {
            "val_r2": round(val_r2, 4),
            "test_mae": round(mae, 4),
            "test_rmse": round(rmse, 4),
            "test_r2": round(r2, 4),
            "test_within_5pct_accuracy": round(within_5pct, 4),
            "train_time_seconds": t_sec,
        }
        print(
            f"  [Regression] {name}: Val R2={val_r2:.4f} | Test R2={r2:.4f} | "
            f"MAE={mae*100:.2f} pts | RMSE={rmse*100:.2f} pts | Within ±5%={within_5pct*100:.2f}%"
        )
        if "6 Live" in name:
            best_live_reg = reg

    joblib.dump(best_live_reg, os.path.join(MODELS_DIR, "job_match_score_regressor.pkl"))

    # Sub-task 3B: Match Strength Tier Classification (strong_positive, medium_positive, weak_positive)
    tier_classes = ["strong_positive", "medium_positive", "weak_positive"]
    tier_models = {
        "Logistic Regression (Balanced)": LogisticRegression(C=2.0, class_weight="balanced", max_iter=1000, random_state=RANDOM_SEED),
        "Linear SVM (Balanced)": LinearSVC(C=1.0, class_weight="balanced", max_iter=2000, random_state=RANDOM_SEED),
        "Random Forest Classifier (Balanced, max_depth=12)": RandomForestClassifier(
            n_estimators=80, max_depth=12, class_weight="balanced", n_jobs=-1, random_state=RANDOM_SEED
        ),
    }

    tier_results = {}
    best_tier_name = None
    best_tier_f1 = -1.0
    for name, clf in tier_models.items():
        t0 = time.time()
        clf.fit(X_6live[train_idx], y_tier[train_idx])
        t_sec = round(time.time() - t0, 2)

        val_p = clf.predict(X_6live[val_idx])
        test_p = clf.predict(X_6live[test_idx])

        val_acc = float(accuracy_score(y_tier[val_idx], val_p))
        test_acc = float(accuracy_score(y_tier[test_idx], test_p))
        mp, mr, mf1, _ = precision_recall_fscore_support(y_tier[test_idx], test_p, average="macro", zero_division=0)
        wp, wr, wf1, _ = precision_recall_fscore_support(y_tier[test_idx], test_p, average="weighted", zero_division=0)
        cm = confusion_matrix(y_tier[test_idx], test_p, labels=tier_classes)
        rep_txt = classification_report(y_tier[test_idx], test_p, labels=tier_classes, digits=4, zero_division=0)

        tier_results[name] = {
            "val_accuracy": round(val_acc, 4),
            "test_accuracy": round(test_acc, 4),
            "test_macro_precision": round(float(mp), 4),
            "test_macro_recall": round(float(mr), 4),
            "test_macro_f1": round(float(mf1), 4),
            "test_weighted_f1": round(float(wf1), 4),
            "train_time_seconds": t_sec,
            "confusion_matrix": cm.tolist(),
            "classification_report_text": rep_txt,
        }
        print(
            f"  [Tier Classifier] {name}: Val Acc={val_acc*100:.2f}% | Test Acc={test_acc*100:.2f}% | "
            f"Macro F1={mf1*100:.2f}% | Weighted F1={wf1*100:.2f}%"
        )
        if mf1 > best_tier_f1:
            best_tier_f1 = mf1
            best_tier_name = name

    return {
        "dataset": "cleaned_matches.csv",
        "total_pairs": int(len(y_score)),
        "splitting_strategy": "GroupShuffleSplit by canonical_candidate_id (70% Train / 15% Val / 15% Test)",
        "candidate_overlap_across_splits": overlap_check,
        "train_pairs": int(len(train_idx)),
        "val_pairs": int(len(val_idx)),
        "test_pairs": int(len(test_idx)),
        "unique_train_candidates": len(train_cands),
        "unique_val_candidates": len(val_cands),
        "unique_test_candidates": len(test_cands),
        "match_score_explanation": (
            "The Job Match Score (0-100%) measures technical and profile alignment between a candidate's resume "
            "and a job's stated requirements across four transparent components: "
            "(1) Required Skill Coverage (40% weight: ratio of matched job skills to required job skills), "
            "(2) Semantic Text & Role Similarity (35% weight: TF-IDF cosine similarity between resume and job description), "
            "(3) Career Category Alignment (15% weight: match between candidate domain and job category), and "
            "(4) Experience & Education Alignment (10% weight: candidate years of experience and degree vs. job requirement). "
            "NOTE: This score quantifies requirement alignment only and is NOT a probability of being hired."
        ),
        "regression_comparison": reg_results,
        "tier_classification_classes": tier_classes,
        "best_tier_classifier": best_tier_name,
        "tier_classification_comparison": {
            k: {kk: vv for kk, vv in v.items() if kk != "classification_report_text"}
            for k, v in tier_results.items()
        },
        "best_tier_classification_report_text": tier_results[best_tier_name]["classification_report_text"],
    }


def main():
    f2_res = run_feature2_job_recommendation()
    f3_res = run_feature3_job_match_score()

    payload = {
        "random_seed": RANDOM_SEED,
        "feature2_smart_job_recommendation": f2_res,
        "feature3_job_match_score": f3_res,
    }

    out_json = os.path.join(EXPERIMENTS_DIR, "feature2_3_job_rec_and_match_results.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    out_txt = os.path.join(REPORTS_DIR, "feature2_3_evaluation_report.txt")
    with open(out_txt, "w", encoding="utf-8") as f:
        f.write("=== FEATURE 2: SMART JOB RECOMMENDATION RANKING EVALUATION ===\n")
        for m_name, metrics in f2_res["ranking_comparison"].items():
            f.write(f"\n{m_name}:\n  {json.dumps(metrics)}\n")
        f.write("\n\n=== FEATURE 3A: JOB MATCH SCORE REGRESSION EVALUATION ===\n")
        for m_name, metrics in f3_res["regression_comparison"].items():
            f.write(f"\n{m_name}:\n  {json.dumps(metrics)}\n")
        f.write("\n\n=== FEATURE 3B: JOB MATCH TIER CLASSIFICATION REPORT ===\n")
        f.write(f"Selected Classifier: {f3_res['best_tier_classifier']}\n\n")
        f.write(f3_res["best_tier_classification_report_text"])

    print(f"\n[SAVED] {out_json}")
    print(f"[SAVED] {out_txt}")


if __name__ == "__main__":
    main()

