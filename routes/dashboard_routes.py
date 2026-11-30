from typing import Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from controllers.dashboard_controller import DashboardController
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])

@router.get("/stats")
def get_dashboard_stats(
    current_user: Optional[User] = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return DashboardController.get_stats(db, current_user)

@router.get("/work-hours")
def get_work_hours_dashboard(
    month: Optional[int] = Query(None, ge=1, le=12),
    year: Optional[int] = Query(None, ge=2000, le=2100),
    user_id: Optional[str] = Query(None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return DashboardController.get_work_hours_dashboard(current_user, db, month, year, user_id)

@router.get("/user-activity")
def get_user_activity(
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return DashboardController.get_user_activity(db)
