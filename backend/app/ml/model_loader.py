"""
CareerMatch AI — Stage 6 & 7 Production Model Loader
Loads all serialized ML models, TF-IDF vectorizers, skill taxonomies, role benchmarks,
and scoring configurations from ml_training/models/ once at startup.
"""

import json
import os
import re
import threading
from typing import Dict, Any, Set, List
import joblib
from backend.app.config import settings


class ModelRegistry:
    def __init__(self):
        self.loaded = False
        self._load_lock = threading.Lock()
        self.models_root = settings.MODELS_ROOT_DIR

        self.role_classifier = None
        self.role_vectorizer = None
        self.domain_classifier = None
        self.domain_vectorizer = None
        self.role_to_domain_map: Dict[str, str] = {}

        self.job_recommender_index: Dict[str, Any] = {}
        self.role_skill_benchmarks: Dict[str, Any] = {}
        self.skill_taxonomy_config: Dict[str, Any] = {}
        self.canonical_skills: Dict[str, Any] = {}
        self.synonyms_map: Dict[str, str] = {}
        self.single_word_skills: Set[str] = set()
        self.multi_word_skills: List[str] = []

        self.match_score_regressor = None
        self.match_tier_classifier = None
        self.hybrid_scoring_config: Dict[str, Any] = {}
        self.model_metadata: Dict[str, Any] = {}

    def load_all(self):
        if self.loaded:
            return

        with self._load_lock:
            if self.loaded:
                return

            res_dir = os.path.join(self.models_root, "resume_classifier")
            rec_dir = os.path.join(self.models_root, "job_recommendation")
            mat_dir = os.path.join(self.models_root, "job_matching")

            # 1. Resume Classifier Artifacts
            self.role_classifier = joblib.load(os.path.join(res_dir, "role_classifier_logreg.pkl"))
            self.role_vectorizer = joblib.load(os.path.join(res_dir, "role_tfidf_vectorizer.pkl"))
            self.domain_classifier = joblib.load(os.path.join(res_dir, "domain_classifier_svm.pkl"))
            self.domain_vectorizer = joblib.load(os.path.join(res_dir, "domain_tfidf_vectorizer.pkl"))
            with open(os.path.join(res_dir, "role_to_domain_mapping.json"), "r", encoding="utf-8") as f:
                self.role_to_domain_map = json.load(f)

            # 2. Job Recommendation & Skill Taxonomy Artifacts
            self.job_recommender_index = joblib.load(os.path.join(rec_dir, "job_recommender_index.pkl"))
            with open(os.path.join(rec_dir, "curated_role_skill_benchmarks.json"), "r", encoding="utf-8") as f:
                self.role_skill_benchmarks = json.load(f)
            with open(os.path.join(rec_dir, "skill_taxonomy_config.json"), "r", encoding="utf-8") as f:
                self.skill_taxonomy_config = json.load(f)

            self.canonical_skills = self.skill_taxonomy_config.get("skills", {})
            self.synonyms_map = self.skill_taxonomy_config.get("synonyms_map", {})
            self.single_word_skills = {s for s in self.canonical_skills if " " not in s}
            self.multi_word_skills = [s for s in self.canonical_skills if " " in s]

            # 3. Job Matching Artifacts
            self.match_score_regressor = joblib.load(os.path.join(mat_dir, "match_score_regressor_hgb.pkl"))
            self.match_tier_classifier = joblib.load(os.path.join(mat_dir, "match_tier_classifier_rf.pkl"))
            with open(os.path.join(mat_dir, "hybrid_match_scoring_config.json"), "r", encoding="utf-8") as f:
                self.hybrid_scoring_config = json.load(f)

            # 4. Metadata
            meta_path = os.path.join(self.models_root, "model_metadata.json")
            if os.path.isfile(meta_path):
                with open(meta_path, "r", encoding="utf-8") as f:
                    self.model_metadata = json.load(f)

            self.loaded = True

    def extract_skills(self, text: str) -> Dict[str, Any]:
        if not self.loaded:
            self.load_all()
        if not text:
            return {"all_skills": [], "by_category": {}, "skill_count": 0}

        text_lower = text.lower()
        tokens = set(re.findall(r"[a-z0-9\+\#\./\-]+", text_lower))
        found: Set[str] = set()

        for alias, canonical in self.synonyms_map.items():
            if " " not in alias:
                if alias in tokens and canonical in self.canonical_skills:
                    found.add(canonical)
            else:
                if re.search(r"\b" + re.escape(alias) + r"\b", text_lower) and canonical in self.canonical_skills:
                    found.add(canonical)

        for sk in self.single_word_skills:
            if sk in tokens:
                found.add(sk)

        for sk in self.multi_word_skills:
            if sk in text_lower:
                if re.search(r"(?:^|[\s,;/\(\[])" + re.escape(sk) + r"(?:$|[\s,;/\)\].])", text_lower):
                    found.add(sk)

        sorted_skills = sorted(
            found,
            key=lambda s: self.canonical_skills.get(s, {}).get("corpus_frequency", 0),
            reverse=True,
        )

        by_cat: Dict[str, List[str]] = {}
        for s in sorted_skills:
            cat = self.canonical_skills.get(s, {}).get("category", "Business, Finance & Domain Skills")
            by_cat.setdefault(cat, []).append(s)

        return {
            "all_skills": sorted_skills,
            "by_category": by_cat,
            "skill_count": len(sorted_skills),
        }


model_registry = ModelRegistry()

