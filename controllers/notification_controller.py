from typing import List
from fastapi import HTTPException
from sqlalchemy.orm import Session
from models.notification import NotificationModel
from models.user import User

class NotificationController:
    @staticmethod
    def get_notifications(current_user: User, db: Session, limit: int = 50) -> List[dict]:
        notifs = db.query(NotificationModel).filter(
            NotificationModel.user_id == current_user.id
        ).order_by(NotificationModel.created_at.desc()).limit(limit).all()
        return [n.to_dict() for n in notifs]

    @staticmethod
    def get_unread_count(current_user: User, db: Session) -> dict:
        count = db.query(NotificationModel).filter(
            NotificationModel.user_id == current_user.id,
            NotificationModel.is_read == False
        ).count()
        return {"unread_count": count}

    @staticmethod
    def mark_as_read(notification_id: str, current_user: User, db: Session) -> dict:
        notif = db.query(NotificationModel).filter(
            NotificationModel.id == notification_id,
            NotificationModel.user_id == current_user.id
        ).first()
        if notif:
            notif.is_read = True
            db.commit()
        return {"message": "Notification marked as read"}

    @staticmethod
    def mark_all_as_read(current_user: User, db: Session) -> dict:
        db.query(NotificationModel).filter(
            NotificationModel.user_id == current_user.id,
            NotificationModel.is_read == False
        ).update({"is_read": True})
        db.commit()
        return {"message": "All notifications marked as read"}
