"""
CareerMatch AI — Backend Configuration
Loads environment variables safely from .env or system environment.
"""

import os
from dotenv import load_dotenv

CURRENT_DIR = os.path.dirname(os.path.abspath(__file__))
BACKEND_DIR = os.path.abspath(os.path.join(CURRENT_DIR, ".."))
PROJECT_ROOT = os.path.abspath(os.path.join(BACKEND_DIR, ".."))

# Load backend/.env if present
load_dotenv(os.path.join(BACKEND_DIR, ".env"))


class Settings:
    APP_NAME: str = os.getenv("APP_NAME", "CareerMatch AI API")
    APP_VERSION: str = os.getenv("APP_VERSION", "1.0.0")
    API_V1_PREFIX: str = os.getenv("API_V1_PREFIX", "/api/v1")

    JWT_SECRET_KEY: str = os.getenv(
        "JWT_SECRET_KEY", "careermatch-ai-dev-secret-change-in-production-2026"
    )
    JWT_ALGORITHM: str = os.getenv("JWT_ALGORITHM", "HS256")
    JWT_ACCESS_TOKEN_EXPIRE_MINUTES: int = int(
        os.getenv("JWT_ACCESS_TOKEN_EXPIRE_MINUTES", "1440")
    )

    CORS_ALLOWED_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ALLOWED_ORIGINS",
            "http://localhost:5173,http://localhost:5174,http://127.0.0.1:5173,http://127.0.0.1:5174",
        ).split(",")
        if origin.strip()
    ]

    MAX_UPLOAD_SIZE_MB: int = int(os.getenv("MAX_UPLOAD_SIZE_MB", "10"))
    MAX_UPLOAD_SIZE_BYTES: int = MAX_UPLOAD_SIZE_MB * 1024 * 1024

    PROJECT_ROOT_DIR: str = PROJECT_ROOT
    MODELS_ROOT_DIR: str = os.path.join(
        PROJECT_ROOT, os.getenv("MODELS_ROOT_DIR", "ml_training/models")
    )
    STORAGE_DIR: str = os.path.join(BACKEND_DIR, "storage")
    RESUME_UPLOAD_DIR: str = os.path.join(
        PROJECT_ROOT,
        os.getenv("RESUME_UPLOAD_DIR", "backend/storage/resumes"),
    )
    EXCEL_DB_PATH: str = os.path.join(
        PROJECT_ROOT,
        os.getenv("EXCEL_DB_PATH", "backend/storage/careermatch_database.xlsx"),
    )


settings = Settings()

