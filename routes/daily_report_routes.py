from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User
from models.daily_report import DailyReport
from controllers.daily_report_controller import DailyReportController
from utils.security import get_current_user

router = APIRouter(prefix="/daily-reports", tags=["Daily Reports"])

@router.post("")
def submit_report(data: DailyReport, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return DailyReportController.submit_report(data, current_user, db)

@router.get("")
def list_reports(
    date: Optional[str] = None,
    user_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return DailyReportController.list_reports(current_user, db, date, user_id)

@router.get("/{report_id}")
def get_report(report_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return DailyReportController.get_report_by_id(report_id, db)
