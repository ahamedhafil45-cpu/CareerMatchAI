"""
Reusable Skill Standardization, Role Label Normalization, and Taxonomy Builder
for CareerMatch AI (Stage 3 Preprocessing).
"""

import ast
import json
import re
from typing import List, Dict

# Canonical alias mapping for common technical and business skills
SKILL_SYNONYMS: Dict[str, str] = {
    "py": "python",
    "python3": "python",
    "python 3": "python",
    "js": "javascript",
    "java script": "javascript",
    "ecmascript": "javascript",
    "ts": "typescript",
    "reactjs": "react",
    "react.js": "react",
    "react js": "react",
    "nodejs": "node.js",
    "node js": "node.js",
    "vuejs": "vue.js",
    "vue js": "vue.js",
    "angularjs": "angular",
    "angular.js": "angular",
    "nextjs": "next.js",
    "next js": "next.js",
    "expressjs": "express.js",
    "express js": "express.js",
    "ml": "machine learning",
    "dl": "deep learning",
    "nlp": "natural language processing",
    "cv": "computer vision",
    "ai": "artificial intelligence",
    "genai": "generative ai",
    "llm": "large language models",
    "llms": "large language models",
    "sklearn": "scikit-learn",
    "scikit learn": "scikit-learn",
    "tf": "tensorflow",
    "k8s": "kubernetes",
    "postgres": "postgresql",
    "postgre": "postgresql",
    "mongo": "mongodb",
    "ms sql": "sql server",
    "mssql": "sql server",
    "sql server 2008": "sql server",
    "mysql": "mysql",
    "powerbi": "power bi",
    "ms excel": "excel",
    "microsoft excel": "excel",
    "ms word": "microsoft word",
    "word": "microsoft word",
    "ms powerpoint": "powerpoint",
    "microsoft powerpoint": "powerpoint",
    "ms office": "microsoft office",
    "microsoft office 2003-2011": "microsoft office",
    "microsoft office software": "microsoft office",
    "ms access": "microsoft access",
    "microsoft access 2010": "microsoft access",
    "access": "microsoft access",
    "microsoft visio 2008-2010": "microsoft visio",
    "visual studio 2008-2010": "visual studio",
    "ms visual studio": "visual studio",
    "c languages": "c",
    "core java": "java",
    "java 1": "java",
    "java 2": "java",
    "web design 1": "web design",
    "web design 2": "web design",
    "amazon web services": "aws",
    "google cloud platform": "gcp",
    "google cloud": "gcp",
    "microsoft azure": "azure",
    "ci cd": "ci/cd",
    "continuous integration": "ci/cd",
    "oop": "object-oriented programming",
    "rest api": "rest apis",
    "restful api": "rest apis",
    "restful apis": "rest apis",
    "qa": "quality assurance",
    "qa testing": "quality assurance",
    "qa test": "quality assurance",
    "ui": "ui design",
    "ux": "ux design",
    "ui/ux": "ui/ux design",
    "accounts payables": "accounts payable",
    "accounts receivables": "accounts receivable",
    "verbal communication": "verbal communication skills",
    "problem-solving": "problem solving",
    "problem-solving skills": "problem solving",
    "leadership": "leadership skills",
    "strong leadership skills": "leadership skills",
}

# Non-skill generic noise tokens found in cv.csv and User-data-10000.csv
NOISE_SKILL_TOKENS = {
    "", "none", "null", "nan", "n/a", "[]",
    "com", "works", "cases", "client", "clients", "standard", "entry point",
    "basis", "forms", "edge", "mail", "type", "phone", "calculator",
    "cd-rom", "ibm-pc", "copier", "scanner", "monitors", "laptops",
    "windows 95", "windows 7", "pocket pc", "apple lion", "pages", "numbers",
    "progress", "written", "basic", "council", "profit", "materials",
}

# Role label consolidation map for dataset.csv (maps raw lowercased role -> canonical role)
CANONICAL_ROLE_MAP: Dict[str, str] = {
    "data scientist": "Data Scientist",
    "software engineer": "Software Engineer",
    "software developer": "Software Engineer",
    "product manager": "Product Manager",
    "data engineer": "Data Engineer",
    "data analyst": "Data Analyst",
    "ui engineer": "UI/UX Engineer",
    "ui designer": "UI/UX Designer",
    "ux designer": "UI/UX Designer",
    "ui/ux designer": "UI/UX Designer",
    "e-commerce specialist": "E-Commerce Specialist",
    "devops engineer": "DevOps Engineer",
    "machine learning engineer": "Machine Learning Engineer",
    "ai engineer": "Machine Learning Engineer",
    "ai researcher": "AI Researcher",
    "human resources specialist": "Human Resources Specialist",
    "hr specialist": "Human Resources Specialist",
    "digital marketing specialist": "Digital Marketing Specialist",
    "robotics engineer": "Robotics Engineer",
    "cloud architect": "Cloud Architect",
    "cloud engineer": "Cloud Engineer",
    "qa engineer": "QA Engineer",
    "blockchain developer": "Blockchain Developer",
    "mobile app developer": "Mobile App Developer",
    "full stack developer": "Full Stack Developer",
    "database administrator": "Database Administrator",
    "game developer": "Game Developer",
    "content writer": "Content Writer",
    "ar/vr developer": "AR/VR Developer",
    "cybersecurity analyst": "Cybersecurity Analyst",
    "cybersecurity specialist": "Cybersecurity Analyst",
    "business analyst": "Business Analyst",
    "data architect": "Data Architect",
    "it support specialist": "IT Support Specialist",
    "system administrator": "System Administrator",
    "network engineer": "System Administrator",
    "project manager": "Project Manager",
    "graphic designer": "UI/UX Designer",
}


