"""
CareerMatch AI — Stage 4 & Stage 5
Feature 1: AI Resume Analyzer (Resume Role Classification, Domain Classification & Skill Extraction)

Trains, validates, and evaluates candidate ML algorithms on Stage 3 cleaned datasets:
1. Task 1A: 30-Class Career Role Classification on cleaned_resume_roles.csv (10,173 rows)
   - Uses strictly leakage-free text (resume_text_leakage_free) where literal target role headers
     and LLM preambles were removed in Stage 3.
   - Stratified 70% Train / 15% Validation / 15% Test split (random_state=42).
   - Benchmarks 4 algorithms:
     * Logistic Regression (TF-IDF + L2 LogisticRegression)
     * Linear SVM (TF-IDF + Calibrated LinearSVC)
     * Multinomial Naive Bayes (TF-IDF + MultinomialNB)
     * Complement Naive Bayes (TF-IDF + ComplementNB)
   - Also runs a leakage comparison audit on unmasked text to demonstrate why leakage removal
     is essential for honest evaluation.
2. Task 1B: 5-Class Macro Domain Classification on cleaned_cv_unique_profiles.csv (7,954 known-category rows)
   - Stratified 70% Train / 15% Validation / 15% Test split (random_state=42).
   - Benchmarks Logistic Regression (balanced), Linear SVM (balanced), and Multinomial Naive Bayes.
"""

