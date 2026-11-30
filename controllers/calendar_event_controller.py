from typing import List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.calendar_event import CalendarEventModel, CalendarEventCreate, CalendarEventUpdate
from models.user import User

class CalendarEventController:
    @staticmethod
    def list_events(db: Session, month: Optional[str] = None) -> List[dict]:
        query = db.query(CalendarEventModel)
        if month:
            query = query.filter(CalendarEventModel.date.like(f"{month}%"))
        events = query.order_by(CalendarEventModel.date.asc()).all()
        return [e.to_dict() for e in events]

    @staticmethod
    def create_event(data: CalendarEventCreate, current_user: User, db: Session) -> dict:
        event = CalendarEventModel(
            title=data.title,
            description=data.description,
            date=data.date,
            event_type=data.event_type or "holiday",
            created_by=current_user.id,
            created_by_name=current_user.name
        )
        db.add(event)
        db.commit()
        db.refresh(event)
        return event.to_dict()

    @staticmethod
    def update_event(event_id: str, updates: CalendarEventUpdate, db: Session) -> dict:
        event = db.query(CalendarEventModel).filter(CalendarEventModel.id == event_id).first()
        if not event:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

        update_dict = updates.model_dump(exclude_unset=True)
        for key, val in update_dict.items():
            setattr(event, key, val)

        db.commit()
        db.refresh(event)
        return event.to_dict()

    @staticmethod
    def delete_event(event_id: str, db: Session) -> dict:
        event = db.query(CalendarEventModel).filter(CalendarEventModel.id == event_id).first()
        if not event:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Event not found")

        db.delete(event)
        db.commit()
        return {"message": "Event deleted successfully"}
