"""
CareerMatch AI — FastAPI Main Application Entrypoint
"""

import os
import threading
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.config import settings
from backend.app.ml.model_loader import model_registry
from backend.app.database.excel_manager import excel_manager, SHEET_SCHEMAS
from backend.app.api.routes import (
    auth,
    resume,
    jobs,
    skill_gap,
    suggestions,
    history,
    dashboard,
)


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Initialize Excel workbook immediately so auth & data routes are ready without delay
    excel_manager.ensure_workbook_initialized()
    # Ensure default portal account exists in Users sheet
    excel_manager.register_or_get_user(
        full_name="Ahamed Hafil",
        email="ahamedhafil@email.com",
        password="CareerMatch@2026",
        target_role="Data Scientist",
    )
    # Preload Stage 6 ML models in a background thread so cold-start auth is never blocked
    threading.Thread(target=model_registry.load_all, daemon=True).start()
    yield


app = FastAPI(
    title=settings.APP_NAME,
    version=settings.APP_VERSION,
    description=(
        "CareerMatch AI — Production FastAPI Backend powering AI Resume Analysis, "
        "Smart Job Recommendation, Calibrated Job Match Scoring, Skill Gap Analysis, "
        "Resume Improvement Suggestions, Analysis History, and Excel Workbook Storage."
    ),
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)

# CORS middleware supporting configured frontend origins, Vercel deployments, and local dev
cors_origin_regex = os.getenv(
    "CORS_ALLOW_ORIGIN_REGEX",
    r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$|^https://[a-zA-Z0-9-]+\.vercel\.app$",
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ALLOWED_ORIGINS,
    allow_origin_regex=cors_origin_regex,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Authorization", "Content-Type", "X-User-Email"],
)

# Register all /api/v1 routers
app.include_router(auth.router, prefix=settings.API_V1_PREFIX)
app.include_router(resume.router, prefix=settings.API_V1_PREFIX)
app.include_router(jobs.router, prefix=settings.API_V1_PREFIX)
app.include_router(skill_gap.router, prefix=settings.API_V1_PREFIX)
app.include_router(suggestions.router, prefix=settings.API_V1_PREFIX)
app.include_router(history.router, prefix=settings.API_V1_PREFIX)
app.include_router(dashboard.router, prefix=settings.API_V1_PREFIX)


@app.api_route("/", methods=["GET", "HEAD"], tags=["System Health"])
def root_status():
    return {
        "status": "ok",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "health": "/health",
        "docs": "/docs",
    }


@app.get("/health", tags=["System Health"])
@app.get(f"{settings.API_V1_PREFIX}/health", tags=["System Health"])
def health_check():
    model_registry.load_all()
    return {
        "status": "healthy",
        "service": settings.APP_NAME,
        "version": settings.APP_VERSION,
        "models_loaded": model_registry.loaded,
        "indexed_jobs_count": len(model_registry.job_recommender_index.get("jobs", [])),
        "curated_skills_count": len(model_registry.canonical_skills),
        "benchmarked_roles_count": len(model_registry.role_skill_benchmarks),
        "excel_workbook_path": excel_manager.workbook_path,
        "excel_workbook_initialized": excel_manager.workbook_exists(),
        "excel_sheets_schema": list(SHEET_SCHEMAS.keys()),
    }

