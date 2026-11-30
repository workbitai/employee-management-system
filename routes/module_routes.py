from typing import List
from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from models.project import Module
from controllers.module_controller import ModuleController
from utils.security import get_current_user, require_roles

router = APIRouter(tags=["Modules"])

@router.get("/projects/{project_id}/modules")
def list_project_modules(project_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ModuleController.list_project_modules(project_id, db)

@router.post("/projects/{project_id}/modules")
def create_module(
    project_id: str,
    data: Module,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    data.project_id = project_id
    return ModuleController.create_module(data, db)

@router.get("/modules/{module_id}")
def get_module(module_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ModuleController.get_module_by_id(module_id, db)

@router.put("/modules/{module_id}")
def update_module(
    module_id: str,
    updates: dict,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return ModuleController.update_module(module_id, updates, db)

@router.delete("/modules/{module_id}")
def delete_module(
    module_id: str,
    current_user: User = Depends(require_roles([UserRole.CEO])),
    db: Session = Depends(get_db)
):
    return ModuleController.delete_module(module_id, db)

@router.get("/modules/{module_id}/hours")
def get_module_hours(module_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ModuleController.get_module_hours(module_id, db)
