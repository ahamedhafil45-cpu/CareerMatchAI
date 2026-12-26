"""
CareerMatch AI — PDF Resume Text & Structure Extractor
Uses PyMuPDF (fitz) to validate PDF files, extract text across pages,
detect scanned/image-only PDFs gracefully, and parse structured resume metadata
(education, years of experience, projects, sections).
"""

import re
from typing import Dict, Any, List, Tuple
from backend.app.config import settings

try:
    import pymupdf as fitz  # PyMuPDF 1.24+ / 2.x
except ImportError:
    try:
        import fitz  # Legacy PyMuPDF
    except ImportError:
        fitz = None

DEGREE_EXTRACT_RE = re.compile(
    r"\b(?:Ph\.?D\.?|Doctorate|M\.?B\.?A\.?|Master\s+of\s+[A-Za-z\s&]+|M\.?S\.?|M\.?Sc\.?|M\.?Tech\.?|B\.?Tech\.?|B\.?E\.?|B\.?S\.?|B\.?Sc\.?|B\.?A\.?|B\.?B\.?A\.?|Bachelor\s+of\s+[A-Za-z\s&]+|Associate\s+Degree|Diploma)\b[^\n.;]{0,70}",
    re.IGNORECASE,
)

YEARS_EXP_RE = re.compile(
    r"\b(\d{1,2}(?:\.\d)?)\s*\+?\s*years?\s+(?:of\s+)?(?:professional\s+|relevant\s+|industry\s+|work\s+|hands-on\s+)?experience\b",
    re.IGNORECASE,
)


def validate_and_extract_pdf(file_bytes: bytes, filename: str) -> Tuple[str, Dict[str, Any]]:
    """
    Validates PDF file type, size, header signature, and extracts text using PyMuPDF.
    Raises ValueError with clear, user-facing diagnostics if invalid, corrupted, or scanned/empty.
    """
    if not filename or not filename.lower().endswith(".pdf"):
        raise ValueError("Invalid file format. Only PDF (.pdf) resume files are accepted.")

    if not file_bytes or len(file_bytes) == 0:
        raise ValueError("Uploaded PDF file is empty (0 bytes).")

    if len(file_bytes) > settings.MAX_UPLOAD_SIZE_BYTES:
        raise ValueError(
            f"Uploaded file exceeds maximum allowed size of {settings.MAX_UPLOAD_SIZE_MB} MB."
        )

    if not file_bytes.startswith(b"%PDF"):
        raise ValueError("Invalid or corrupted PDF file header. Please upload a valid PDF document.")

    if fitz is None:
        raise RuntimeError(
            "PyMuPDF (fitz) is not installed in the backend Python environment. Run: pip install PyMuPDF"
        )

    try:
        doc = fitz.open(stream=file_bytes, filetype="pdf")
    except Exception as exc:
        raise ValueError(f"Corrupted or unreadable PDF document: {exc}") from exc

    page_count = len(doc)
    if page_count == 0:
        doc.close()
        raise ValueError("The uploaded PDF contains 0 pages.")

    pages_text: List[str] = []
    for page in doc:
        page_str = page.get_text("text") or ""
        if page_str.strip():
            pages_text.append(page_str.strip())
    doc.close()

    full_text = "\n\n".join(pages_text).strip()
    word_count = len(full_text.split())

    if word_count < 15:
        raise ValueError(
            "Unable to extract sufficient selectable text from this PDF (fewer than 15 words detected). "
            "This file appears to be a scanned image PDF without a text layer, and OCR is not enabled. "
            "Please upload a text-selectable PDF exported from Word, Google Docs, or LaTeX."
        )

    metadata = parse_resume_structure(full_text, page_count, len(file_bytes))
    return full_text, metadata


def parse_resume_structure(full_text: str, page_count: int = 1, file_size_bytes: int = 0) -> Dict[str, Any]:
    """
    Extracts structured education entries, estimated years of experience, and project lines
    from raw resume text without fabricating unseen information.
    """
    degrees_found = []
    seen_deg = set()
    for m in DEGREE_EXTRACT_RE.finditer(full_text):
        val = re.sub(r"\s+", " ", m.group(0).strip(" ,;-•*"))
        if val.lower() not in seen_deg and len(val) >= 3:
            seen_deg.add(val.lower())
            degrees_found.append(val)

    years_exp = 0.0
    exp_matches = YEARS_EXP_RE.findall(full_text)
    if exp_matches:
        try:
            years_exp = max(float(x) for x in exp_matches if 0.0 <= float(x) <= 35.0)
        except ValueError:
            years_exp = 0.0
    else:
        # Fallback: check year ranges in text (e.g., 2020 - 2024 or 2021 - Present)
        yr_spans = re.findall(r"\b(20\d{2})\s*(?:-|–|to)\s*(20\d{2}|present|current)\b", full_text, re.I)
        total_span = 0.0
        for start_y, end_y in yr_spans:
            s_val = int(start_y)
            e_val = 2026 if end_y.lower() in ("present", "current") else int(end_y)
            if 2000 <= s_val <= e_val <= 2026:
                total_span = max(total_span, float(e_val - s_val))
        years_exp = min(20.0, total_span)

    # Extract project lines if a Projects section exists
    projects_extracted: List[str] = []
    proj_sec = re.search(
        r"\b(?:projects|personal\s+projects|academic\s+projects|key\s+projects)\b[:\s]*([\s\S]{20,800}?)(?:\n\s*[A-Z][A-Z\s&/]{3,}\n|$)",
        full_text,
        re.IGNORECASE,
    )
    if proj_sec:
        lines = [
            re.sub(r"^[\s•\-\*]+", "", ln).strip()
            for ln in proj_sec.group(1).splitlines()
            if len(ln.strip()) > 15
        ]
        projects_extracted = lines[:5]

    return {
        "page_count": page_count,
        "file_size_bytes": file_size_bytes,
        "word_count": len(full_text.split()),
        "education_extracted": degrees_found[:4] if degrees_found else ["Not explicitly specified in text"],
        "estimated_years_experience": round(years_exp, 1),
        "projects_extracted": projects_extracted,
    }

