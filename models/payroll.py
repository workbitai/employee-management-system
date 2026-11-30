import uuid
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, Float, DateTime, Text
from config.database import Base

class PayrollEntryModel(Base):
    __tablename__ = "payroll_entries"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    user_name = Column(String(255), nullable=False)
    month = Column(String(20), nullable=False, index=True)  # YYYY-MM
    hourly_rate = Column(Float, default=0.0)
    approved_hours = Column(Float, default=0.0)
    pending_hours = Column(Float, default=0.0)
    manual_adjustment_hours = Column(Float, default=0.0)
    manual_adjustment_reason = Column(Text, nullable=True)
    total_salary = Column(Float, default=0.0)
    status = Column(String(50), default="draft")  # draft, finalized
    finalized_by = Column(String(36), nullable=True)
    finalized_at = Column(DateTime, nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "user_name": self.user_name,
            "month": self.month,
            "hourly_rate": self.hourly_rate or 0.0,
            "approved_hours": self.approved_hours or 0.0,
            "pending_hours": self.pending_hours or 0.0,
            "manual_adjustment_hours": self.manual_adjustment_hours or 0.0,
            "manual_adjustment_reason": self.manual_adjustment_reason,
            "total_salary": self.total_salary or 0.0,
            "status": self.status,
            "finalized_by": self.finalized_by,
            "finalized_at": self.finalized_at,
            "created_at": self.created_at,
        }

# Pydantic Schemas
class PayrollEntry(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    user_name: str
    month: str
    hourly_rate: float
    approved_hours: float
    pending_hours: float
    manual_adjustment_hours: float = 0.0
    manual_adjustment_reason: Optional[str] = None
    total_salary: float
    status: str = "draft"
    finalized_by: Optional[str] = None
    finalized_at: Optional[datetime] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
