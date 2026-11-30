import uuid
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, Float, DateTime, Text
from config.database import Base

class TimeLogModel(Base):
    __tablename__ = "timelogs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    project_id = Column(String(36), nullable=True, index=True)
    module_id = Column(String(36), nullable=True, index=True)
    task_id = Column(String(36), nullable=True, index=True)
    task_name = Column(String(255), nullable=True)
    task_description = Column(Text, nullable=True)
    start_time = Column(DateTime, nullable=False)
    end_time = Column(DateTime, nullable=True)
    duration = Column(Float, default=0.0)
    status = Column(String(50), default="running")
    stop_reason = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "project_id": self.project_id,
            "module_id": self.module_id,
            "task_id": self.task_id,
            "task_name": self.task_name,
            "task_description": self.task_description,
            "start_time": self.start_time,
            "end_time": self.end_time,
            "duration": self.duration or 0.0,
            "status": self.status,
            "stop_reason": self.stop_reason,
            "created_at": self.created_at,
        }

# Pydantic Schemas
class TimeLog(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    project_id: Optional[str] = None
    module_id: Optional[str] = None
    task_id: Optional[str] = None
    task_name: Optional[str] = None
    task_description: Optional[str] = None
    start_time: datetime
    end_time: Optional[datetime] = None
    duration: float = 0.0
    status: str = "running"
    stop_reason: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
