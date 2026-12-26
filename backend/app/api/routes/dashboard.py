"""
CareerMatch AI — Dashboard Statistics Routes (/api/v1/dashboard)
Returns actual stored metrics from the Excel Workbook Database (zero/empty state if no records exist).
"""

from fastapi import APIRouter, Depends
from backend.app.services.history_service import get_dashboard_statistics
from backend.app.api.deps import get_current_user_optional

router = APIRouter(prefix="/dashboard", tags=["Dashboard Analytics"])


@router.get("")
@router.get("/summary")
def get_user_dashboard_summary(current_user: dict = Depends(get_current_user_optional)):
    return get_dashboard_statistics(current_user["email"])

