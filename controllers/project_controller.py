import uuid
from typing import List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.project import ProjectModel, ModuleModel, TaskModel, Project
from models.chat import ChatStreamModel
from models.user import UserModel, UserRole, User

class ProjectController:
    @staticmethod
    def list_projects(current_user: User, db: Session) -> List[dict]:
        projects = db.query(ProjectModel).all()
        result = []
        is_privileged = current_user.role in [UserRole.CEO, UserRole.MANAGER, UserRole.QA_TESTER]

        for p in projects:
            members = p.team_members or []
            if is_privileged or current_user.id in members or p.created_by == current_user.id:
                p_dict = p.to_dict()
                p_dict["team_members_count"] = len(members)
                # Count modules
                p_dict["modules_count"] = db.query(ModuleModel).filter(ModuleModel.project_id == p.id).count()
                result.append(p_dict)
        return result

    @staticmethod
    def get_project_by_id(project_id: str, current_user: User, db: Session) -> dict:
        project = db.query(ProjectModel).filter(ProjectModel.id == project_id).first()
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        members = project.team_members or []
        is_privileged = current_user.role in [UserRole.CEO, UserRole.MANAGER, UserRole.QA_TESTER]
        if not is_privileged and current_user.id not in members and project.created_by != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Access denied to this project")

        p_dict = project.to_dict()
        p_dict["modules_count"] = db.query(ModuleModel).filter(ModuleModel.project_id == project.id).count()
        return p_dict

    @staticmethod
    def create_project(data: Project, current_user: User, db: Session) -> dict:
        new_project = ProjectModel(
            name=data.name,
            description=data.description,
            budget=data.budget,
            start_date=data.start_date,
            end_date=data.end_date,
            created_by=current_user.id,
            team_members=data.team_members or [current_user.id],
            status=data.status or "active"
        )
        db.add(new_project)
        db.commit()
        db.refresh(new_project)

        # Automatically create chat stream for project
        project_stream = ChatStreamModel(
            name=f"{data.name} Team",
            type="project",
            description=f"Stream for {data.name}",
            project_id=new_project.id,
            members=new_project.team_members,
            created_by=current_user.id
        )
        db.add(project_stream)
        db.commit()

        return new_project.to_dict()

    @staticmethod
    def update_project(project_id: str, updates: dict, current_user: User, db: Session) -> dict:
        project = db.query(ProjectModel).filter(ProjectModel.id == project_id).first()
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        for key, val in updates.items():
            if hasattr(project, key) and key not in ('id', 'created_at', 'created_by'):
                setattr(project, key, val)

        db.commit()
        db.refresh(project)
        return project.to_dict()

    @staticmethod
    def delete_project(project_id: str, current_user: User, db: Session) -> dict:
        project = db.query(ProjectModel).filter(ProjectModel.id == project_id).first()
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        # Cascade delete modules and tasks
        db.query(TaskModel).filter(TaskModel.project_id == project_id).delete()
        db.query(ModuleModel).filter(ModuleModel.project_id == project_id).delete()
        db.delete(project)
        db.commit()
        return {"message": "Project and associated modules/tasks deleted successfully"}

    @staticmethod
    def add_team_member(project_id: str, user_id: str, db: Session) -> dict:
        project = db.query(ProjectModel).filter(ProjectModel.id == project_id).first()
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        members = list(project.team_members or [])
        if user_id not in members:
            members.append(user_id)
            project.team_members = members
            db.commit()

            # Also update stream members
            stream = db.query(ChatStreamModel).filter(ChatStreamModel.project_id == project_id).first()
            if stream:
                s_members = list(stream.members or [])
                if user_id not in s_members:
                    s_members.append(user_id)
                    stream.members = s_members
                    db.commit()

        return project.to_dict()

    @staticmethod
    def remove_team_member(project_id: str, user_id: str, db: Session) -> dict:
        project = db.query(ProjectModel).filter(ProjectModel.id == project_id).first()
        if not project:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Project not found")

        members = list(project.team_members or [])
        if user_id in members:
            members.remove(user_id)
            project.team_members = members
            db.commit()

        return project.to_dict()
