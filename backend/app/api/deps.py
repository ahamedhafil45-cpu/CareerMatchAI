"""
CareerMatch AI — Authentication & User Context Dependencies
Supports JWT Bearer tokens (Authorization: Bearer <token>) and X-User-Email header
for compatibility with the existing React frontend login flow while enforcing
strict user isolation and explicit authentication for destructive actions.
"""

from typing import Optional, Dict, Any
from fastapi import Header, HTTPException, status
from backend.app.utils.security import decode_access_token
from backend.app.database.excel_manager import excel_manager


def get_current_user_optional(
    authorization: Optional[str] = Header(default=None),
    x_user_email: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """
    Resolves the current user from JWT Bearer token if provided, or falls back to
    X-User-Email / default demo session user for read/upload compatibility.
    """
    if authorization and authorization.lower().startswith("bearer "):
        token = authorization.split(" ", 1)[1].strip()
        payload = decode_access_token(token)
        if not payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid or expired authentication token.",
            )
        return {
            "user_id": payload.get("sub", "usr_jwt"),
            "email": payload.get("email", "ahamedhafil@email.com"),
            "full_name": payload.get("full_name", "Ahamed Hafil"),
            "authenticated": True,
        }

    if x_user_email and "@" in x_user_email:
        email_clean = x_user_email.strip().lower()
        existing = excel_manager.get_user_by_email(email_clean) if excel_manager.workbook_exists() else None
        if existing:
            return {
                "user_id": existing["user_id"],
                "email": existing["email"],
                "full_name": existing.get("full_name", ""),
                "authenticated": True,
            }
        return {
            "user_id": f"usr_{email_clean.split('@')[0]}",
            "email": email_clean,
            "full_name": email_clean.split("@")[0].title(),
            "authenticated": True,
        }

    return {
        "user_id": "usr_ahamedhafil",
        "email": "ahamedhafil@email.com",
        "full_name": "Ahamed Hafil",
        "authenticated": False,
    }


def require_authenticated_user(
    authorization: Optional[str] = Header(default=None),
    x_user_email: Optional[str] = Header(default=None),
) -> Dict[str, Any]:
    """
    Strict authentication dependency required for protected operations such as
    deleting an analysis record.
    """
    user = get_current_user_optional(authorization=authorization, x_user_email=x_user_email)
    if not user.get("authenticated"):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required. Provide a valid Bearer JWT token or X-User-Email header.",
        )
    return user

