from typing import List, Optional
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserRole
from models.project import Task, EstimationRequestCreate, EstimationRequestResponse
from controllers.task_controller import TaskController
from utils.security import get_current_user, require_roles

router = APIRouter(tags=["Tasks & Estimations"])

@router.get("/tasks")
def list_tasks(
    project_id: Optional[str] = None,
    module_id: Optional[str] = None,
    assigned_to: Optional[str] = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return TaskController.list_tasks(current_user, db, project_id, module_id, assigned_to)

@router.post("/tasks")
def create_task(data: Task, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TaskController.create_task(data, current_user, db)

@router.get("/tasks/{task_id}")
def get_task(task_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TaskController.get_task_by_id(task_id, db)

@router.put("/tasks/{task_id}")
def update_task(task_id: str, updates: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TaskController.update_task(task_id, updates, current_user, db)

@router.post("/tasks/{task_id}/submit")
def submit_task(task_id: str, submission_data: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TaskController.submit_task(task_id, submission_data, current_user, db)

@router.delete("/tasks/{task_id}")
def delete_task(task_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TaskController.delete_task(task_id, current_user, db)

# Estimation Requests
@router.post("/modules/{module_id}/estimation-requests")
def create_estimation_request(
    module_id: str,
    data: EstimationRequestCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return TaskController.create_estimation_request(module_id, data, current_user, db)

@router.get("/estimation-requests")
def list_estimation_requests(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return TaskController.list_estimation_requests(current_user, db)

@router.put("/estimation-requests/{request_id}")
def respond_estimation_request(
    request_id: str,
    response_data: EstimationRequestResponse,
    current_user: User = Depends(require_roles([UserRole.CEO, UserRole.MANAGER])),
    db: Session = Depends(get_db)
):
    return TaskController.respond_to_estimation_request(request_id, response_data, current_user, db)
