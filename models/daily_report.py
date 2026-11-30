import uuid
from datetime import datetime, timezone
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, Float, DateTime, Text, JSON
from config.database import Base

class DailyReportModel(Base):
    __tablename__ = "daily_reports"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    user_name = Column(String(255), nullable=True)
    date = Column(DateTime, nullable=False, index=True)
    work_summary = Column(Text, nullable=False)
    hours_worked = Column(Float, default=0.0)
    projects = Column(JSON, default=list)
    blockers = Column(Text, nullable=True)
    next_day_plan = Column(Text, nullable=True)
    submitted_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "user_name": self.user_name,
            "date": self.date,
            "work_summary": self.work_summary,
            "hours_worked": self.hours_worked or 0.0,
            "projects": self.projects or [],
            "blockers": self.blockers,
            "next_day_plan": self.next_day_plan,
            "submitted_at": self.submitted_at,
        }

# Pydantic Schemas
class DailyReport(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: Optional[str] = None
    date: datetime
    work_summary: str
    hours_worked: float
    projects: List[str] = []
    blockers: Optional[str] = None
    next_day_plan: Optional[str] = None
    submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
