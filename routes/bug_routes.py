from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from models.bug import Bug
from controllers.bug_controller import BugController
from utils.security import get_current_user

router = APIRouter(prefix="/bugs", tags=["Bugs"])

@router.get("")
def list_bugs(project_id: Optional[str] = None, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return BugController.list_bugs(current_user, db, project_id)

@router.post("")
def create_bug(data: Bug, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return BugController.create_bug(data, current_user, db)

@router.get("/{bug_id}")
def get_bug(bug_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return BugController.get_bug_by_id(bug_id, db)

@router.put("/{bug_id}")
def update_bug(bug_id: str, updates: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return BugController.update_bug(bug_id, updates, current_user, db)

@router.delete("/{bug_id}")
def delete_bug(bug_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return BugController.delete_bug(bug_id, current_user, db)
