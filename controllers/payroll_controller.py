from typing import List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException
from sqlalchemy.orm import Session
from models.user import UserModel, User
from models.attendance import AttendanceModel
from models.payroll import PayrollEntryModel
from utils.time_calc import _calculate_attendance_total_hours

class PayrollController:
    @staticmethod
    def get_monthly_payroll(month_str: str, db: Session) -> List[dict]:
        # month_str format: "YYYY-MM"
        try:
            parts = month_str.split("-")
            year, month = int(parts[0]), int(parts[1])
            month_start = datetime(year, month, 1, tzinfo=timezone.utc)
            if month == 12:
                month_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
            else:
                month_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
        except Exception:
            raise HTTPException(status_code=400, detail="Invalid month format, expected YYYY-MM")

        users = db.query(UserModel).filter(UserModel.is_active == True).all()
        payroll_list = []

        for u in users:
            # Fetch attendance in this month
            attendance_records = db.query(AttendanceModel).filter(
                AttendanceModel.user_id == u.id,
                AttendanceModel.date >= month_start,
                AttendanceModel.date < month_end
            ).all()

            total_hours = sum(_calculate_attendance_total_hours(a.to_dict()) for a in attendance_records)
            hourly_rate = u.hourly_rate or ((u.salary / 160.0) if u.salary else 0.0)
            base_salary = u.salary or (total_hours * hourly_rate)

            # Check if payroll entry already exists
            entry = db.query(PayrollEntryModel).filter(
                PayrollEntryModel.user_id == u.id,
                PayrollEntryModel.month == month_str
            ).first()

            if entry:
                entry_dict = entry.to_dict()
            else:
                entry_dict = {
                    "id": None,
                    "user_id": u.id,
                    "user_name": u.name,
                    "month": month_str,
                    "hourly_rate": round(hourly_rate, 2),
                    "approved_hours": round(total_hours, 2),
                    "pending_hours": 0.0,
                    "manual_adjustment_hours": 0.0,
                    "manual_adjustment_reason": None,
                    "total_salary": round(base_salary, 2),
                    "status": "draft",
                    "finalized_by": None,
                    "finalized_at": None,
                }
            payroll_list.append(entry_dict)

        return payroll_list

    @staticmethod
    def finalize_payroll(data: dict, current_user: User, db: Session) -> dict:
        month_str = data.get("month")
        if not month_str:
            raise HTTPException(status_code=400, detail="Month required")

        entries = PayrollController.get_monthly_payroll(month_str, db)
        for e in entries:
            existing = db.query(PayrollEntryModel).filter(
                PayrollEntryModel.user_id == e["user_id"],
                PayrollEntryModel.month == month_str
            ).first()

            if not existing:
                existing = PayrollEntryModel(
                    user_id=e["user_id"],
                    user_name=e["user_name"],
                    month=month_str,
                    hourly_rate=e["hourly_rate"],
                    approved_hours=e["approved_hours"],
                    pending_hours=e["pending_hours"],
                    manual_adjustment_hours=e["manual_adjustment_hours"],
                    total_salary=e["total_salary"],
                    status="finalized",
                    finalized_by=current_user.id,
                    finalized_at=datetime.now(timezone.utc)
                )
                db.add(existing)
            else:
                existing.status = "finalized"
                existing.finalized_by = current_user.id
                existing.finalized_at = datetime.now(timezone.utc)

        db.commit()
        return {"message": f"Payroll for {month_str} finalized successfully"}
