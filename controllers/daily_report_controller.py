from typing import List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.daily_report import DailyReportModel, DailyReport
from models.notification import NotificationModel
from models.user import UserModel, UserRole, User
from utils.websocket_manager import manager

class DailyReportController:
    @staticmethod
    def submit_report(data: DailyReport, current_user: User, db: Session) -> dict:
        now_utc = datetime.now(timezone.utc)
        new_report = DailyReportModel(
            user_id=current_user.id,
            user_name=current_user.name,
            date=data.date,
            work_summary=data.work_summary,
            hours_worked=data.hours_worked or 0.0,
            projects=data.projects or [],
            blockers=data.blockers,
            next_day_plan=data.next_day_plan,
            submitted_at=now_utc
        )
        db.add(new_report)
        db.commit()
        db.refresh(new_report)

        # Notify CEO and Managers
        managers = db.query(UserModel).filter(
            UserModel.role.in_([UserRole.CEO, UserRole.MANAGER]),
            UserModel.id != current_user.id
        ).all()

        for mgr in managers:
            notif = NotificationModel(
                user_id=mgr.id,
                sender_id=current_user.id,
                sender_name=current_user.name,
                notification_type="daily_report",
                message=f"{current_user.name} submitted a daily report.",
                reference_id=new_report.id
            )
            db.add(notif)
            # Send real-time notification
            try:
                import asyncio
                asyncio.create_task(manager.send_personal_message({
                    "type": "notification",
                    "data": notif.to_dict()
                }, mgr.id))
            except Exception:
                pass

        db.commit()
        return new_report.to_dict()

    @staticmethod
    def list_reports(
        current_user: User,
        db: Session,
        date_str: Optional[str] = None,
        target_user_id: Optional[str] = None
    ) -> List[dict]:
        query = db.query(DailyReportModel)

        if target_user_id:
            query = query.filter(DailyReportModel.user_id == target_user_id)

        reports = query.order_by(DailyReportModel.submitted_at.desc()).all()
        return [r.to_dict() for r in reports]

    @staticmethod
    def get_report_by_id(report_id: str, db: Session) -> dict:
        report = db.query(DailyReportModel).filter(DailyReportModel.id == report_id).first()
        if not report:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Daily report not found")
        return report.to_dict()
