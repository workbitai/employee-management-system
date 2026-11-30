import logging
from calendar import monthrange
from typing import List, Dict, Any, Optional
from datetime import datetime, timezone
from sqlalchemy.orm import Session
from models.user import UserModel, UserRole, User
from models.project import ProjectModel, TaskModel, ModuleModel
from models.calendar_event import CalendarEventModel
from models.timelog import TimeLogModel
from models.attendance import AttendanceModel
from utils.time_calc import calculate_timer_duration, _calculate_attendance_total_hours

logger = logging.getLogger("bitai.dashboard")

class DashboardController:
    @staticmethod
    def get_stats(db: Session, current_user: Optional[User] = None) -> dict:
        total_users = db.query(UserModel).filter(UserModel.is_active == True).count()
        total_projects = db.query(ProjectModel).count()
        active_projects = db.query(ProjectModel).filter(ProjectModel.status == "active").count()
        total_modules = db.query(ModuleModel).count()
        total_events = db.query(CalendarEventModel).count()
        active_timers = db.query(TimeLogModel).filter(TimeLogModel.status == "running").count()

        hours_today = 0.0
        if current_user:
            now_utc = datetime.now(timezone.utc)
            today_start = datetime(now_utc.year, now_utc.month, now_utc.day, tzinfo=timezone.utc)
            today_end = datetime(now_utc.year, now_utc.month, now_utc.day, 23, 59, 59, tzinfo=timezone.utc)
            today_logs = db.query(TimeLogModel).filter(
                TimeLogModel.user_id == current_user.id,
                TimeLogModel.start_time >= today_start,
                TimeLogModel.start_time <= today_end
            ).all()
            for log in today_logs:
                hours_today += calculate_timer_duration(log.to_dict())

        return {
            "total_users": total_users,
            "total_projects": total_projects,
            "active_projects": active_projects,
            "total_modules": total_modules,
            "total_events": total_events,
            "active_timers": active_timers,
            "hours_today": round(hours_today, 2),
            "generated_at": datetime.now(timezone.utc).isoformat()
        }

    @staticmethod
    def get_work_hours_dashboard(
        current_user: User,
        db: Session,
        month: Optional[int] = None,
        year: Optional[int] = None,
        target_user_id: Optional[str] = None
    ) -> dict:
        """
        Calculate work hours dashboard data (required, completed, remaining, overtime, chart, calendar)
        using MySQL tables: calendar_events and timelogs.
        """
        user_id = current_user.id
        if target_user_id and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
            user_id = target_user_id

        now = datetime.now(timezone.utc)
        year = int(year) if year else now.year
        month = int(month) if month else now.month
        _, num_days = monthrange(year, month)

        # 1. Fetch calendar events for the selected month
        start_date_str = f"{year}-{month:02d}-01"
        end_date_str = f"{year}-{month:02d}-{num_days:02d}"

        events = db.query(CalendarEventModel).filter(
            CalendarEventModel.date >= start_date_str,
            CalendarEventModel.date <= end_date_str
        ).all()

        event_dates = {e.date: e for e in events}

        # 2. Identify working days, Sundays (weekends), and holidays
        working_days = 0
        weekends = set()
        holidays = set()
        daily_required = {}

        for day in range(1, num_days + 1):
            date_obj = datetime(year, month, day)
            date_str = f"{year}-{month:02d}-{day:02d}"
            weekday = date_obj.weekday()

            if weekday == 6:  # Sunday
                weekends.add(date_str)
                daily_required[day] = 0
            elif date_str in event_dates:
                event = event_dates[date_str]
                ev_type = (event.event_type or "").lower()
                if ev_type in ['holiday', 'vacation']:
                    holidays.add(date_str)
                    daily_required[day] = 0
                else:
                    working_days += 1
                    daily_required[day] = 9
            else:
                working_days += 1
                daily_required[day] = 9

        # 3. Query all timelogs for this user in this month
        start_of_month = datetime(year, month, 1, 0, 0, 0, tzinfo=timezone.utc)
        end_of_month = datetime(year, month, num_days, 23, 59, 59, tzinfo=timezone.utc)

        timelogs = db.query(TimeLogModel).filter(
            TimeLogModel.user_id == user_id,
            TimeLogModel.start_time >= start_of_month,
            TimeLogModel.start_time <= end_of_month
        ).all()

        daily_logged = {day: 0.0 for day in range(1, num_days + 1)}

        for log in timelogs:
            duration = calculate_timer_duration(log.to_dict())
            st = log.start_time
            if st:
                if st.year == year and st.month == month:
                    day = st.day
                    if day in daily_logged:
                        daily_logged[day] += duration

        # 4. Build calendar_data
        calendar_data = {}
        for day in range(1, num_days + 1):
            date_str = f"{year}-{month:02d}-{day:02d}"
            logged = daily_logged.get(day, 0.0)

            if date_str in weekends:
                calendar_data[day] = {"type": "sunday", "hours": round(logged, 2)}
            elif date_str in holidays:
                evt = event_dates.get(date_str)
                event_name = evt.title if (evt and evt.title) else "Holiday"
                calendar_data[day] = {
                    "type": "holiday",
                    "hours": round(logged, 2),
                    "event": event_name
                }
            else:
                calendar_data[day] = {
                    "type": "worked" if logged > 0 else "regular",
                    "hours": round(logged, 2)
                }

        # 5. Calculate summary metrics
        total_from_calendar = sum(daily_logged.get(day, 0.0) for day in range(1, num_days + 1))
        required_hours = working_days * 9
        completed_hours = round(total_from_calendar, 2)
        remaining_hours = max(0.0, round(required_hours - completed_hours, 2))
        overtime_hours = max(0.0, round(completed_hours - required_hours, 2))
        completion_percentage = round((completed_hours / required_hours * 100), 1) if required_hours > 0 else 0.0

        # 6. Build monthly chart data
        chart_data = []
        for day in range(1, num_days + 1):
            chart_data.append({
                "day": day,
                "required": daily_required.get(day, 0),
                "logged": round(daily_logged.get(day, 0.0), 2)
            })

        month_display_name = datetime(year, month, 1).strftime("%B %Y")
        logger.info(f"Generated work hours dashboard for user={user_id}, month={year}-{month:02d}: completed={completed_hours}h / {required_hours}h")

        return {
            "summary": {
                "required_hours": required_hours,
                "working_days": working_days,
                "completed_hours": completed_hours,
                "completion_percentage": completion_percentage,
                "remaining_hours": remaining_hours,
                "overtime_hours": overtime_hours
            },
            "chart_data": chart_data,
            "calendar_data": calendar_data,
            "month": month,
            "year": year,
            "month_name": month_display_name
        }

    @staticmethod
    def get_user_activity(db: Session) -> List[dict]:
        now_utc = datetime.now(timezone.utc)
        today_start = datetime(now_utc.year, now_utc.month, now_utc.day, tzinfo=timezone.utc)
        today_end = datetime(now_utc.year, now_utc.month, now_utc.day, 23, 59, 59, tzinfo=timezone.utc)

        users = db.query(UserModel).filter(UserModel.is_active == True).all()
        activity = []

        for u in users:
            # Check attendance today
            att = db.query(AttendanceModel).filter(
                AttendanceModel.user_id == u.id,
                AttendanceModel.date >= today_start,
                AttendanceModel.date <= today_end
            ).first()

            # Check active timer
            active_timer = db.query(TimeLogModel).filter(
                TimeLogModel.user_id == u.id,
                TimeLogModel.status == "running"
            ).first()

            timer_dict = None
            if active_timer:
                timer_dict = active_timer.to_dict()
                timer_dict["duration"] = calculate_timer_duration(timer_dict)

            att_dict = None
            total_hours = 0.0
            if att:
                att_dict = att.to_dict()
                total_hours = _calculate_attendance_total_hours(att_dict, now_utc)

            activity.append({
                "user": u.to_dict(),
                "attendance": att_dict,
                "active_timer": timer_dict,
                "total_hours_today": total_hours,
                "is_present": att is not None and att.status == "present"
            })

        return activity
