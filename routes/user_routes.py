from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserCreate, UserRole
from controllers.user_controller import UserController
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/users", tags=["Users"])

@router.get("", response_model=List[User])
def get_users(role: Optional[str] = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserController.list_users(db, role)

@router.post("", response_model=User)
def create_user(
    data: UserCreate,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return UserController.create_user(data, db)

@router.get("/team-leads", response_model=List[User])
def get_team_leads(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserController.get_team_leads(db)

@router.get("/managers", response_model=List[User])
def get_managers(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserController.get_managers(db)

@router.get("/{user_id}", response_model=User)
def get_user_by_id(user_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return UserController.get_user_by_id(user_id, db)

@router.put("/{user_id}", response_model=User)
def update_user(
    user_id: str,
    updates: dict,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return UserController.update_user(user_id, updates, db)

@router.put("/{user_id}/salary")
def update_salary(
    user_id: str,
    salary_data: dict,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return UserController.update_salary(user_id, salary_data, db)

@router.put("/{user_id}/toggle-status", response_model=User)
def toggle_status(
    user_id: str,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return UserController.toggle_status(user_id, db)

@router.delete("/{user_id}")
def delete_user(
    user_id: str,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return UserController.delete_user(user_id, db)
