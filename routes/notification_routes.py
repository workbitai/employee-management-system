from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User
from controllers.notification_controller import NotificationController
from utils.security import get_current_user

router = APIRouter(prefix="/notifications", tags=["Notifications"])

@router.get("")
def get_notifications(limit: int = 50, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return NotificationController.get_notifications(current_user, db, limit)

@router.get("/unread-count")
def get_unread_count(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return NotificationController.get_unread_count(current_user, db)

@router.post("/mark-read")
def mark_read(data: dict = {}, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    notif_id = data.get("notification_id")
    if notif_id:
        return NotificationController.mark_as_read(notif_id, current_user, db)
    return NotificationController.mark_all_as_read(current_user, db)

@router.post("/mark-all-read")
def mark_all_read(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return NotificationController.mark_all_as_read(current_user, db)
