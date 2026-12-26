"""
Reusable text normalization, PII redaction, and leakage-removal utilities
for CareerMatch AI (Stage 3 Preprocessing).
"""

import re
from typing import Tuple, List

# Compiled regex patterns for PII & noise removal
EMAIL_RE = re.compile(r'\[?[a-zA-Z0-9_.+-]+@[a-zA-Z0-9-]+\.[a-zA-Z0-9-.]+\]?(?:\(mailto:[^)]+\))?', re.IGNORECASE)
MAILTO_MD_RE = re.compile(r'\[([^\]]+)\]\(mailto:[^)]+\)', re.IGNORECASE)
URL_MD_RE = re.compile(r'\[([^\]]+)\]\(https?://[^)]+\)', re.IGNORECASE)
RAW_URL_RE = re.compile(r'https?://\S+|www\.\S+', re.IGNORECASE)
PHONE_RE = re.compile(
    r'(?:(?:\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4})\b'
)
APPLY_HERE_RE = re.compile(r'APPLY\s+HERE\s*', re.IGNORECASE)

# LLM preamble patterns present in dataset.csv
LLM_PREAMBLE_RE = re.compile(
    r"^(?:here(?:'s|\s+is)\s+a\s+(?:professional\s+)?resume\s+for\s+[^:\n]+:?)\s*",
    re.IGNORECASE | re.MULTILINE,
)

# Contact block lines in synthetic resumes
CONTACT_LINE_RE = re.compile(
    r'^\s*(?:\*|-|\u2022)?\s*(?:email|phone|address|linkedin|github|portfolio|location|contact\s+information)\s*:.*$',
    re.IGNORECASE | re.MULTILINE,
)

# Degree extraction patterns for job descriptions
DEGREE_PATTERNS = [
    (re.compile(r"\b(?:ph\.?d\.?|doctorate|doctoral)\b", re.I), "Ph.D."),
    (re.compile(r"\b(?:m\.?b\.?a\.?|master\s+of\s+business\s+administration)\b", re.I), "MBA"),
    (re.compile(r"\b(?:m\.?s\.?|m\.?sc\.?|m\.?tech\.?|master(?:'s)?(?:\s+degree)?)\b", re.I), "Master's Degree"),
    (re.compile(r"\b(?:b\.?s\.?|b\.?sc\.?|b\.?tech\.?|b\.?e\.?|b\.?a\.?|b\.?b\.?a\.?|bachelor(?:'s)?(?:\s+degree)?|four-year\s+degree|undergraduate\s+degree)\b", re.I), "Bachelor's Degree"),
    (re.compile(r"\b(?:associate(?:'s)?\s+degree|diploma|certification)\b", re.I), "Associate Degree / Certification"),
    (re.compile(r"\b(?:high\s+school\s+diploma|ged)\b", re.I), "High School Diploma"),
]

# Experience extraction regex from job descriptions
YEARS_RANGE_RE = re.compile(
    r'\b(\d{1,2})\s*(?:\+|to|-|–)?\s*(\d{1,2})?\s*\+?\s*years?\s+(?:of\s+)?(?:relevant\s+|professional\s+|work\s+|industry\s+|related\s+)?experience\b',
    re.IGNORECASE,
)


def redact_pii(text: str) -> Tuple[str, int, int]:
    """
    Removes email addresses, phone numbers, URLs, and contact lines from text.
    Returns (cleaned_text, email_count_removed, phone_count_removed).
    """
    if not text:
        return "", 0, 0

    emails_found = len(EMAIL_RE.findall(text))
    phones_found = len(PHONE_RE.findall(text))

    cleaned = MAILTO_MD_RE.sub(' ', text)
    cleaned = EMAIL_RE.sub(' ', cleaned)
    cleaned = URL_MD_RE.sub(r'\1', cleaned)
    cleaned = RAW_URL_RE.sub(' ', cleaned)
    cleaned = PHONE_RE.sub(' ', cleaned)
    cleaned = APPLY_HERE_RE.sub(' ', cleaned)
    cleaned = CONTACT_LINE_RE.sub(' ', cleaned)

    return cleaned, emails_found, phones_found


def strip_cv_target_prefix(resume_text: str) -> str:
    """
    Removes the synthetic 'Target position: <Role> Objective:' prefix from cv.csv resume_text
    so the misleading target_position is not leaked into the resume body.
    """
    if not resume_text:
        return ""
    cleaned = re.sub(
        r'^\s*Target\s+position\s*:\s*[^\n]*?(?=\bObjective\s*:|\bSummary\s*:|\bSkills\s*:|\n|$)',
        '',
        resume_text,
        flags=re.IGNORECASE,
    )
    return cleaned.strip()


