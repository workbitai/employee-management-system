from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from models.calendar_event import CalendarEventCreate, CalendarEventUpdate
from controllers.calendar_event_controller import CalendarEventController
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/calendar-events", tags=["Calendar Events"])

@router.get("")
def list_events(month: Optional[str] = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return CalendarEventController.list_events(db, month)

@router.post("")
def create_event(
    data: CalendarEventCreate,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return CalendarEventController.create_event(data, current_user, db)

@router.put("/{event_id}")
def update_event(
    event_id: str,
    data: CalendarEventUpdate,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return CalendarEventController.update_event(event_id, data, db)

@router.delete("/{event_id}")
def delete_event(
    event_id: str,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return CalendarEventController.delete_event(event_id, db)
