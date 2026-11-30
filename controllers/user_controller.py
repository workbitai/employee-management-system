from typing import List, Optional
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.user import UserModel, User, UserCreate, UserRole
from utils.security import get_password_hash

class UserController:
    @staticmethod
    def list_users(db: Session, role: Optional[str] = None) -> List[User]:
        query = db.query(UserModel)
        if role:
            query = query.filter(UserModel.role == role)
        users = query.all()
        return [User(**u.to_dict()) for u in users]

    @staticmethod
    def get_user_by_id(user_id: str, db: Session) -> User:
        user = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")
        return User(**user.to_dict())

    @staticmethod
    def create_user(data: UserCreate, db: Session) -> User:
        existing = db.query(UserModel).filter(UserModel.email == data.email).first()
        if existing:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Email already registered")

        new_user = UserModel(
            email=data.email,
            name=data.name,
            password=get_password_hash(data.password),
            role=data.role,
            department=data.department,
            salary=data.salary,
            hourly_rate=(data.salary / 160.0) if data.salary else None,
            manager_id=data.manager_id,
            team_lead_id=data.team_lead_id
        )
        db.add(new_user)
        db.commit()
        db.refresh(new_user)
        return User(**new_user.to_dict())

    @staticmethod
    def update_user(user_id: str, updates: dict, db: Session) -> User:
        user = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        for key, val in updates.items():
            if hasattr(user, key) and key not in ('id', 'created_at'):
                if key == 'password' and val:
                    val = get_password_hash(val)
                setattr(user, key, val)

        if 'salary' in updates and updates['salary'] is not None:
            user.hourly_rate = updates['salary'] / 160.0

        db.commit()
        db.refresh(user)
        return User(**user.to_dict())

    @staticmethod
    def update_salary(user_id: str, salary_data: dict, db: Session) -> dict:
        user = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        salary = salary_data.get("salary")
        if salary is None:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Salary value required")

        user.salary = float(salary)
        user.hourly_rate = float(salary) / 160.0
        db.commit()
        return {"message": "Salary updated successfully", "salary": user.salary, "hourly_rate": user.hourly_rate}

    @staticmethod
    def toggle_status(user_id: str, db: Session) -> User:
        user = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        user.is_active = not user.is_active
        db.commit()
        db.refresh(user)
        return User(**user.to_dict())

    @staticmethod
    def delete_user(user_id: str, db: Session) -> dict:
        user = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        db.delete(user)
        db.commit()
        return {"message": "User deleted successfully"}

    @staticmethod
    def get_team_leads(db: Session) -> List[User]:
        tls = db.query(UserModel).filter(UserModel.role == UserRole.TL, UserModel.is_active == True).all()
        return [User(**u.to_dict()) for u in tls]

    @staticmethod
    def get_managers(db: Session) -> List[User]:
        mgrs = db.query(UserModel).filter(UserModel.role.in_([UserRole.MANAGER, UserRole.CEO]), UserModel.is_active == True).all()
        return [User(**u.to_dict()) for u in mgrs]
