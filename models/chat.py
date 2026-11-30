import uuid
from datetime import datetime, timezone
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import Column, String, Boolean, DateTime, Text, JSON
from config.database import Base

# SQLAlchemy Models
class ChatStreamModel(Base):
    __tablename__ = "chat_streams"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    type = Column(String(50), default="project")
    description = Column(Text, nullable=True)
    project_id = Column(String(36), nullable=True, index=True)
    members = Column(JSON, default=list)
    created_by = Column(String(36), nullable=False)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "type": self.type,
            "description": self.description,
            "project_id": self.project_id,
            "members": self.members or [],
            "created_by": self.created_by,
            "created_at": self.created_at,
        }

class ChatMessageModel(Base):
    __tablename__ = "chat_messages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    stream_id = Column(String(36), nullable=False, index=True)
    topic = Column(String(255), default="general")
    sender_id = Column(String(36), nullable=False, index=True)
    sender_name = Column(String(255), nullable=False)
    message_text = Column(Text, nullable=False)
    attachments = Column(JSON, default=list)
    mentions = Column(JSON, default=list)
    reactions = Column(JSON, default=list)
    read_by = Column(JSON, default=list)
    reply_to = Column(String(36), nullable=True)
    reply_to_text = Column(Text, nullable=True)
    reply_to_sender = Column(String(255), nullable=True)
    forwarded_from = Column(String(36), nullable=True)
    is_forwarded = Column(Boolean, default=False)
    edited_at = Column(DateTime, nullable=True)
    is_deleted = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "stream_id": self.stream_id,
            "topic": self.topic,
            "sender_id": self.sender_id,
            "sender_name": self.sender_name,
            "message_text": self.message_text,
            "attachments": self.attachments or [],
            "mentions": self.mentions or [],
            "reactions": self.reactions or [],
            "read_by": self.read_by or [],
            "reply_to": self.reply_to,
            "reply_to_text": self.reply_to_text,
            "reply_to_sender": self.reply_to_sender,
            "forwarded_from": self.forwarded_from,
            "is_forwarded": self.is_forwarded or False,
            "edited_at": self.edited_at,
            "is_deleted": self.is_deleted or False,
            "timestamp": self.timestamp,
        }

class DirectMessageModel(Base):
    __tablename__ = "direct_messages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    sender_id = Column(String(36), nullable=False, index=True)
    receiver_id = Column(String(36), nullable=False, index=True)
    message_text = Column(Text, nullable=False)
    attachments = Column(JSON, default=list)
    is_read = Column(Boolean, default=False)
    read_at = Column(DateTime, nullable=True)
    reply_to = Column(String(36), nullable=True)
    reply_to_text = Column(Text, nullable=True)
    reply_to_sender = Column(String(255), nullable=True)
    forwarded_from = Column(String(36), nullable=True)
    is_forwarded = Column(Boolean, default=False)
    edited_at = Column(DateTime, nullable=True)
    reactions = Column(JSON, default=list)
    is_deleted = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "sender_id": self.sender_id,
            "receiver_id": self.receiver_id,
            "message_text": self.message_text,
            "attachments": self.attachments or [],
            "reactions": self.reactions or [],
            "is_read": self.is_read or False,
            "read_at": self.read_at,
            "reply_to": self.reply_to,
            "reply_to_text": self.reply_to_text,
            "reply_to_sender": self.reply_to_sender,
            "forwarded_from": self.forwarded_from,
            "is_forwarded": self.is_forwarded or False,
            "edited_at": self.edited_at,
            "is_deleted": self.is_deleted or False,
            "timestamp": self.timestamp,
        }

class ChatGroupModel(Base):
    __tablename__ = "chat_groups"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    name = Column(String(255), nullable=False)
    description = Column(Text, nullable=True)
    created_by = Column(String(36), nullable=False)
    admins = Column(JSON, default=list)
    members = Column(JSON, default=list)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))

    def to_dict(self):
        return {
            "id": self.id,
            "name": self.name,
            "description": self.description,
            "created_by": self.created_by,
            "admins": self.admins or [],
            "members": self.members or [],
            "created_at": self.created_at,
        }

class GroupMessageModel(Base):
    __tablename__ = "group_messages"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    group_id = Column(String(36), nullable=False, index=True)
    sender_id = Column(String(36), nullable=False, index=True)
    sender_name = Column(String(255), nullable=False)
    message_text = Column(Text, nullable=False)
    attachments = Column(JSON, default=list)
    mentions = Column(JSON, default=list)
    reactions = Column(JSON, default=list)
    edited_at = Column(DateTime, nullable=True)
    edit_history = Column(JSON, default=list)
    is_deleted = Column(Boolean, default=False)
    timestamp = Column(DateTime, default=lambda: datetime.now(timezone.utc), index=True)

    def to_dict(self):
        return {
            "id": self.id,
            "group_id": self.group_id,
            "sender_id": self.sender_id,
            "sender_name": self.sender_name,
            "message_text": self.message_text,
            "attachments": self.attachments or [],
            "mentions": self.mentions or [],
            "reactions": self.reactions or [],
            "edited_at": self.edited_at,
            "edit_history": self.edit_history or [],
            "is_deleted": self.is_deleted or False,
            "timestamp": self.timestamp,
        }

# Pydantic Schemas
class DeleteMessagesRequest(BaseModel):
    message_ids: List[str]

class ChatStream(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    type: str = "project"
    description: Optional[str] = None
    project_id: Optional[str] = None
    members: List[str] = []
    created_by: str
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatMessage(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    stream_id: str
    topic: str = "general"
    sender_id: str
    sender_name: str
    message_text: str
    attachments: List[Any] = []
    mentions: List[str] = []
    reactions: List[Dict[str, Any]] = []
    read_by: List[str] = []
    reply_to: Optional[str] = None
    reply_to_text: Optional[str] = None
    reply_to_sender: Optional[str] = None
    forwarded_from: Optional[str] = None
    is_forwarded: bool = False
    edited_at: Optional[datetime] = None
    is_deleted: bool = False
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class DirectMessage(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    sender_id: str
    receiver_id: str
    message_text: str
    attachments: List[Any] = []
    reactions: List[Dict[str, Any]] = []
    is_read: bool = False
    read_at: Optional[datetime] = None
    reply_to: Optional[str] = None
    reply_to_text: Optional[str] = None
    reply_to_sender: Optional[str] = None
    forwarded_from: Optional[str] = None
    is_forwarded: bool = False
    edited_at: Optional[datetime] = None
    is_deleted: bool = False
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class ChatGroup(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    name: str
    description: Optional[str] = None
    created_by: str
    admins: List[str] = []
    members: List[str] = []
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class GroupMessage(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    group_id: str
    sender_id: str
    sender_name: str
    message_text: str
    attachments: List[str] = []
    mentions: List[str] = []
    reactions: List[Dict[str, Any]] = []
    edited_at: Optional[datetime] = None
    edit_history: List[Dict[str, Any]] = []
    is_deleted: bool = False
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
