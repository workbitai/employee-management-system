from typing import List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.bug import BugModel, Bug
from models.user import UserRole, User

class BugController:
    @staticmethod
    def list_bugs(current_user: User, db: Session, project_id: Optional[str] = None) -> List[dict]:
        query = db.query(BugModel)
        if project_id:
            query = query.filter(BugModel.project_id == project_id)

        if current_user.role not in [UserRole.CEO, UserRole.MANAGER, UserRole.QA_TESTER]:
            query = query.filter(BugModel.assigned_to == current_user.id)

        bugs = query.order_by(BugModel.created_at.desc()).all()
        return [b.to_dict() for b in bugs]

    @staticmethod
    def create_bug(data: Bug, current_user: User, db: Session) -> dict:
        new_bug = BugModel(
            project_id=data.project_id,
            title=data.title,
            description=data.description,
            severity=data.severity or "medium",
            status=data.status or "open",
            reported_by=current_user.id,
            reporter_name=current_user.name,
            assigned_to=data.assigned_to,
            screenshots=data.screenshots or [],
            steps_to_reproduce=data.steps_to_reproduce,
            expected_behavior=data.expected_behavior,
            actual_behavior=data.actual_behavior
        )
        db.add(new_bug)
        db.commit()
        db.refresh(new_bug)
        return new_bug.to_dict()

    @staticmethod
    def get_bug_by_id(bug_id: str, db: Session) -> dict:
        bug = db.query(BugModel).filter(BugModel.id == bug_id).first()
        if not bug:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")
        return bug.to_dict()

    @staticmethod
    def update_bug(bug_id: str, updates: dict, current_user: User, db: Session) -> dict:
        bug = db.query(BugModel).filter(BugModel.id == bug_id).first()
        if not bug:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")

        for key, val in updates.items():
            if hasattr(bug, key) and key not in ('id', 'created_at', 'reported_by'):
                setattr(bug, key, val)

        if updates.get("status") in ["resolved", "closed"] and not bug.resolved_at:
            bug.resolved_at = datetime.now(timezone.utc)

        db.commit()
        db.refresh(bug)
        return bug.to_dict()

    @staticmethod
    def delete_bug(bug_id: str, current_user: User, db: Session) -> dict:
        bug = db.query(BugModel).filter(BugModel.id == bug_id).first()
        if not bug:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Bug not found")

        db.delete(bug)
        db.commit()
        return {"message": "Bug deleted successfully"}