def strip_dataset_role_leakage(resume_text: str, raw_role: str, canonical_role: str) -> Tuple[str, bool]:
    """
    Removes LLM preamble ('Here's a professional resume for...'), candidate name/title header,
    and literal occurrences of the target role string from dataset.csv Resume text to prevent
    target leakage during supervised classification.
    Returns (leakage_free_text, had_literal_role_leakage).
    """
    if not resume_text:
        return "", False

    had_leakage = False
    if raw_role and raw_role.lower() in resume_text.lower():
        had_leakage = True

    # 1. Remove LLM preamble
    cleaned = LLM_PREAMBLE_RE.sub('', resume_text.strip())

    # 2. Remove PII and contact lines
    cleaned, _, _ = redact_pii(cleaned)

    # 3. Mask literal occurrences of raw_role and canonical_role (and common variants)
    roles_to_mask = set()
    for r in (raw_role, canonical_role):
        if r and len(r.strip()) >= 3:
            roles_to_mask.add(r.strip())
            # Also add singular/plural or slash parts if applicable
            if '/' in r:
                for part in r.split('/'):
                    if len(part.strip()) >= 3:
                        roles_to_mask.add(part.strip())

    # Sort longest first
    for role_str in sorted(roles_to_mask, key=len, reverse=True):
        pattern = re.compile(re.escape(role_str), re.IGNORECASE)
        cleaned = pattern.sub(' ', cleaned)

    # 4. Clean markdown formatting symbols while keeping technical punctuation (+, #, ., /)
    cleaned = re.sub(r'[*_`~>|]+', ' ', cleaned)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()

    # 5. Second pass after whitespace normalization so hyphen/newline-split role strings are also masked
    for role_str in sorted(roles_to_mask, key=len, reverse=True):
        pattern = re.compile(re.escape(role_str), re.IGNORECASE)
        cleaned = pattern.sub(' ', cleaned)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    return cleaned, had_leakage


def normalize_for_ml(text: str) -> str:
    """
    Normalizes resume or job description text for NLP vectorization while preserving
    technical tokens such as C++, C#, .NET, Node.js, React.js, CI/CD, scikit-learn.
    """
    if not text:
        return ""
    cleaned, _, _ = redact_pii(text)
    cleaned = re.sub(r'[*_`~>|•\u2022\u2013\u2014]+', ' ', cleaned)
    # Keep alphanumeric, spaces, and technical symbols (+, #, ., /, -)
    cleaned = re.sub(r'[^a-zA-Z0-9\s\+\#\./\-]', ' ', cleaned)
    cleaned = re.sub(r'\s+', ' ', cleaned).strip()
    return cleaned


def extract_job_education_requirement(job_description: str) -> str:
    """
    Extracts structured degree requirement from a raw job description.
    """
    if not job_description:
        return "Not Specified"
    found: List[str] = []
    for regex, label in DEGREE_PATTERNS:
        if regex.search(job_description) and label not in found:
            found.append(label)
    return ", ".join(found) if found else "Bachelor's Degree or Equivalent Experience"


def sanitize_years_required(raw_years_str: str, job_title: str, job_description: str) -> Tuple[float, bool]:
    """
    Clamps unrealistic years_required values (> 15 years) in job.csv by re-extracting
    experience requirements from job_description or inferring from seniority level.
    Returns (cleaned_years, was_corrected).
    """
    try:
        val = float(raw_years_str)
    except (ValueError, TypeError):
        val = 0.0

    if 0.0 <= val <= 15.0:
        return round(val, 1), False

    # Try regex extraction from job_description
    matches = YEARS_RANGE_RE.findall(job_description or "")
    for m in matches:
        try:
            low = float(m[0])
            if 0.0 <= low <= 15.0:
                return round(low, 1), True
        except (ValueError, TypeError):
            pass

    # Infer fallback from job_title seniority
    title_lower = (job_title or "").lower()
    if any(k in title_lower for k in ('director', 'vp', 'vice president', 'chief', 'head of', 'principal')):
        return 8.0, True
    if any(k in title_lower for k in ('senior', 'sr.', 'sr ', 'lead', 'manager', 'architect')):
        return 5.0, True
    if any(k in title_lower for k in ('junior', 'jr.', 'intern', 'trainee', 'entry', 'associate', 'fresher')):
        return 1.0, True
    return 3.0, True

