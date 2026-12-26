"""
CareerMatch AI — Stage 5 Visual Chart Generator
Generates SVG evaluation charts and confusion matrices in ml_training/reports/
from actual Stage 4 & Stage 5 experimental results.
"""

import json
import os

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_ROOT = os.path.abspath(os.path.join(CURRENT_DIR, "..", ".."))
EXPERIMENTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "experiments")
REPORTS_DIR = os.path.join(PROJECT_ROOT, "ml_training", "reports")
os.makedirs(REPORTS_DIR, exist_ok=True)


def create_grouped_bar_svg(title: str, subtitle: str, models_dict: dict, metric_keys: list, out_path: str):
    width = 860
    height = 460
    margin_left = 260
    margin_top = 80
    chart_w = 520
    row_h = 75

    colors = ["#4F46E5", "#0EA5E9", "#10B981", "#F59E0B"]
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">',
        '<rect width="100%" height="100%" fill="#FFFFFF" rx="12"/>',
        f'<text x="30" y="36" font-family="Inter, Arial, sans-serif" font-size="18" font-weight="700" fill="#0F172A">{title}</text>',
        f'<text x="30" y="58" font-family="Inter, Arial, sans-serif" font-size="12" fill="#475569">{subtitle}</text>',
    ]

    # Legend
    for i, mk in enumerate(metric_keys):
        lx = margin_left + i * 135
        svg.append(f'<rect x="{lx}" y="52" width="12" height="12" rx="3" fill="{colors[i % len(colors)]}"/>')
        svg.append(f'<text x="{lx + 18}" y="62" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="600" fill="#334155">{mk}</text>')

    for r_idx, (m_name, m_vals) in enumerate(models_dict.items()):
        y_base = margin_top + 25 + r_idx * row_h
        short_name = m_name.split("(")[0].strip()
        sub_label = "(" + m_name.split("(")[1] if "(" in m_name else ""
        svg.append(f'<text x="30" y="{y_base + 18}" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="600" fill="#1E293B">{short_name}</text>')
        if sub_label:
            svg.append(f'<text x="30" y="{y_base + 34}" font-family="Inter, Arial, sans-serif" font-size="10" fill="#64748B">{sub_label[:36]}</text>')

        bar_h = 13
        for m_i, mk in enumerate(metric_keys):
            val = float(m_vals.get(mk, 0.0) or 0.0)
            bw = max(2.0, val * chart_w)
            by = y_base + m_i * (bar_h + 3)
            svg.append(f'<rect x="{margin_left}" y="{by}" width="{chart_w}" height="{bar_h}" rx="3" fill="#F1F5F9"/>')
            svg.append(f'<rect x="{margin_left}" y="{by}" width="{bw:.1f}" height="{bar_h}" rx="3" fill="{colors[m_i % len(colors)]}"/>')
            svg.append(f'<text x="{margin_left + bw + 8:.1f}" y="{by + 10}" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600" fill="#0F172A">{val*100:.2f}%</text>')

    svg.append("</svg>")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(svg))


