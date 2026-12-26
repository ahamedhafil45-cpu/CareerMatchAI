# CareerMatch AI — Python FastAPI Backend

Modular FastAPI backend serving the trained Stage 6 Machine Learning & NLP models and managing persistent user storage via an Excel Workbook (`backend/storage/careermatch_database.xlsx`).

## 1. Directory Structure
```text
backend/
├── app/
│   ├── main.py                  # FastAPI application entrypoint & CORS setup
│   ├── config.py                # Environment configuration
│   ├── api/
│   │   ├── deps.py              # JWT & header authentication dependencies
│   │   └── routes/
│   │       ├── auth.py          # /api/v1/auth (register, login, me)
│   │       ├── resume.py        # /api/v1/analyze-resume & /api/v1/resume/analyze
│   │       ├── jobs.py          # /api/v1/recommend, /api/v1/jobs, /api/v1/jobs/match-score
│   │       ├── skill_gap.py     # /api/v1/skill-gap/analyze & /api/v1/skill-gap/roles
│   │       ├── suggestions.py   # /api/v1/suggestions/generate
│   │       ├── history.py       # /api/v1/analysis-history & /api/v1/history/{id}
│   │       └── dashboard.py     # /api/v1/dashboard/summary
│   ├── services/
│   │   ├── resume_service.py    # End-to-end PDF extraction & ML role/domain/skill analysis
│   │   ├── job_service.py       # Hybrid content-based job recommendation service
│   │   ├── matching_service.py  # Transparent multi-factor job match scoring service
│   │   ├── skill_gap_service.py # Role benchmark skill gap & learning plan service
│   │   ├── suggestion_service.py# 6-Dimension NLP resume diagnostic service
│   │   └── history_service.py   # Excel history & live Dashboard KPI aggregation
│   ├── ml/
│   │   └── model_loader.py      # Singleton loader for ml_training/models/ artifacts
│   ├── database/
│   │   └── excel_manager.py     # Thread-safe atomic OpenPyXL Excel workbook manager
│   ├── schemas/
│   │   └── api_schemas.py       # Pydantic v2 request/response schemas
│   └── utils/
│       ├── security.py          # PBKDF2-HMAC-SHA256 password hashing & PyJWT tokens
│       └── pdf_extractor.py     # PyMuPDF text & structure extraction
├── storage/
│   └── resumes/
├── requirements.txt
├── .env.example
└── README.md
```

## 2. Installation & Startup Commands
From the project root (`CareerMatch Ai`):
```powershell
pip install -r backend/requirements.txt
python -m uvicorn backend.app.main:app --host 0.0.0.0 --port 8000 --reload
```

Interactive Swagger UI documentation is available at:
- `http://localhost:8000/docs`

