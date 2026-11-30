from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from models.project import Project
from controllers.project_controller import ProjectController
from utils.security import get_current_user, require_roles

router = APIRouter(prefix="/projects", tags=["Projects"])

@router.get("")
def list_projects(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ProjectController.list_projects(current_user, db)

@router.post("")
def create_project(
    data: Project,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return ProjectController.create_project(data, current_user, db)

@router.get("/{project_id}")
def get_project(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ProjectController.get_project_by_id(project_id, current_user, db)

@router.put("/{project_id}")
def update_project(
    project_id: str,
    updates: dict,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return ProjectController.update_project(project_id, updates, current_user, db)

@router.delete("/{project_id}")
def delete_project(
    project_id: str,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return ProjectController.delete_project(project_id, current_user, db)

@router.post("/{project_id}/team-members")
def add_team_member(
    project_id: str,
    member_data: dict,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    user_id = member_data.get("user_id")
    return ProjectController.add_team_member(project_id, user_id, db)

@router.delete("/{project_id}/team-members/{user_id}")
def remove_team_member(
    project_id: str,
    user_id: str,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return ProjectController.remove_team_member(project_id, user_id, db)
