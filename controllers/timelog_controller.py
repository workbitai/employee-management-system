from typing import List, Optional
from datetime import datetime, timezone
from fastapi import HTTPException, status
from sqlalchemy.orm import Session
from models.timelog import TimeLogModel, TimeLog
from models.project import ModuleModel, TaskModel
from models.attendance import AttendanceModel
from models.user import UserModel, UserRole, User
from utils.time_calc import calculate_timer_duration, _parse_dt, _ist_date_str

class TimelogController:
    @staticmethod
    def get_active_timer(current_user: User, db: Session) -> Optional[dict]:
        running = db.query(TimeLogModel).filter(
            TimeLogModel.user_id == current_user.id,
            TimeLogModel.status == "running"
        ).first()

        if not running:
            return None

        t_dict = running.to_dict()
        t_dict["duration"] = calculate_timer_duration(t_dict)
        return t_dict

    @staticmethod
    def start_timer(start_data: dict, current_user: User, db: Session) -> dict:
        today_str = _ist_date_str()
        # Check today's attendance record
        # In attendance, date can be start of day
        today_att = db.query(AttendanceModel).filter(
            AttendanceModel.user_id == current_user.id
        ).order_by(AttendanceModel.date.desc()).first()

        # Stop any currently running timer first
        TimelogController.stop_active_timer(current_user.id, "switch-task", db)

        module_id = start_data.get("module_id")
        project_id = start_data.get("project_id")
        task_id = start_data.get("task_id")

        # If module specified, check module limits
        if module_id:
            module = db.query(ModuleModel).filter(ModuleModel.id == module_id).first()
            if module:
                if not project_id:
                    project_id = module.project_id

        now = datetime.now(timezone.utc)
        new_timer = TimeLogModel(
            user_id=current_user.id,
            project_id=project_id,
            module_id=module_id,
            task_id=task_id,
            task_name=start_data.get("task_name"),
            task_description=start_data.get("task_description"),
            start_time=now,
            status="running"
        )
        db.add(new_timer)
        db.commit()
        db.refresh(new_timer)

        # Update task status to in_progress if task_id
        if task_id:
            task = db.query(TaskModel).filter(TaskModel.id == task_id).first()
            if task and task.status == "pending":
                task.status = "in_progress"
                task.in_progress_started_at = now.isoformat()
                db.commit()

        return new_timer.to_dict()

    @staticmethod
    def stop_active_timer(user_id: str, stop_reason: Optional[str], db: Session) -> Optional[dict]:
        running = db.query(TimeLogModel).filter(
            TimeLogModel.user_id == user_id,
            TimeLogModel.status == "running"
        ).first()

        if not running:
            return None

        now = datetime.now(timezone.utc)
        running.end_time = now
        running.status = "stopped"
        running.stop_reason = stop_reason or "manual-stop"

        t_dict = running.to_dict()
        duration = calculate_timer_duration(t_dict)
        running.duration = duration

        # Update module consumed hours
        if running.module_id:
            module = db.query(ModuleModel).filter(ModuleModel.id == running.module_id).first()
            if module:
                module.consumed_hours = (module.consumed_hours or 0.0) + duration

        # Update task actual hours
        if running.task_id:
            task = db.query(TaskModel).filter(TaskModel.id == running.task_id).first()
            if task:
                task.actual_hours = (task.actual_hours or 0.0) + duration

        db.commit()
        db.refresh(running)
        return running.to_dict()

    @staticmethod
    def list_timelogs(
        current_user: User,
        db: Session,
        target_date: Optional[str] = None,
        target_user_id: Optional[str] = None,
        project_id: Optional[str] = None
    ) -> List[dict]:
        query = db.query(TimeLogModel)

        # Permissions
        if current_user.role in [UserRole.CEO, UserRole.MANAGER]:
            if target_user_id:
                query = query.filter(TimeLogModel.user_id == target_user_id)
        else:
            query = query.filter(TimeLogModel.user_id == current_user.id)

        if project_id:
            query = query.filter(TimeLogModel.project_id == project_id)

        logs = query.order_by(TimeLogModel.start_time.desc()).all()
        result = []
        for l in logs:
            ld = l.to_dict()
            if ld["status"] == "running":
                ld["duration"] = calculate_timer_duration(ld)
            result.append(ld)
        return result
