from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.attendance import AttendanceModel, Attendance, ManualCheckinUpdate, ManualCheckoutUpdate
from models.calendar_event import CalendarEventModel
from models.user import UserModel, UserRole, User
from utils.time_calc import _parse_dt, _ist_date_str, _calculate_attendance_total_hours

class AttendanceController:
    @staticmethod
    def get_today_record(user_id: str, db: Session) -> Optional[AttendanceModel]:
        now_utc = datetime.now(timezone.utc)
        today_start = datetime(now_utc.year, now_utc.month, now_utc.day, tzinfo=timezone.utc)
        today_end = datetime(now_utc.year, now_utc.month, now_utc.day, 23, 59, 59, tzinfo=timezone.utc)

        return db.query(AttendanceModel).filter(
            AttendanceModel.user_id == user_id,
            AttendanceModel.date >= today_start,
            AttendanceModel.date <= today_end
        ).first()

    @staticmethod
    def check_in(current_user: User, db: Session) -> dict:
        now_utc = datetime.now(timezone.utc)
        today_start = datetime(now_utc.year, now_utc.month, now_utc.day, tzinfo=timezone.utc)
        
        att = AttendanceController.get_today_record(current_user.id, db)

        if not att:
            # First check-in of the day
            att = AttendanceModel(
                user_id=current_user.id,
                date=today_start,
                check_in=now_utc,
                status="present",
                sessions=[{"check_in": now_utc.isoformat(), "check_out": None}],
                total_hours=0.0
            )
            db.add(att)
        else:
            # Continuing or resuming after break
            sessions = list(att.sessions or [])
            # Check if last session is still open
            if sessions and sessions[-1].get("check_out") is None:
                # Already checked in
                return att.to_dict()
            sessions.append({"check_in": now_utc.isoformat(), "check_out": None})
            att.sessions = sessions
            att.status = "present"

        db.commit()
        db.refresh(att)
        return att.to_dict()

    @staticmethod
    def check_out(current_user: User, db: Session) -> dict:
        now_utc = datetime.now(timezone.utc)
        att = AttendanceController.get_today_record(current_user.id, db)
        if not att:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="No check-in record found for today")

        sessions = list(att.sessions or [])
        if sessions and sessions[-1].get("check_out") is None:
            sessions[-1]["check_out"] = now_utc.isoformat()

        att.sessions = sessions
        att.check_out = now_utc
        att.total_hours = _calculate_attendance_total_hours(att.to_dict(), now_utc)

        db.commit()
        db.refresh(att)
        return att.to_dict()

    @staticmethod
    def get_attendance_list(
        current_user: User,
        db: Session,
        date_str: Optional[str] = None,
        month_str: Optional[str] = None
    ) -> List[dict]:
        query = db.query(AttendanceModel)

        if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
            query = query.filter(AttendanceModel.user_id == current_user.id)

        if date_str:
            target_date = _parse_dt(date_str)
            if target_date:
                day_start = datetime(target_date.year, target_date.month, target_date.day, tzinfo=timezone.utc)
                day_end = datetime(target_date.year, target_date.month, target_date.day, 23, 59, 59, tzinfo=timezone.utc)
                query = query.filter(AttendanceModel.date >= day_start, AttendanceModel.date <= day_end)
        elif month_str:
            # format: YYYY-MM
            try:
                parts = month_str.split("-")
                year, month = int(parts[0]), int(parts[1])
                month_start = datetime(year, month, 1, tzinfo=timezone.utc)
                if month == 12:
                    month_end = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
                else:
                    month_end = datetime(year, month + 1, 1, tzinfo=timezone.utc)
                query = query.filter(AttendanceModel.date >= month_start, AttendanceModel.date < month_end)
            except Exception:
                pass

        records = query.order_by(AttendanceModel.date.desc()).all()
        now_utc = datetime.now(timezone.utc)
        result = []
        for r in records:
            rd = r.to_dict()
            rd["total_hours"] = _calculate_attendance_total_hours(rd, now_utc)
            result.append(rd)
        return result

    @staticmethod
    def manual_checkout(data: ManualCheckoutUpdate, current_user: User, db: Session) -> dict:
        target_date = _parse_dt(data.date)
        if not target_date:
            raise HTTPException(status_code=400, detail="Invalid date format")

        day_start = datetime(target_date.year, target_date.month, target_date.day, tzinfo=timezone.utc)
        day_end = datetime(target_date.year, target_date.month, target_date.day, 23, 59, 59, tzinfo=timezone.utc)

        att = db.query(AttendanceModel).filter(
            AttendanceModel.user_id == data.user_id,
            AttendanceModel.date >= day_start,
            AttendanceModel.date <= day_end
        ).first()

        if not att:
            raise HTTPException(status_code=404, detail="Attendance record not found for this date")

        checkout_dt = _parse_dt(data.new_checkout_time)
        sessions = list(att.sessions or [])
        if sessions:
            sessions[-1]["check_out"] = checkout_dt.isoformat() if checkout_dt else None
        
        att.sessions = sessions
        att.check_out = checkout_dt
        att.manual_adjustment_reason = data.reason
        att.total_hours = _calculate_attendance_total_hours(att.to_dict(), checkout_dt)

        db.commit()
        db.refresh(att)
        return att.to_dict()

    @staticmethod
    def manual_checkin(data: ManualCheckinUpdate, current_user: User, db: Session) -> dict:
        target_date = _parse_dt(data.date)
        if not target_date:
            raise HTTPException(status_code=400, detail="Invalid date format")

        day_start = datetime(target_date.year, target_date.month, target_date.day, tzinfo=timezone.utc)
        day_end = datetime(target_date.year, target_date.month, target_date.day, 23, 59, 59, tzinfo=timezone.utc)

        att = db.query(AttendanceModel).filter(
            AttendanceModel.user_id == data.user_id,
            AttendanceModel.date >= day_start,
            AttendanceModel.date <= day_end
        ).first()

        checkin_dt = _parse_dt(data.new_checkin_time)

        if not att:
            att = AttendanceModel(
                user_id=data.user_id,
                date=day_start,
                check_in=checkin_dt,
                status="present",
                sessions=[{"check_in": checkin_dt.isoformat() if checkin_dt else None, "check_out": None}],
                manual_adjustment_reason=data.reason
            )
            db.add(att)
        else:
            att.check_in = checkin_dt
            sessions = list(att.sessions or [])
            if sessions:
                sessions[0]["check_in"] = checkin_dt.isoformat() if checkin_dt else None
            else:
                sessions = [{"check_in": checkin_dt.isoformat() if checkin_dt else None, "check_out": None}]
            att.sessions = sessions
            att.manual_adjustment_reason = data.reason

        db.commit()
        db.refresh(att)
        return att.to_dict()