def create_confusion_matrix_svg(title: str, classes: list, matrix: list, out_path: str):
    n = len(classes)
    cell = 78
    margin_left = 210
    margin_top = 100
    width = margin_left + n * cell + 60
    height = margin_top + n * cell + 60

    max_val = max(max(row) for row in matrix) if matrix else 1
    svg = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {width} {height}" width="{width}" height="{height}">',
        '<rect width="100%" height="100%" fill="#FFFFFF" rx="12"/>',
        f'<text x="24" y="36" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="700" fill="#0F172A">{title}</text>',
        '<text x="24" y="56" font-family="Inter, Arial, sans-serif" font-size="12" fill="#475569">Rows = Actual Class | Columns = Predicted Class (Held-Out Test Split)</text>',
    ]

    for j, c_name in enumerate(classes):
        cx = margin_left + j * cell + cell // 2
        short_c = c_name[:14]
        svg.append(f'<text x="{cx}" y="{margin_top - 12}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="10" font-weight="600" fill="#334155">{short_c}</text>')

    for i, row in enumerate(matrix):
        ry = margin_top + i * cell
        svg.append(f'<text x="{margin_left - 12}" y="{ry + cell//2 + 4}" text-anchor="end" font-family="Inter, Arial, sans-serif" font-size="11" font-weight="600" fill="#1E293B">{classes[i][:22]}</text>')
        for j, val in enumerate(row):
            cx = margin_left + j * cell
            intensity = (val / max(1, max_val)) if i == j else min(0.85, val / max(1, sum(row)))
            if i == j and val > 0:
                bg = "#4F46E5" if intensity > 0.35 else "#818CF8"
                fg = "#FFFFFF"
            elif val > 0:
                bg = "#FEE2E2"
                fg = "#991B1B"
            else:
                bg = "#F8FAFC"
                fg = "#94A3B8"
            svg.append(f'<rect x="{cx+2}" y="{ry+2}" width="{cell-4}" height="{cell-4}" rx="6" fill="{bg}" stroke="#E2E8F0"/>')
            svg.append(f'<text x="{cx + cell//2}" y="{ry + cell//2 + 5}" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="13" font-weight="700" fill="{fg}">{val}</text>')

    svg.append("</svg>")
    with open(out_path, "w", encoding="utf-8") as f:
        f.write("\n".join(svg))


def main():
    f1_path = os.path.join(EXPERIMENTS_DIR, "feature1_resume_analyzer_results.json")
    f23_path = os.path.join(EXPERIMENTS_DIR, "feature2_3_job_rec_and_match_results.json")

    if os.path.isfile(f1_path):
        with open(f1_path, "r", encoding="utf-8") as f:
            f1 = json.load(f)
        t1a = f1["task_1a_career_role_classification"]
        create_grouped_bar_svg(
            "Feature 1A: 30-Class Career Role Classification Model Comparison",
            f"Dataset: cleaned_resume_roles.csv (Train={t1a['train_records']:,}, Val={t1a['val_records']:,}, Test={t1a['test_records']:,})",
            t1a["models_comparison"],
            ["test_accuracy", "test_macro_f1", "test_weighted_f1", "test_top3_accuracy"],
            os.path.join(REPORTS_DIR, "feature1_role_classifier_comparison.svg"),
        )
        t1b = f1["task_1b_macro_domain_classification"]
        create_confusion_matrix_svg(
            f"Feature 1B: 5-Class Macro Domain Confusion Matrix ({t1b['best_model_selected']})",
            t1b["classes"],
            t1b["best_model_full_report"]["confusion_matrix"],
            os.path.join(REPORTS_DIR, "feature1_domain_confusion_matrix.svg"),
        )

    if os.path.isfile(f23_path):
        with open(f23_path, "r", encoding="utf-8") as f:
            f23 = json.load(f)
        f2 = f23["feature2_smart_job_recommendation"]
        create_grouped_bar_svg(
            "Feature 2: Job Recommendation Ranking Methods Comparison",
            f"Evaluated across {f2['test_candidates_evaluated']} held-out candidates & {f2['total_jobs_indexed']:,} indexed jobs",
            f2["ranking_comparison"],
            ["Precision@1", "Precision@5", "NDCG@5", "MRR"],
            os.path.join(REPORTS_DIR, "feature2_recommendation_metrics.svg"),
        )
        f3 = f23["feature3_job_match_score"]
        best_tier = f3["best_tier_classifier"]
        create_confusion_matrix_svg(
            f"Feature 3B: Job Match Tier Confusion Matrix ({best_tier})",
            f3["tier_classification_classes"],
            f3["tier_classification_comparison"][best_tier]["confusion_matrix"],
            os.path.join(REPORTS_DIR, "feature3_match_tier_confusion_matrix.svg"),
        )

    print("[OK] Generated SVG evaluation charts in ml_training/reports/")


if __name__ == "__main__":
    main()

