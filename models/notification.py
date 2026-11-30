import uuid
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, Boolean, DateTime, Text
from config.database import Base

class NotificationModel(Base):
    __tablename__ = "notifications"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    user_id = Column(String(36), nullable=False, index=True)
    sender_id = Column(String(36), nullable=False)
    sender_name = Column(String(255), nullable=False)
    notification_type = Column(String(50), default="info")
    message = Column(Text, nullable=False)
    reference_id = Column(String(36), nullable=True)
    is_read = Column(Boolean, default=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "user_id": self.user_id,
            "sender_id": self.sender_id,
            "sender_name": self.sender_name,
            "notification_type": self.notification_type,
            "message": self.message,
            "reference_id": self.reference_id,
            "is_read": self.is_read or False,
            "created_at": self.created_at,
        }

# Pydantic Schemas
class Notification(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    sender_id: str
    sender_name: str
    notification_type: str = "info"
    message: str
    reference_id: Optional[str] = None
    is_read: bool = False
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