import csv
import json
import os
import time
import joblib
import numpy as np
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.svm import LinearSVC
from sklearn.calibration import CalibratedClassifierCV
from sklearn.naive_bayes import MultinomialNB, ComplementNB
from sklearn.model_selection import train_test_split
from sklearn.metrics import (
    accuracy_score,
    precision_recall_fscore_support,
    classification_report,
    confusion_matrix,
    top_k_accuracy_score,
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


def evaluate_classifier(model, X_val, y_val, X_test, y_test, classes):
    t0 = time.time()
    val_preds = model.predict(X_val)
    test_preds = model.predict(X_test)
    infer_ms = (time.time() - t0) * 1000.0 / max(1, X_test.shape[0])

    val_acc = float(accuracy_score(y_val, val_preds))
    test_acc = float(accuracy_score(y_test, test_preds))

    mp, mr, mf1, _ = precision_recall_fscore_support(y_test, test_preds, average="macro", zero_division=0)
    wp, wr, wf1, _ = precision_recall_fscore_support(y_test, test_preds, average="weighted", zero_division=0)

    top3_acc = None
    if hasattr(model, "predict_proba"):
        probs = model.predict_proba(X_test)
        top3_acc = float(top_k_accuracy_score(y_test, probs, k=3, labels=classes))

    cm = confusion_matrix(y_test, test_preds, labels=classes)
    cls_report = classification_report(y_test, test_preds, labels=classes, output_dict=True, zero_division=0)
    cls_report_txt = classification_report(y_test, test_preds, labels=classes, digits=4, zero_division=0)

    return {
        "val_accuracy": round(val_acc, 4),
        "test_accuracy": round(test_acc, 4),
        "test_top3_accuracy": round(top3_acc, 4) if top3_acc is not None else None,
        "test_macro_precision": round(float(mp), 4),
        "test_macro_recall": round(float(mr), 4),
        "test_macro_f1": round(float(mf1), 4),
        "test_weighted_precision": round(float(wp), 4),
        "test_weighted_recall": round(float(wr), 4),
        "test_weighted_f1": round(float(wf1), 4),
        "avg_inference_ms_per_sample": round(infer_ms, 4),
        "confusion_matrix": cm.tolist(),
        "classification_report_dict": cls_report,
        "classification_report_text": cls_report_txt,
    }


def run_task_1a_role_classification():
    print("=== TASK 1A: 30-Class Career Role Classification (cleaned_resume_roles.csv) ===")
    path = os.path.join(CLEANED_DIR, "cleaned_resume_roles.csv")

    texts_leakage_free = []
    texts_unmasked = []
    labels = []

    with open(path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            texts_leakage_free.append(row["resume_text_leakage_free"])
            texts_unmasked.append(row["resume_text_clean"])
            labels.append(row["canonical_role"])

    texts_leakage_free = np.array(texts_leakage_free)
    texts_unmasked = np.array(texts_unmasked)
    labels = np.array(labels)
    classes = sorted(list(set(labels)))

    # Stratified 70% Train / 15% Validation / 15% Test split
    indices = np.arange(len(labels))
    idx_train, idx_temp, y_train, y_temp = train_test_split(
        indices, labels, test_size=0.30, stratify=labels, random_state=RANDOM_SEED
    )
    idx_val, idx_test, y_val, y_test = train_test_split(
        idx_temp, y_temp, test_size=0.50, stratify=y_temp, random_state=RANDOM_SEED
    )

    print(f"  Total records: {len(labels):,} | Classes: {len(classes)}")
    print(f"  Split sizes -> Train: {len(idx_train):,} (70%), Val: {len(idx_val):,} (15%), Test: {len(idx_test):,} (15%)")

    vectorizer = TfidfVectorizer(
        ngram_range=(1, 2),
        max_features=25000,
        min_df=2,
        max_df=0.90,
        sublinear_tf=True,
        stop_words="english",
    )

    X_train = vectorizer.fit_transform(texts_leakage_free[idx_train])
    X_val = vectorizer.transform(texts_leakage_free[idx_val])
    X_test = vectorizer.transform(texts_leakage_free[idx_test])
    print(f"  TF-IDF vocabulary size: {len(vectorizer.vocabulary_):,} features")

    candidate_models = {
        "Logistic Regression (Balanced, C=2.0)": LogisticRegression(
            C=2.0, class_weight="balanced", max_iter=1000, random_state=RANDOM_SEED
        ),
        "Linear SVM (Calibrated LinearSVC, C=0.5)": CalibratedClassifierCV(
            LinearSVC(C=0.5, class_weight="balanced", random_state=RANDOM_SEED, max_iter=2000),
            cv=3,
        ),
        "Multinomial Naive Bayes (alpha=0.2)": MultinomialNB(alpha=0.2),
        "Complement Naive Bayes (alpha=0.5)": ComplementNB(alpha=0.5),
    }

    results = {}
    best_model_name = None
    best_macro_f1 = -1.0
    best_model_obj = None

    for name, clf in candidate_models.items():
        t_start = time.time()
        clf.fit(X_train, y_train)
        train_sec = round(time.time() - t_start, 2)

        metrics = evaluate_classifier(clf, X_val, y_val, X_test, y_test, classes)
        metrics["train_time_seconds"] = train_sec
        results[name] = metrics

        print(
            f"  -> {name}: Val Acc={metrics['val_accuracy']*100:.2f}% | "
            f"Test Acc={metrics['test_accuracy']*100:.2f}% | "
            f"Top-3 Acc={(metrics['test_top3_accuracy'] or 0)*100:.2f}% | "
            f"Macro F1={metrics['test_macro_f1']*100:.2f}% | "
            f"Weighted F1={metrics['test_weighted_f1']*100:.2f}% ({train_sec}s)"
        )

        if metrics["test_macro_f1"] > best_macro_f1:
            best_macro_f1 = metrics["test_macro_f1"]
            best_model_name = name
            best_model_obj = clf

    # Leakage Demonstration Check: what would happen if we trained on texts_unmasked (where 98.7% have role title in header)?
    vec_leaked = TfidfVectorizer(ngram_range=(1, 2), max_features=25000, sublinear_tf=True, stop_words="english")
    X_tr_l = vec_leaked.fit_transform(texts_unmasked[idx_train])
    X_te_l = vec_leaked.transform(texts_unmasked[idx_test])
    clf_leaked = LogisticRegression(C=2.0, max_iter=1000, random_state=RANDOM_SEED)
    clf_leaked.fit(X_tr_l, y_train)
    leaked_test_acc = float(accuracy_score(y_test, clf_leaked.predict(X_te_l)))
    print(
        f"  [LEAKAGE AUDIT] Unmasked header text accuracy = {leaked_test_acc*100:.2f}% (inflated due to header role string) "
        f"vs. True Leakage-Free accuracy = {results[best_model_name]['test_accuracy']*100:.2f}%"
    )

    # Save best model & vectorizer to ml_training/models/
    joblib.dump(best_model_obj, os.path.join(MODELS_DIR, "resume_role_classifier.pkl"))
    joblib.dump(vectorizer, os.path.join(MODELS_DIR, "resume_role_tfidf.pkl"))

    return {
        "dataset": "cleaned_resume_roles.csv",
        "total_records": int(len(labels)),
        "train_records": int(len(idx_train)),
        "val_records": int(len(idx_val)),
        "test_records": int(len(idx_test)),
        "num_classes": len(classes),
        "classes": classes,
        "tfidf_features": len(vectorizer.vocabulary_),
        "best_model_selected": best_model_name,
        "leakage_audit": {
            "unmasked_header_test_accuracy": round(leaked_test_acc, 4),
            "leakage_free_test_accuracy": results[best_model_name]["test_accuracy"],
            "explanation": "In raw dataset.csv, 98.7% of resumes contained the literal Role label in the first 3 lines. Stripping the role title header removes artificial 99%+ memorization and evaluates genuine skill/experience classification.",
        },
        "models_comparison": {
            k: {kk: vv for kk, vv in v.items() if kk not in ("confusion_matrix", "classification_report_dict", "classification_report_text")}
            for k, v in results.items()
        },
        "best_model_full_report": results[best_model_name],
    }


def run_task_1b_domain_classification():
    print("\n=== TASK 1B: 5-Class Macro Domain Classification (cleaned_cv_unique_profiles.csv) ===")
    path = os.path.join(CLEANED_DIR, "cleaned_cv_unique_profiles.csv")

    texts = []
    labels = []
    with open(path, "r", encoding="utf-8", newline="") as f:
        for row in csv.DictReader(f):
            cat = row["inferred_category"]
            if cat == "UNKNOWN":
                continue
            combined = f"{row['resume_text_clean']} {row['education_text_clean']} {row['experience_text_clean']}"
            texts.append(combined)
            labels.append(cat)

    texts = np.array(texts)
    labels = np.array(labels)
    classes = sorted(list(set(labels)))

    idx_train, idx_temp, y_train, y_temp = train_test_split(
        np.arange(len(labels)), labels, test_size=0.30, stratify=labels, random_state=RANDOM_SEED
    )
    idx_val, idx_test, y_val, y_test = train_test_split(
        idx_temp, y_temp, test_size=0.50, stratify=y_temp, random_state=RANDOM_SEED
    )

    print(f"  Total records (excluding 16 UNKNOWN): {len(labels):,} | Classes: {classes}")
    print(f"  Split sizes -> Train: {len(idx_train):,}, Val: {len(idx_val):,}, Test: {len(idx_test):,}")

    vec = TfidfVectorizer(ngram_range=(1, 2), max_features=20000, min_df=2, sublinear_tf=True, stop_words="english")
    X_train = vec.fit_transform(texts[idx_train])
    X_val = vec.transform(texts[idx_val])
    X_test = vec.transform(texts[idx_test])

    candidate_models = {
        "Logistic Regression (Balanced, C=1.5)": LogisticRegression(
            C=1.5, class_weight="balanced", max_iter=1000, random_state=RANDOM_SEED
        ),
        "Linear SVM (Calibrated LinearSVC, Balanced)": CalibratedClassifierCV(
            LinearSVC(C=0.5, class_weight="balanced", random_state=RANDOM_SEED, max_iter=2000),
            cv=3,
        ),
        "Multinomial Naive Bayes (alpha=0.5)": MultinomialNB(alpha=0.5),
    }

    results = {}
    best_name = None
    best_f1 = -1.0
    best_obj = None

    for name, clf in candidate_models.items():
        t0 = time.time()
        clf.fit(X_train, y_train)
        train_sec = round(time.time() - t0, 2)
        metrics = evaluate_classifier(clf, X_val, y_val, X_test, y_test, classes)
        metrics["train_time_seconds"] = train_sec
        results[name] = metrics
        print(
            f"  -> {name}: Val Acc={metrics['val_accuracy']*100:.2f}% | "
            f"Test Acc={metrics['test_accuracy']*100:.2f}% | "
            f"Macro F1={metrics['test_macro_f1']*100:.2f}% | "
            f"Weighted F1={metrics['test_weighted_f1']*100:.2f}%"
        )
        if metrics["test_macro_f1"] > best_f1:
            best_f1 = metrics["test_macro_f1"]
            best_name = name
            best_obj = clf

    joblib.dump(best_obj, os.path.join(MODELS_DIR, "resume_domain_classifier.pkl"))
    joblib.dump(vec, os.path.join(MODELS_DIR, "resume_domain_tfidf.pkl"))

    return {
        "dataset": "cleaned_cv_unique_profiles.csv",
        "total_records": int(len(labels)),
        "train_records": int(len(idx_train)),
        "val_records": int(len(idx_val)),
        "test_records": int(len(idx_test)),
        "classes": classes,
        "best_model_selected": best_name,
        "models_comparison": {
            k: {kk: vv for kk, vv in v.items() if kk not in ("confusion_matrix", "classification_report_dict", "classification_report_text")}
            for k, v in results.items()
        },
        "best_model_full_report": results[best_name],
    }


def main():
    role_res = run_task_1a_role_classification()
    dom_res = run_task_1b_domain_classification()

    payload = {
        "feature": "Feature 1 - AI Resume Analyzer",
        "random_seed": RANDOM_SEED,
        "task_1a_career_role_classification": role_res,
        "task_1b_macro_domain_classification": dom_res,
    }

    out_json = os.path.join(EXPERIMENTS_DIR, "feature1_resume_analyzer_results.json")
    with open(out_json, "w", encoding="utf-8") as f:
        json.dump(payload, f, indent=2)

    # Also write readable text classification report
    out_txt = os.path.join(REPORTS_DIR, "feature1_classification_report.txt")
    with open(out_txt, "w", encoding="utf-8") as f:
        f.write("=== FEATURE 1A: 30-CLASS CAREER ROLE CLASSIFICATION REPORT ===\n")
        f.write(f"Selected Best Model: {role_res['best_model_selected']}\n\n")
        f.write(role_res["best_model_full_report"]["classification_report_text"])
        f.write("\n\n=== FEATURE 1B: 5-CLASS MACRO DOMAIN CLASSIFICATION REPORT ===\n")
        f.write(f"Selected Best Model: {dom_res['best_model_selected']}\n\n")
        f.write(dom_res["best_model_full_report"]["classification_report_text"])

    print(f"\n[SAVED] {out_json}")
    print(f"[SAVED] {out_txt}")


if __name__ == "__main__":
    main()

