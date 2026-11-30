from typing import List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.project import TaskModel, ModuleModel, ProjectModel, EstimationRequestModel, Task, EstimationRequestCreate, EstimationRequestResponse
from models.user import UserModel, UserRole, User

class TaskController:
    @staticmethod
    def list_tasks(
        current_user: User,
        db: Session,
        project_id: Optional[str] = None,
        module_id: Optional[str] = None,
        assigned_to: Optional[str] = None
    ) -> List[dict]:
        query = db.query(TaskModel)
        if project_id:
            query = query.filter(TaskModel.project_id == project_id)
        if module_id:
            query = query.filter(TaskModel.module_id == module_id)
        if assigned_to:
            query = query.filter(TaskModel.assigned_to == assigned_to)
        
        # If regular developer/designer, default to their tasks or their project tasks
        tasks = query.all()
        return [t.to_dict() for t in tasks]

    @staticmethod
    def get_task_by_id(task_id: str, db: Session) -> dict:
        task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
        if not task:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")
        return task.to_dict()

    @staticmethod
    def create_task(data: Task, current_user: User, db: Session) -> dict:
        new_task = TaskModel(
            module_id=data.module_id,
            project_id=data.project_id,
            title=data.title,
            description=data.description,
            assigned_to=data.assigned_to,
            created_by=current_user.id,
            estimated_hours=data.estimated_hours or 0.0,
            actual_hours=data.actual_hours or 0.0,
            status=data.status or "pending",
            priority=data.priority or "medium"
        )
        db.add(new_task)
        db.commit()
        db.refresh(new_task)
        return new_task.to_dict()

    @staticmethod
    def update_task(task_id: str, updates: dict, current_user: User, db: Session) -> dict:
        task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
        if not task:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

        for key, val in updates.items():
            if hasattr(task, key) and key not in ('id', 'created_at', 'created_by'):
                setattr(task, key, val)

        db.commit()
        db.refresh(task)
        return task.to_dict()

    @staticmethod
    def submit_task(task_id: str, submission_data: dict, current_user: User, db: Session) -> dict:
        task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
        if not task:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

        task.status = "submitted"
        task.submission_notes = submission_data.get("submission_notes")
        task.submission_link = submission_data.get("submission_link")
        task.submitted_at = datetime.now(timezone.utc).isoformat()

        db.commit()
        db.refresh(task)
        return task.to_dict()

    @staticmethod
    def delete_task(task_id: str, current_user: User, db: Session) -> dict:
        task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
        if not task:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Task not found")

        db.delete(task)
        db.commit()
        return {"message": "Task deleted successfully"}

    @staticmethod
    def create_estimation_request(module_id: str, data: EstimationRequestCreate, current_user: User, db: Session) -> dict:
        module = db.query(ModuleModel).filter(ModuleModel.id == module_id).first()
        if not module:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

        project = db.query(ProjectModel).filter(ProjectModel.id == module.project_id).first()
        project_name = project.name if project else "Project"

        request_record = EstimationRequestModel(
            module_id=module.id,
            module_name=module.name,
            project_id=module.project_id,
            project_name=project_name,
            user_id=current_user.id,
            user_name=current_user.name,
            requested_hours=data.requested_hours,
            current_hours=module.allocated_hours,
            reason=data.reason,
            status="pending"
        )
        db.add(request_record)
        db.commit()
        db.refresh(request_record)
        return request_record.to_dict()

    @staticmethod
    def list_estimation_requests(current_user: User, db: Session) -> List[dict]:
        query = db.query(EstimationRequestModel)
        if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
            query = query.filter(EstimationRequestModel.user_id == current_user.id)
        requests = query.order_by(EstimationRequestModel.created_at.desc()).all()
        return [r.to_dict() for r in requests]

    @staticmethod
    def respond_to_estimation_request(
        request_id: str,
        response_data: EstimationRequestResponse,
        current_user: User,
        db: Session
    ) -> dict:
        req = db.query(EstimationRequestModel).filter(EstimationRequestModel.id == request_id).first()
        if not req:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Estimation request not found")

        if response_data.approved:
            req.status = "approved"
            req.approved_by = current_user.id
            req.approved_by_name = current_user.name
            req.approved_at = datetime.now(timezone.utc)
            # Add requested hours to module allocated hours
            module = db.query(ModuleModel).filter(ModuleModel.id == req.module_id).first()
            if module:
                module.allocated_hours = (module.allocated_hours or 0.0) + req.requested_hours
        else:
            req.status = "rejected"
            req.rejection_reason = response_data.reason

        db.commit()
        db.refresh(req)
        return req.to_dict()