def canonicalize_role(raw_role: str) -> str:
    """
    Maps raw role label from dataset.csv into a clean canonical career role label.
    """
    if not raw_role:
        return "Unknown"
    key = re.sub(r'\s+', ' ', raw_role.strip().lower())
    return CANONICAL_ROLE_MAP.get(key, raw_role.strip().title())


def parse_skill_list(raw_val: str) -> List[str]:
    """
    Safely parses a JSON array string, Python list literal string, or comma-separated string
    into a clean list of standardized, deduplicated skills.
    """
    if not raw_val or not raw_val.strip():
        return []
    val = raw_val.strip()
    if val in ("[]", "nan", "None", "null"):
        return []

    parsed: List[str] = []
    if val.startswith("[") and val.endswith("]"):
        try:
            parsed = json.loads(val)
        except Exception:
            try:
                parsed = ast.literal_eval(val)
            except Exception:
                inner = val[1:-1]
                parsed = [x.strip(" '\"") for x in inner.split(",")]
    else:
        parsed = [x.strip(" '\"") for x in val.split(",")]

    cleaned_skills: List[str] = []
    seen = set()
    for item in parsed:
        if not isinstance(item, str):
            continue
        s = re.sub(r'\s+', ' ', item.strip().lower())
        s = s.strip(".,;:'\"()[]{}")
        if not s or len(s) < 2 or len(s) > 55:
            continue
        if s in NOISE_SKILL_TOKENS or s.isdigit():
            continue
        s = SKILL_SYNONYMS.get(s, s)
        if s in NOISE_SKILL_TOKENS:
            continue
        if s not in seen:
            seen.add(s)
            cleaned_skills.append(s)

    return cleaned_skills


def categorize_skill(skill: str) -> str:
    """
    Assigns a standardized skill to one of 6 canonical skill domains.
    """
    s = skill.lower()
    if any(k in s for k in (
        "python", "java", "c++", "c#", "javascript", "typescript", "golang", "rust",
        "ruby", "php", "swift", "kotlin", "scala", "sql", "r ", "bash", "perl",
        "matlab", "verilog", "vb.net", "asp.net", "html", "css", "programming",
        "algorithms", "data structures", "object-oriented", "software development",
        "software engineering", "api", "rest apis", "graphql", "microservices"
    )):
        return "Programming & Software Engineering"

    if any(k in s for k in (
        "machine learning", "deep learning", "data science", "data analysis",
        "data analytics", "artificial intelligence", "generative ai", "nlp",
        "natural language processing", "computer vision", "tensorflow", "pytorch",
        "scikit-learn", "keras", "pandas", "numpy", "scipy", "spark", "hadoop",
        "hive", "mapreduce", "big data", "tableau", "power bi", "sas", "statistics",
        "statistical", "data visualization", "data mining", "etl", "data warehouse",
        "snowflake", "databricks", "airflow", "llm", "neural network"
    )):
        return "Data Science, AI & Analytics"

    if any(k in s for k in (
        "react", "angular", "vue", "node.js", "next.js", "express", "django",
        "flask", "fastapi", "spring", "laravel", "flutter", "react native",
        "ios", "android", "frontend", "front-end", "backend", "back-end",
        "full stack", "web design", "ui", "ux", "figma", "tailwind", "bootstrap"
    )):
        return "Web, Mobile & UI/UX"

    if any(k in s for k in (
        "aws", "azure", "gcp", "cloud", "docker", "kubernetes", "terraform",
        "ansible", "jenkins", "ci/cd", "devops", "linux", "unix", "git", "github",
        "gitlab", "network", "security", "cybersecurity", "firewall", "active directory",
        "cisco", "system administration", "database", "postgresql", "mysql", "mongodb",
        "oracle", "redis", "sql server", "hdfs", "yarn", "jira", "scrum", "agile",
        "quality assurance", "testing", "selenium", "junit"
    )):
        return "Cloud, DevOps, DB & QA"

    if any(k in s for k in (
        "communication", "leadership", "teamwork", "collaboration", "problem solving",
        "critical thinking", "time management", "negotiation", "adaptability",
        "presentation", "interpersonal", "mentoring", "coaching", "conflict resolution",
        "decision making", "creativity", "innovation", "accountability", "work ethic",
        "emotional intelligence", "active listening"
    )):
        return "Soft & Professional Skills"

    return "Business, Finance & Domain Skills"

