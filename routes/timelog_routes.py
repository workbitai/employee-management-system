from typing import List, Optional
from datetime import datetime, timezone
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User
from models.timelog import TimeLog
from controllers.timelog_controller import TimelogController
from utils.security import get_current_user

router = APIRouter(tags=["Time Tracking"])

@router.get("/time/now")
def get_server_time():
    now_utc = datetime.now(timezone.utc)
    return {
        "server_time": now_utc.isoformat(),
        "timestamp": now_utc.timestamp()
    }

@router.get("/timelogs/active")
def get_active_timer(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TimelogController.get_active_timer(current_user, db)

@router.post("/timelogs/start")
def start_timer(start_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TimelogController.start_timer(start_data, current_user, db)

@router.post("/timelogs/stop")
def stop_timer(stop_data: dict = {}, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    reason = stop_data.get("stop_reason", "manual-stop")
    stopped = TimelogController.stop_active_timer(current_user.id, reason, db)
    if not stopped:
        return {"message": "No active timer was running"}
    return stopped

@router.get("/timelogs")
def list_timelogs(
    date: Optional[str] = None,
    user_id: Optional[str] = None,
    project_id: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return TimelogController.list_timelogs(current_user, db, date, user_id, project_id)
