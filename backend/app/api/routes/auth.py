"""
CareerMatch AI — Authentication Routes (/api/v1/auth)
"""

from fastapi import APIRouter, Depends, HTTPException, status
from backend.app.schemas.api_schemas import UserRegisterRequest, UserLoginRequest, AuthTokenResponse
from backend.app.database.excel_manager import excel_manager
from backend.app.utils.security import create_access_token
from backend.app.api.deps import require_authenticated_user

router = APIRouter(prefix="/auth", tags=["Authentication"])


@router.post("/register", response_model=AuthTokenResponse, status_code=status.HTTP_201_CREATED)
def register_user(payload: UserRegisterRequest):
    if "@" not in payload.email:
        raise HTTPException(status_code=400, detail="Invalid email address.")
    existing = excel_manager.get_user_by_email(payload.email)
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists.")

    user = excel_manager.register_or_get_user(
        full_name=payload.full_name,
        email=payload.email,
        password=payload.password,
        target_role=payload.target_role,
    )
    token = create_access_token(
        user_id=user["user_id"],
        email=user["email"],
        full_name=user["full_name"],
    )
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return {"access_token": token, "token_type": "bearer", "user": safe_user}


@router.post("/login", response_model=AuthTokenResponse)
def login_user(payload: UserLoginRequest):
    user = excel_manager.authenticate_user(payload.email, payload.password)
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password.",
        )
    token = create_access_token(
        user_id=user["user_id"],
        email=user["email"],
        full_name=user.get("full_name", ""),
    )
    safe_user = {k: v for k, v in user.items() if k != "password_hash"}
    return {"access_token": token, "token_type": "bearer", "user": safe_user}


@router.get("/me")
def get_current_user_profile(current_user: dict = Depends(require_authenticated_user)):
    return {"user": current_user}

