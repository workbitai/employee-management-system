import pytz
from datetime import datetime, timezone, timedelta
from typing import Optional, Dict, Any, List

def _parse_dt(val) -> Optional[datetime]:
    if not val:
        return None
    if isinstance(val, datetime):
        if val.tzinfo is None:
            return val.replace(tzinfo=timezone.utc)
        return val
    if isinstance(val, str):
        try:
            # Handle ISO with or without Z
            cleaned = val.replace('Z', '+00:00')
            dt = datetime.fromisoformat(cleaned)
            if dt.tzinfo is None:
                dt = dt.replace(tzinfo=timezone.utc)
            return dt
        except Exception:
            return None
    return None

def _ist_date_str(now_utc: Optional[datetime] = None) -> str:
    ist = pytz.timezone('Asia/Kolkata')
    base = now_utc or datetime.now(timezone.utc)
    if base.tzinfo is None:
        base = base.replace(tzinfo=timezone.utc)
    return base.astimezone(ist).date().isoformat()

def _calculate_attendance_total_hours(attendance_data: Dict[str, Any], now_utc: Optional[datetime] = None) -> float:
    now = now_utc or datetime.now(timezone.utc)
    if now.tzinfo is None:
        now = now.replace(tzinfo=timezone.utc)

    sessions = attendance_data.get('sessions', []) or []
    total_hours = 0.0

    for sess in sessions:
        if isinstance(sess, dict):
            start = _parse_dt(sess.get('check_in'))
            end = _parse_dt(sess.get('check_out'))
            if not start:
                continue
            if end:
                total_hours += (end - start).total_seconds() / 3600
            else:
                total_hours += (now - start).total_seconds() / 3600

    return max(0.0, float(total_hours))

def calculate_timer_duration(timelog_data: Dict[str, Any]) -> float:
    """Calculate timer duration in hours from timelog dictionary or model"""
    if not timelog_data:
        return 0.0
    
    start_time_val = timelog_data.get('start_time')
    if not start_time_val:
        return 0.0
    
    status = timelog_data.get('status', 'stopped')
    if status == 'stopped' and timelog_data.get('duration'):
        return float(timelog_data.get('duration', 0.0))
    
    start_dt = _parse_dt(start_time_val)
    if not start_dt:
        return 0.0

    end_time_val = timelog_data.get('end_time')
    if end_time_val:
        end_dt = _parse_dt(end_time_val)
    else:
        end_dt = datetime.now(timezone.utc)

    if end_dt and start_dt:
        seconds = max(0.0, (end_dt - start_dt).total_seconds())
        return round(seconds / 3600.0, 4)
    return 0.0

def _days_in_month(year: int, month: int) -> int:
    if month == 12:
        next_month = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
    else:
        next_month = datetime(year, month + 1, 1, tzinfo=timezone.utc)
    this_month = datetime(year, month, 1, tzinfo=timezone.utc)
    return (next_month - this_month).days
