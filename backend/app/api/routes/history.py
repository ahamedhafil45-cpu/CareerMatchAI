"""
CareerMatch AI — Analysis History Routes
Supports both the existing frontend contract (/api/v1/analysis-history and /api/v1/analysis/{id})
and the modular /api/v1/history routes.
"""

from fastapi import APIRouter, Depends, HTTPException, status
from backend.app.services.history_service import (
    get_user_analysis_history,
    get_single_analysis_detail,
    delete_user_analysis,
)
from backend.app.api.deps import get_current_user_optional, require_authenticated_user

router = APIRouter(tags=["Feature 6: Analysis History"])


@router.get("/analysis-history")
def list_history_frontend_contract(current_user: dict = Depends(get_current_user_optional)):
    """
    Matches src/services/api.js contract: GET /api/v1/analysis-history
    """
    return get_user_analysis_history(current_user["email"])


@router.get("/history")
def list_history_standard(current_user: dict = Depends(get_current_user_optional)):
    """
    Retrieves all stored resume analysis records for the current user.
    """
    return get_user_analysis_history(current_user["email"])


@router.get("/analysis/{analysis_id}")
def get_analysis_detail_frontend_contract(
    analysis_id: str,
    current_user: dict = Depends(get_current_user_optional),
):
    """
    Matches src/services/api.js contract: GET /api/v1/analysis/{id}
    """
    record = get_single_analysis_detail(analysis_id, user_email=current_user["email"])
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis record '{analysis_id}' not found.")
    return record


@router.get("/history/{analysis_id}")
def get_analysis_detail_standard(
    analysis_id: str,
    current_user: dict = Depends(get_current_user_optional),
):
    record = get_single_analysis_detail(analysis_id, user_email=current_user["email"])
    if not record:
        raise HTTPException(status_code=404, detail=f"Analysis record '{analysis_id}' not found.")
    return record


@router.delete("/history/{analysis_id}")
def delete_analysis_record(
    analysis_id: str,
    current_user: dict = Depends(require_authenticated_user),
):
    """
    Deletes a specific analysis record only through an explicit authenticated request.
    """
    try:
        deleted = delete_user_analysis(analysis_id, user_email=current_user["email"])
    except PermissionError as pe:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail=str(pe))
    if not deleted:
        raise HTTPException(status_code=404, detail=f"Analysis record '{analysis_id}' not found.")
    return {"status": "deleted", "analysis_id": analysis_id, "user_email": current_user["email"]}

