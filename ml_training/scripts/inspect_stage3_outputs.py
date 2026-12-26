"""
Stage 4 & 5 Pre-Training Inspection Script:
Inspects all Stage 3 cleaned datasets in ml_training/datasets/cleaned/
and checks available Python scientific libraries.
"""

import csv
import json
import os
from collections import Counter

csv.field_size_limit(100 * 1024 * 1024)

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
CLEANED_DIR = os.path.join(PROJECT_ROOT, "ml_training", "datasets", "cleaned")

print("=== 1. PYTHON SCIENTIFIC LIBRARIES CHECK ===")
for pkg in ["numpy", "scipy", "sklearn", "joblib", "pandas", "matplotlib", "seaborn"]:
    try:
        mod = __import__(pkg)
        print(f"  [INSTALLED] {pkg}: {getattr(mod, '__version__', 'available')}")
    except ImportError:
        print(f"  [NOT INSTALLED] {pkg}")

print("\n=== 2. STAGE 3 CLEANED DATASETS AUDIT ===")
csv_files = [
    "cleaned_resume_roles.csv",
    "cleaned_cv_profiles.csv",
    "cleaned_cv_unique_profiles.csv",
    "cleaned_jobs.csv",
    "cleaned_matches.csv",
    "cleaned_user_skills.csv",
    "cleaned_jobs_macro_skills.csv",
    "cleaned_resume_feedback.csv",
]

for fname in csv_files:
    fpath = os.path.join(CLEANED_DIR, fname)
    if not os.path.isfile(fpath):
        print(f"  [MISSING] {fname}")
        continue
    size_mb = os.path.getsize(fpath) / (1024 * 1024)
    with open(fpath, "r", encoding="utf-8", newline="") as f:
        reader = csv.reader(f)
        header = next(reader, [])
        row_cnt = 0
        null_cnts = [0] * len(header)
        for row in reader:
            row_cnt += 1
            for i, val in enumerate(row):
                if val.strip() == "":
                    null_cnts[i] += 1
    print(f"\nFile: {fname} ({size_mb:.2f} MB)")
    print(f"  Rows: {row_cnt:,} | Columns ({len(header)}): {header}")
    print(f"  Missing/Empty cells per column: {dict(zip(header, null_cnts))}")

for jname in ["skill_taxonomy.json", "role_skill_benchmarks.json", "stage3_cleaning_manifest.json"]:
    jpath = os.path.join(CLEANED_DIR, jname)
    if os.path.isfile(jpath):
        print(f"\nJSON Artifact: {jname} ({os.path.getsize(jpath)/1024:.1f} KB) - OK")

