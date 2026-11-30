from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from controllers.payroll_controller import PayrollController
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/payroll", tags=["Payroll"])

@router.get("/{month}")
def get_monthly_payroll(
    month: str,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return PayrollController.get_monthly_payroll(month, db)

@router.post("/finalize")
def finalize_payroll(
    data: dict,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return PayrollController.finalize_payroll(data, current_user, db)
