import uuid
from datetime import datetime, timezone
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, DateTime, Text, JSON
from config.database import Base

class BugModel(Base):
    __tablename__ = "bugs"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String(36), nullable=False, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=False)
    severity = Column(String(50), default="medium")
    status = Column(String(50), default="open")
    reported_by = Column(String(36), nullable=False)
    reporter_name = Column(String(255), nullable=False)
    assigned_to = Column(String(36), nullable=True, index=True)
    screenshots = Column(JSON, default=list)
    steps_to_reproduce = Column(Text, nullable=True)
    expected_behavior = Column(Text, nullable=True)
    actual_behavior = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    resolved_at = Column(DateTime, nullable=True)

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "title": self.title,
            "description": self.description,
            "severity": self.severity,
            "status": self.status,
            "reported_by": self.reported_by,
            "reporter_name": self.reporter_name,
            "assigned_to": self.assigned_to,
            "screenshots": self.screenshots or [],
            "steps_to_reproduce": self.steps_to_reproduce,
            "expected_behavior": self.expected_behavior,
            "actual_behavior": self.actual_behavior,
            "created_at": self.created_at,
            "resolved_at": self.resolved_at,
        }

# Pydantic Schemas
class Bug(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    title: str
    description: str
    severity: str = "medium"
    status: str = "open"
    reported_by: str
    reporter_name: str
    assigned_to: Optional[str] = None
    screenshots: List[str] = []
    steps_to_reproduce: Optional[str] = None
    expected_behavior: Optional[str] = None
    actual_behavior: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    resolved_at: Optional[datetime] = None
