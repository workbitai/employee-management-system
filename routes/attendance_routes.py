from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from models.attendance import Attendance, ManualCheckinUpdate, ManualCheckoutUpdate
from controllers.attendance_controller import AttendanceController
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/attendance", tags=["Attendance"])

@router.get("")
def get_attendance(
    date: Optional[str] = None,
    month: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return AttendanceController.get_attendance_list(current_user, db, date, month)

@router.get("/today")
def get_today_attendance(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    record = AttendanceController.get_today_record(current_user.id, db)
    return record.to_dict() if record else None

@router.post("/check-in")
def check_in(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AttendanceController.check_in(current_user, db)

@router.post("/check-out")
def check_out(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AttendanceController.check_out(current_user, db)

@router.post("/manual-checkout")
def manual_checkout(
    data: ManualCheckoutUpdate,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return AttendanceController.manual_checkout(data, current_user, db)

@router.post("/manual-checkin")
def manual_checkin(
    data: ManualCheckinUpdate,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return AttendanceController.manual_checkin(data, current_user, db)
