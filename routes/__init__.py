from fastapi import APIRouter
from routes.auth_routes import router as auth_router
from routes.user_routes import router as user_router
from routes.project_routes import router as project_router
from routes.module_routes import router as module_router
from routes.task_routes import router as task_router
from routes.timelog_routes import router as timelog_router
from routes.attendance_routes import router as attendance_router
from routes.daily_report_routes import router as daily_report_router
from routes.chat_routes import router as chat_router
from routes.bug_routes import router as bug_router
from routes.notification_routes import router as notification_router
from routes.calendar_event_routes import router as calendar_event_router
from routes.dashboard_routes import router as dashboard_router
from routes.payroll_routes import router as payroll_router
from routes.websocket_routes import router as websocket_router

# Direct router (matches /auth/login, /projects, etc.)
api_router = APIRouter()

routers_list = [
    auth_router,
    user_router,
    project_router,
    module_router,
    task_router,
    timelog_router,
    attendance_router,
    daily_report_router,
    chat_router,
    bug_router,
    notification_router,
    calendar_event_router,
    dashboard_router,
    payroll_router,
]

for r in routers_list:
    api_router.include_router(r)

# Also create /api prefixed router so /api/... requests match
api_prefixed_router = APIRouter(prefix="/api")
for r in routers_list:
    api_prefixed_router.include_router(r)

__all__ = ["api_router", "api_prefixed_router", "websocket_router"]
