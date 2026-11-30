import uuid
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, Float, Boolean, DateTime, Text, JSON, UniqueConstraint
from config.database import Base

class AttendanceModel(Base):
    __tablename__ = "attendance"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    date = Column(DateTime, nullable=False, index=True)
    check_in = Column(DateTime, nullable=True)
    check_out = Column(DateTime, nullable=True)
    status = Column(String(50), default="present")
    total_hours = Column(Float, default=0.0)
    working_hours = Column(Float, default=0.0)
    sessions = Column(JSON, default=list)  # List of {check_in, check_out}
    manual_adjustment_reason = Column(Text, nullable=True)
    holiday = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    __table_args__ = (
        UniqueConstraint('user_id', 'date', name='uq_user_date'),
    )

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "date": self.date,
            "check_in": self.check_in,
            "check_out": self.check_out,
            "status": self.status,
            "total_hours": self.total_hours or 0.0,
            "working_hours": self.working_hours or 0.0,
            "sessions": self.sessions or [],
            "manual_adjustment_reason": self.manual_adjustment_reason,
            "holiday": self.holiday or False,
        }

# Pydantic Schemas
class Attendance(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    date: datetime
    check_in: Optional[datetime] = None
    check_out: Optional[datetime] = None
    status: str = "present"
    total_hours: float = 0.0
    working_hours: Optional[float] = 0.0
    sessions: List[Dict[str, Any]] = []
    manual_adjustment_reason: Optional[str] = None
    holiday: bool = False

class ManualCheckoutUpdate(BaseModel):
    user_id: str
    date: str
    new_checkout_time: str
    reason: str

class ManualCheckinUpdate(BaseModel):
    user_id: str
    date: str
    new_checkin_time: str
    reason: str
