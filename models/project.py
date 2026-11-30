import uuid
from datetime import datetime, timezone
from typing import Optional, List
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, Float, DateTime, Text, JSON
from config.database import Base

# SQLAlchemy Models
class ProjectModel(Base):
    __tablename__ = "projects"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    budget = Column(Float, nullable=True)
    start_date = Column(DateTime, nullable=True)
    end_date = Column(DateTime, nullable=True)
    created_by = Column(String(36), nullable=False)
    team_members = Column(JSON, default=list)
    status = Column(String(50), default="active")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "budget": self.budget,
            "start_date": self.start_date,
            "end_date": self.end_date,
            "created_by": self.created_by,
            "team_members": self.team_members or [],
            "status": self.status,
            "created_at": self.created_at,
        }

class ModuleModel(Base):
    __tablename__ = "modules"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    project_id = Column(String(36), nullable=False, index=True)
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    allocated_hours = Column(Float, nullable=False, default=0.0)
    consumed_hours = Column(Float, default=0.0)
    assigned_to = Column(String(36), nullable=False)
    status = Column(String(50), default="pending")
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "project_id": self.project_id,
            "name": self.name,
            "description": self.description,
            "allocated_hours": self.allocated_hours,
            "consumed_hours": self.consumed_hours,
            "assigned_to": self.assigned_to,
            "status": self.status,
            "created_at": self.created_at,
        }

class TaskModel(Base):
    __tablename__ = "tasks"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    module_id = Column(String(36), nullable=True, index=True)
    project_id = Column(String(36), nullable=True, index=True)
    title = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    assigned_to = Column(String(36), nullable=False, index=True)
    created_by = Column(String(36), nullable=True)
    estimated_hours = Column(Float, default=0.0)
    actual_hours = Column(Float, default=0.0)
    status = Column(String(50), default="pending")
    priority = Column(String(50), default="medium")
    submission_notes = Column(Text, nullable=True)
    submission_link = Column(String(500), nullable=True)
    submitted_at = Column(String(100), nullable=True)
    in_progress_started_at = Column(String(100), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "module_id": self.module_id,
            "project_id": self.project_id,
            "title": self.title,
            "description": self.description,
            "assigned_to": self.assigned_to,
            "created_by": self.created_by,
            "estimated_hours": self.estimated_hours,
            "actual_hours": self.actual_hours,
            "status": self.status,
            "priority": self.priority,
            "submission_notes": self.submission_notes,
            "submission_link": self.submission_link,
            "submitted_at": self.submitted_at,
            "in_progress_started_at": self.in_progress_started_at,
            "created_at": self.created_at,
        }

class EstimationRequestModel(Base):
    __tablename__ = "estimation_requests"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    module_id = Column(String(36), nullable=False)
    module_name = Column(String(255), nullable=False)
    project_id = Column(String(36), nullable=False)
    project_name = Column(String(255), nullable=False)
    user_id = Column(String(36), nullable=False)
    user_name = Column(String(255), nullable=False)
    requested_hours = Column(Float, nullable=False)
    current_hours = Column(Float, nullable=False)
    reason = Column(Text, nullable=False)
    status = Column(String(50), default="pending")
    approved_by = Column(String(36), nullable=True)
    approved_by_name = Column(String(255), nullable=True)
    approved_at = Column(DateTime, nullable=True)
    rejection_reason = Column(Text, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "module_id": self.module_id,
            "module_name": self.module_name,
            "project_id": self.project_id,
            "project_name": self.project_name,
            "user_id": self.user_id,
            "user_name": self.user_name,
            "requested_hours": self.requested_hours,
            "current_hours": self.current_hours,
            "reason": self.reason,
            "status": self.status,
            "approved_by": self.approved_by,
            "approved_by_name": self.approved_by_name,
            "approved_at": self.approved_at,
            "rejection_reason": self.rejection_reason,
            "created_at": self.created_at,
        }

# Pydantic Schemas
class Project(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    budget: Optional[float] = None
    start_date: Optional[datetime] = None
    end_date: Optional[datetime] = None
    created_by: str
    team_members: List[str] = []
    status: str = "active"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Module(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    project_id: str
    name: str
    description: Optional[str] = None
    allocated_hours: float
    consumed_hours: float = 0.0
    assigned_to: str
    status: str = "pending"
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class Task(BaseModel):
    model_config = ConfigDict(extra="allow", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    module_id: Optional[str] = None
    project_id: Optional[str] = None
    title: str
    description: Optional[str] = None
    assigned_to: str
    created_by: Optional[str] = None
    estimated_hours: float = 0.0
    actual_hours: float = 0.0
    status: str = "pending"
    priority: str = "medium"
    submission_notes: Optional[str] = None
    submission_link: Optional[str] = None
    submitted_at: Optional[str] = None
    in_progress_started_at: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EstimationRequest(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    module_id: str
    module_name: str
    project_id: str
    project_name: str
    user_id: str
    user_name: str
    requested_hours: float
    current_hours: float
    reason: str
    status: str = "pending"
    approved_by: Optional[str] = None
    approved_by_name: Optional[str] = None
    approved_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class EstimationRequestCreate(BaseModel):
    requested_hours: float
    reason: str

class EstimationRequestResponse(BaseModel):
    approved: bool
    reason: Optional[str] = None
