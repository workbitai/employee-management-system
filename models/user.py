import uuid
from datetime import datetime, timezone
from typing import Optional
from pydantic import BaseModel, ConfigDict, EmailStr, Field
from sqlalchemy import Column, String, Float, Boolean, DateTime
from config.database import Base

class UserRole:
    DEVELOPER = "developer"
    DESIGNER = "designer"
    TL = "team_lead"
    MANAGER = "manager"
    CEO = "ceo"
    QA_TESTER = "qa_tester"

# SQLAlchemy Model
class UserModel(Base):
    __tablename__ = "users"

    id = Column(String(36), primary_key=True, default=lambda: str(uuid.uuid4()))
    email = Column(String(255), unique=True, index=True, nullable=False)
    name = Column(String(255), nullable=False)
    password = Column(String(255), nullable=False)
    nickname = Column(String(255), nullable=True)
    profile_photo = Column(String(500), nullable=True)
    role = Column(String(50), nullable=False, default=UserRole.DEVELOPER)
    department = Column(String(100), nullable=True)
    salary = Column(Float, nullable=True)
    hourly_rate = Column(Float, nullable=True)
    manager_id = Column(String(36), nullable=True)
    team_lead_id = Column(String(36), nullable=True)
    created_at = Column(DateTime, default=lambda: datetime.now(timezone.utc))
    is_active = Column(Boolean, default=True)

    def to_dict(self):
        return {
            "id": self.id,
            "email": self.email,
            "name": self.name,
            "nickname": self.nickname,
            "profile_photo": self.profile_photo,
            "role": self.role,
            "department": self.department,
            "salary": self.salary,
            "hourly_rate": self.hourly_rate,
            "manager_id": self.manager_id,
            "team_lead_id": self.team_lead_id,
            "created_at": self.created_at,
            "is_active": self.is_active,
        }

# Pydantic Schemas
class User(BaseModel):
    model_config = ConfigDict(extra="ignore", from_attributes=True)
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    email: EmailStr
    name: str
    nickname: Optional[str] = None
    profile_photo: Optional[str] = None
    role: str
    department: Optional[str] = None
    salary: Optional[float] = None
    hourly_rate: Optional[float] = None
    manager_id: Optional[str] = None
    team_lead_id: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    is_active: bool = True

class UserCreate(BaseModel):
    email: EmailStr
    name: str
    password: str
    role: str
    department: Optional[str] = None
    salary: Optional[float] = None
    manager_id: Optional[str] = None
    team_lead_id: Optional[str] = None

class UserLogin(BaseModel):
    email: EmailStr
    password: str

class ChangePasswordRequest(BaseModel):
    current_password: Optional[str] = None
    new_password: str

class Token(BaseModel):
    access_token: str
    token_type: str
    user: User
