from typing import List
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.project import ModuleModel, TaskModel, Module
from models.user import User

class ModuleController:
    @staticmethod
    def list_project_modules(project_id: str, db: Session) -> List[dict]:
        modules = db.query(ModuleModel).filter(ModuleModel.project_id == project_id).all()
        return [m.to_dict() for m in modules]

    @staticmethod
    def get_module_by_id(module_id: str, db: Session) -> dict:
        module = db.query(ModuleModel).filter(ModuleModel.id == module_id).first()
        if not module:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")
        return module.to_dict()

    @staticmethod
    def create_module(data: Module, db: Session) -> dict:
        new_module = ModuleModel(
            project_id=data.project_id,
            name=data.name,
            description=data.description,
            allocated_hours=data.allocated_hours,
            consumed_hours=data.consumed_hours or 0.0,
            assigned_to=data.assigned_to,
            status=data.status or "pending"
        )
        db.add(new_module)
        db.commit()
        db.refresh(new_module)
        return new_module.to_dict()

    @staticmethod
    def update_module(module_id: str, updates: dict, db: Session) -> dict:
        module = db.query(ModuleModel).filter(ModuleModel.id == module_id).first()
        if not module:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

        for key, val in updates.items():
            if hasattr(module, key) and key not in ('id', 'created_at', 'project_id'):
                setattr(module, key, val)

        db.commit()
        db.refresh(module)
        return module.to_dict()

    @staticmethod
    def delete_module(module_id: str, db: Session) -> dict:
        module = db.query(ModuleModel).filter(ModuleModel.id == module_id).first()
        if not module:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

        # Cascade delete tasks
        db.query(TaskModel).filter(TaskModel.module_id == module_id).delete()
        db.delete(module)
        db.commit()
        return {"message": "Module deleted successfully"}

    @staticmethod
    def get_module_hours(module_id: str, db: Session) -> dict:
        module = db.query(ModuleModel).filter(ModuleModel.id == module_id).first()
        if not module:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Module not found")

        allocated = module.allocated_hours or 0.0
        consumed = module.consumed_hours or 0.0
        remaining = max(0.0, allocated - consumed)

        return {
            "module_id": module.id,
            "allocated_hours": allocated,
            "consumed_hours": consumed,
            "remaining_hours": remaining,
            "percentage_used": round((consumed / allocated * 100), 2) if allocated > 0 else 0.0
        }
