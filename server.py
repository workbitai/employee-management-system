"""
BitAI Backend Server - MySQL & MVC Architecture
Restructured into Models, Controllers, and Routes (FastAPI + SQLAlchemy + MySQL)

Legacy MongoDB code is 100% preserved and commented out below for reference.
"""

import logging
from datetime import datetime, timezone
from typing import Dict, Any
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles

from config.settings import settings
from config.database import init_db, SessionLocal, engine
from utils.security import init_ceo_user
from routes import api_router, api_prefixed_router, websocket_router

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger("bitai.server")

# Create FastAPI app
app = FastAPI(
    title="BitAI API (MySQL MVC Edition)",
    description="Employee Management System API structured with Models, Controllers, and Routes",
    version="2.0.0"
)

# CORS Configuration
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS if settings.CORS_ORIGINS else ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Static file serving for uploads
app.mount("/uploads", StaticFiles(directory=str(settings.UPLOAD_DIR)), name="uploads")

# Include Modular Routers
app.include_router(api_router)
app.include_router(api_prefixed_router)
app.include_router(websocket_router)

# Health & Root Endpoints
@app.get("/")
async def root() -> Dict[str, Any]:
    return {
        "message": "BitAI Backend API (MySQL MVC) is running",
        "version": settings.VERSION,
        "database": "MySQL",
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "docs": "/docs",
        "health": "/healthz"
    }

@app.head("/healthz")
async def healthz_head() -> Dict[str, Any]:
    return {"ok": True, "ts": datetime.now(timezone.utc).isoformat()}

@app.get("/healthz")
async def healthz_get() -> Dict[str, Any]:
    db_status = "connected"
    try:
        with engine.connect() as conn:
            pass
    except Exception as e:
        db_status = f"warning: {str(e)}"

    return {
        "ok": True,
        "ts": datetime.now(timezone.utc).isoformat(),
        "status": "healthy",
        "database": db_status
    }

# Startup Event: Initialize MySQL Database, Tables, and Seed CEO
@app.on_event("startup")
async def startup_event():
    logger.info("Initializing MySQL database and tables...")
    try:
        init_db()
        db = SessionLocal()
        try:
            init_ceo_user(db)
        finally:
            db.close()
        logger.info("MySQL Database initialization complete.")
    except Exception as e:
        logger.error(f"MySQL initialization notice: {e}")


# ==============================================================================================
# ==============================================================================================
#                      LEGACY CODE (PRESERVED & COMMENTED OUT AS REQUESTED)
#                  The original monolithic MongoDB server code is preserved below.
# ==============================================================================================
# ==============================================================================================

# from fastapi import FastAPI, APIRouter, HTTPException, Depends, status, WebSocket, WebSocketDisconnect, UploadFile, File, Form,Body
# from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
# from dotenv import load_dotenv
# from calendar import monthrange
# from datetime import datetime, timezone
# from starlette.middleware.cors import CORSMiddleware
# from motor.motor_asyncio import AsyncIOMotorClient
# import certifi
# from jose import JWTError, jwt
# from passlib.context import CryptContext
# from datetime import datetime, timezone, timedelta
# from pydantic import BaseModel, Field, ConfigDict, EmailStr
# from typing import List, Optional, Dict, Any
# from pathlib import Path
# from apscheduler.schedulers.asyncio import AsyncIOScheduler
# from apscheduler.triggers.cron import CronTrigger
# import os
# import logging
# import uuid
# import aiofiles
# import json
# import pytz
# import asyncio
# import pymongo
#
# from db import db
#
# ROOT_DIR = Path(__file__).parent
# load_dotenv(ROOT_DIR / '.env')
#
# # Configure logging FIRST before it's used anywhere
# logging.basicConfig(
#     level=logging.INFO,
#     format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
# )
# logger = logging.getLogger(__name__)
#
#
# def _parse_dt(value: Any) -> Optional[datetime]:
#     if value is None:
#         return None
#     if isinstance(value, datetime):
#         return value
#     if isinstance(value, str):
#         try:
#             dt = datetime.fromisoformat(value.replace('Z', '+00:00'))
#         except Exception:
#             return None
#         if dt.tzinfo is None:
#             dt = dt.replace(tzinfo=timezone.utc)
#         return dt
#     return None
#
#
# def _ist_date_str(now_utc: Optional[datetime] = None) -> str:
#     ist = pytz.timezone('Asia/Kolkata')
#     base = now_utc or datetime.now(timezone.utc)
#     if base.tzinfo is None:
#         base = base.replace(tzinfo=timezone.utc)
#     return base.astimezone(ist).date().isoformat()
#
#
# def _calculate_attendance_total_hours(attendance_doc: dict, now_utc: Optional[datetime] = None) -> float:
#     now = now_utc or datetime.now(timezone.utc)
#     if now.tzinfo is None:
#         now = now.replace(tzinfo=timezone.utc)
#
#     sessions = attendance_doc.get('sessions', []) or []
#     total_hours = 0.0
#
#     for sess in sessions:
#
#         start = _parse_dt(sess.get('check_in'))
#         print("start ",start)
#         end = _parse_dt(sess.get('check_out'))
#         print("end",end)
#         print("total_hours   -----",total_hours)
#         if not start:
#             continue
#         if end:
#             total_hours += (end - start).total_seconds() / 3600
#             print("total_hours data",total_hours)
#         else:
#             total_hours += (now - start).total_seconds() / 3600
#     print("max(0.0, float(total_hours))",max(0.0, float(total_hours)))
#     return max(0.0, float(total_hours))
#
#
# def _days_in_month(year: int, month: int) -> int:
#     if month == 12:
#         next_month = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
#     else:
#         next_month = datetime(year, month + 1, 1, tzinfo=timezone.utc)
#     this_month = datetime(year, month, 1, tzinfo=timezone.utc)
#     return (next_month - this_month).days
#
# # MongoDB connection - use the one from db.py
# try:
#     # Test the connection from db.py
#     from db import db, client
#     logger.info("✅ Using MongoDB connection from db.py")
# except Exception as e:
#     logger.error(f"❌ Failed to import database connection: {e}")
#     # Fallback connection
#     mongo_url = os.environ.get('MONGO_URL', 'mongodb://localhost:27017')
#     try:
#         is_srv = mongo_url.startswith('mongodb+srv://')
#         client = AsyncIOMotorClient(
#             mongo_url,
#             serverSelectionTimeoutMS=10000,
#             connectTimeoutMS=10000,
#             socketTimeoutMS=10000,
#             maxPoolSize=50,
#             minPoolSize=1,
#             directConnection=not is_srv,
#             tls=True,
#             tlsAllowInvalidCertificates=False,
#             tlsAllowInvalidHostnames=False,
#             retryWrites=True,
#             w='majority',
#             tlsCAFile=certifi.where()
#         )
#         db = client[os.environ.get('DB_NAME', 'bitai')]
#         logger.info("✅ Created fallback MongoDB connection")
#     except Exception as e:
#         logger.error(f"❌ MongoDB connection failed: {e}")
#         client = None
#         db = None
#
# # JWT Configuration
# SECRET_KEY = os.environ.get('SECRET_KEY', 'your-secret-key-change-in-production-2024')
# ALGORITHM = "HS256"
# ACCESS_TOKEN_EXPIRE_MINUTES = 525600  # 365 days (1 year - no auto-logout, user stays logged in until manual logout)
#
# # Password hashing
# pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
# security = HTTPBearer()
#
# # Configure logging FIRST
# logging.basicConfig(
#     level=logging.INFO,
#     format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
# )
# logger = logging.getLogger(__name__)
#
# # Create the main app with increased file upload limit (400 MB)
# app = FastAPI(
#     title="BitAI API",
#     description="Employee Management System API",
#     version="1.0.0"
# )
#
# # Note: FastAPI/Starlette default max body size is unlimited
# # But we'll add this to environment configuration
# # Set max request body size to 400MB (400 * 1024 * 1024 bytes)
# MAX_UPLOAD_SIZE = 400 * 1024 * 1024  # 400 MB
#
# # CORS configuration - Add middleware BEFORE routes
# cors_origins_env = os.environ.get('CORS_ORIGINS', 'https://bitaiinfotech.com,' 
# 'http://localhost:3000,' 
# 'http://localhost:3001')
# logger.info(f"🔧 CORS Origins from env: {cors_origins_env}")
#
# if cors_origins_env == '*':
#     allow_origins = ["*"]
#     logger.info("✅ CORS: Allowing all origins (*)")
# else:
#     allow_origins = [origin.strip() for origin in cors_origins_env.split(',') if origin.strip()]
#     # Also add origins without trailing slash
#     additional_origins = []
#     for origin in allow_origins:
#         if origin.endswith('/'):
#             additional_origins.append(origin.rstrip('/'))
#         else:
#             additional_origins.append(origin + '/')
#     allow_origins = list(set(allow_origins + additional_origins))
#     logger.info(f"✅ CORS: Allowing origins: {allow_origins}")
#
# app.add_middleware(
#     CORSMiddleware,
#     allow_credentials=True,
#     allow_origins=allow_origins,
#     allow_methods=["GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"],
#     allow_headers=["*"],
#     expose_headers=["*"],
#     max_age=3600,
# )
#
# api_router = APIRouter(prefix="/api")
#
# # ---------- HEALTH ----------
# @app.get("/")
# async def root() -> Dict[str, Any]:
#     return {
#         "message": "BitAI Backend API is running",
#         "version": "1.0.0",
#         "timestamp": datetime.utcnow().isoformat(),
#         "docs": "/docs",
#         "health": "/healthz"
#     }
#
# @app.head("/healthz")
# async def healthz_head() -> Dict[str, Any]:
#     return {"ok": True, "ts": datetime.utcnow().isoformat()}
#
# @app.get("/healthz")
# async def healthz_get() -> Dict[str, Any]:
#     # Test database connection
#     db_status = "unknown"
#     try:
#         if db is not None:
#             # Try to ping the database
#             await db.command("ping")
#             db_status = "connected"
#         else:
#             db_status = "not_initialized"
#     except Exception as e:
#         db_status = f"error: {str(e)}"
#
#     return {
#         "ok": True, 
#         "ts": datetime.utcnow().isoformat(), 
#         "status": "healthy",
#         "database": db_status
#     }
#
# # ---------- SERVER TIME (for timer calculations independent of system time changes) ----------
# @api_router.get("/time/now")
# async def get_server_time():
#     """Returns current server time in UTC ISO format. Used to make timer calculations independent of client system time changes."""
#     return {
#         "server_time": datetime.now(timezone.utc).isoformat(),
#         "timestamp": datetime.now(timezone.utc).timestamp()
#     }
#
# # ---------- ACTIVE TIMER (stub) ----------
# @app.get("/timelogs/active")
# async def timelog_active() -> Dict[str, Any]:
#     # Frontend expects a shape like this. Update when you implement real timers.
#     return {"active": False, "timelog": None}
#
# # ---------- NOTIFICATIONS (stubs) ----------
# @app.get("/notifications")
# async def notifications_list() -> Dict[str, Any]:
#     # Return empty list for now so UI doesn’t 404
#     return {"items": []}
#
# @app.get("/notifications/unread-count")
# async def notifications_unread() -> Dict[str, int]:
#     # Zero unread by default
#     return {"count": 0}
#
# # ---------- DASHBOARD STATS (this fixes your crash) ----------
# @app.get("/dashboard/stats")
# async def dashboard_stats() -> Dict[str, Any]:
#     # Adjust collection names if yours are different
#     try:
#         total_users = await db["users"].count_documents({})
#     except Exception:
#         total_users = 0
#     try:
#         total_projects = await db["projects"].count_documents({})
#     except Exception:
#         total_projects = 0
#     try:
#         total_events = await db["calendar_events"].count_documents({})
#     except Exception:
#         total_events = 0
#
#     # Your frontend expects these exact keys:
#     return {
#         "total_users": total_users,
#         "total_projects": total_projects,
#         "total_events": total_events,
#         "generated_at": datetime.utcnow().isoformat(),
#     }
# # WebSocket connection manager
# class ConnectionManager:
#     def __init__(self):
#         self.active_connections: Dict[str, WebSocket] = {}
#         self.user_presence: Dict[str, str] = {}  # user_id -> status (online/away/offline)
#
#     async def connect(self, websocket: WebSocket, user_id: str):
#         await websocket.accept()
#         self.active_connections[user_id] = websocket
#         self.user_presence[user_id] = "online"
#         await self.broadcast_presence(user_id, "online")
#
#     def disconnect(self, user_id: str):
#         if user_id in self.active_connections:
#             del self.active_connections[user_id]
#         self.user_presence[user_id] = "offline"
#
#     async def send_personal_message(self, message: dict, user_id: str):
#         if user_id in self.active_connections:
#             try:
#                 print(f"✅ WebSocket: Sending message type '{message.get('type')}' to user {user_id}")
#                 await self.active_connections[user_id].send_json(message)
#                 print(f"✅ WebSocket: Message sent successfully to {user_id}")
#             except Exception as e:
#                 print(f"❌ WebSocket: Failed to send to {user_id}: {str(e)}")
#         else:
#             print(f"⚠️  WebSocket: User {user_id} not connected (no active connection)")
#
#     async def broadcast(self, message: dict, exclude_user: Optional[str] = None):
#         for user_id, connection in self.active_connections.items():
#             if user_id != exclude_user:
#                 try:
#                     await connection.send_json(message)
#                 except:
#                     pass
#
#     async def broadcast_presence(self, user_id: str, status: str):
#         message = {
#             "type": "presence_update",
#             "user_id": user_id,
#             "status": status,
#             "timestamp": datetime.now(timezone.utc).isoformat()
#         }
#         await self.broadcast(message)
#
# manager = ConnectionManager()
#
# # Helper function to clean data for WebSocket JSON serialization
# def clean_for_websocket(data: dict) -> dict:
#     """Remove MongoDB ObjectId and convert datetime objects for JSON serialization"""
#     cleaned = data.copy()
#
#     # Remove _id field (MongoDB ObjectId causes JSON serialization error)
#     if '_id' in cleaned:
#         del cleaned['_id']
#
#     # Convert datetime objects to ISO strings
#     for key, value in cleaned.items():
#         if isinstance(value, datetime):
#             cleaned[key] = value.isoformat()
#
#     return cleaned
#
# # Initialize scheduler
# scheduler = AsyncIOScheduler()
#
# # ============== AUTO-LOGOUT FUNCTION ==============
#
# async def auto_logout_at_midnight():
#     """
#     Auto-logout function that runs at midnight IST (00:00 IST)
#     - Stops all running timers
#     - Adds all duration directly to consumed_hours
#     - Marks reason as 'auto-midnight-logout'
#     - Creates audit log entries
#     """
#     try:
#         ist = pytz.timezone('Asia/Kolkata')
#         current_time = datetime.now(ist)
#         logger.info(f"Running auto-logout at midnight IST: {current_time}")
#
#         # Find all running time logs
#         running_logs = await db.timelogs.find({"status": "running"}).to_list(length=None)
#
#         for log in running_logs:
#             # Calculate duration
#             start_time = log['start_time']
#             if isinstance(start_time, str):
#                 start_time = datetime.fromisoformat(start_time)
#             if not start_time.tzinfo:
#                 start_time = start_time.replace(tzinfo=timezone.utc)
#
#             end_time = datetime.now(timezone.utc)
#             duration = (end_time - start_time).total_seconds() / 3600  # hours
#
#             # Get user for logging
#             user = await db.users.find_one({"id": log['user_id']}, {"_id": 0})
#
#             # Update time log - no approval needed, directly consumed
#             update_data = {
#                 "status": "stopped",
#                 "end_time": end_time.isoformat(),
#                 "duration": duration,
#                 "stop_reason": "auto-midnight-logout"
#             }
#
#             await db.timelogs.update_one(
#                 {"id": log['id']},
#                 {"$set": update_data}
#             )
#
#             # Update module hours - add directly to consumed_hours
#             if log.get('module_id'):
#                 await db.modules.update_one(
#                     {"id": log['module_id']},
#                     {"$inc": {"consumed_hours": duration}}
#                 )
#
#             # Create audit log
#             audit_entry = {
#                 "id": str(uuid.uuid4()),
#                 "action": "auto_logout",
#                 "entity_type": "time_log",
#                 "entity_id": log['id'],
#                 "user_id": log['user_id'],
#                 "performed_by": "system",
#                 "details": f"Auto-logout at midnight IST. Timer duration: {duration:.2f} hours",
#                 "timestamp": datetime.now(timezone.utc).isoformat()
#             }
#             await db.audit_logs.insert_one(audit_entry)
#
#             # Send notification to user
#             notification = {
#                 "id": str(uuid.uuid4()),
#                 "user_id": log['user_id'],
#                 "type": "timer_auto_stopped",
#                 "title": "Timer Auto-Stopped",
#                 "message": f"Your running timer was automatically stopped at midnight (Duration: {duration:.2f}h).",
#                 "read": False,
#                 "created_at": datetime.now(timezone.utc).isoformat()
#             }
#             await db.notifications.insert_one(notification)
#
#             # Send real-time notification via WebSocket (clean ObjectId)
#             notification_clean = clean_for_websocket(notification)
#             await manager.send_personal_message({
#                 "type": "notification",
#                 "data": notification_clean
#             }, log['user_id'])
#
#             user_name = user.get('name', log['user_id']) if user else log['user_id']
#             logger.info(f"  - Stopped timer for {user_name}, duration: {duration:.2f}h")
#
#         logger.info(f"Auto-logout completed. Stopped {len(running_logs)} running timers.")
#
#     except Exception as e:
#         logger.error(f"Error in auto_logout_at_midnight: {str(e)}")
#
# # ============== AUTO-LUNCH BREAK FUNCTION ==============
#
# async def auto_lunch_break():
#     """
#     Auto-lunch break function that runs at 2:00 PM IST (14:00 IST)
#     - Stops all running timers for mandatory 30-minute lunch break
#     - Adds all duration directly to consumed_hours
#     - Marks reason as 'auto-lunch-break'
#     - Creates audit log entries and notifications
#     """
#     try:
#         ist = pytz.timezone('Asia/Kolkata')
#         current_time = datetime.now(ist)
#         logger.info(f"Running auto-lunch break at 2:00 PM IST: {current_time}")
#
#         # Find all running time logs
#         running_logs = await db.timelogs.find({"status": "running"}).to_list(length=None)
#
#         if not running_logs:
#             logger.info("No running timers found for lunch break.")
#             return
#
#         logger.info(f"Found {len(running_logs)} running timers. Stopping for lunch break...")
#         stopped_count = 0
#
#         for log in running_logs:
#             # Calculate duration
#             start_time = log['start_time']
#             if isinstance(start_time, str):
#                 start_time = datetime.fromisoformat(start_time)
#             if not start_time.tzinfo:
#                 start_time = start_time.replace(tzinfo=timezone.utc)
#
#             end_time = datetime.now(timezone.utc)
#             duration = (end_time - start_time).total_seconds() / 3600  # hours
#
#             # Get user for logging
#             user = await db.users.find_one({"id": log['user_id']}, {"_id": 0})
#
#             if not user:
#                 continue
#
#             # Update time log - no approval needed, directly consumed
#             update_data = {
#                 "status": "stopped",
#                 "end_time": end_time.isoformat(),
#                 "duration": duration,
#                 "stop_reason": "auto-lunch-break"
#             }
#
#             await db.timelogs.update_one(
#                 {"id": log['id']},
#                 {"$set": update_data}
#             )
#
#             # Update module hours - add directly to consumed_hours
#             if log.get('module_id'):
#                 await db.modules.update_one(
#                     {"id": log['module_id']},
#                     {"$inc": {"consumed_hours": duration}}
#                 )
#
#             # Create audit log
#             audit_entry = {
#                 "id": str(uuid.uuid4()),
#                 "action": "auto_lunch_break",
#                 "entity_type": "time_log",
#                 "entity_id": log['id'],
#                 "user_id": log['user_id'],
#                 "performed_by": "system",
#                 "details": f"Auto-stopped for lunch break at 2:00 PM IST. Timer duration: {duration:.2f} hours",
#                 "timestamp": datetime.now(timezone.utc).isoformat()
#             }
#             await db.audit_logs.insert_one(audit_entry)
#
#             # Send notification to user
#             notification = {
#                 "id": str(uuid.uuid4()),
#                 "user_id": log['user_id'],
#                 "sender_id": "system",
#                 "sender_name": "System",
#                 "notification_type": "lunch_break",
#                 "type": "timer_auto_stopped",
#                 "title": "🍽️ Lunch Break Time!",
#                 "message": f"Your timer has been automatically stopped for the mandatory 30-minute lunch break (Duration: {duration:.2f}h). Please take a break for your health. You can resume work at 2:30 PM IST.",
#                 "is_read": False,
#                 "read": False,
#                 "created_at": datetime.now(timezone.utc).isoformat()
#             }
#             await db.notifications.insert_one(notification)
#
#             # Send real-time notification via WebSocket (clean ObjectId)
#             notification_clean = clean_for_websocket(notification)
#             await manager.send_personal_message({
#                 "type": "notification",
#                 "data": notification_clean
#             }, log['user_id'])
#
#             stopped_count += 1
#             logger.info(f"  - Stopped timer for {user.get('name', log['user_id'])}, duration: {duration:.2f}h")
#
#         logger.info(f"Lunch break: {stopped_count} timers stopped successfully.")
#         logger.info(f"Users can resume work at 2:30 PM IST.")
#
#     except Exception as e:
#         logger.error(f"Error in auto_lunch_break: {str(e)}")
#         import traceback
#         traceback.print_exc()
#
# # ============== CHECK MODULE HOURS AND STOP TIMERS ==============
#
# async def check_and_stop_exhausted_timers():
#     """
#     Background job that runs every 5 minutes
#     - Checks all running timers against their module hours
#     - Stops timers when module hours are exhausted (consumed >= allocated)
#     - Sends notification to users
#     """
#     try:
#         logger.info(f"[{datetime.now()}] Checking for exhausted module hours...")
#
#         # Find all running timers with modules
#         running_timers = await db.timelogs.find({"status": "running", "module_id": {"$exists": True, "$ne": None}}).to_list(length=None)
#
#         if not running_timers:
#             logger.info("No running timers with modules found.")
#             return
#
#         logger.info(f"Checking {len(running_timers)} running timers...")
#         stopped_count = 0
#
#         for timer in running_timers:
#             # Get module details
#             module = await db.modules.find_one({"id": timer['module_id']}, {"_id": 0})
#             if not module:
#                 continue
#
#             allocated = module.get('allocated_hours', 0)
#             consumed = module.get('consumed_hours', 0)
#
#             # Calculate current timer duration
#             start_time = timer['start_time']
#             if isinstance(start_time, str):
#                 start_time = datetime.fromisoformat(start_time)
#             if not start_time.tzinfo:
#                 start_time = start_time.replace(tzinfo=timezone.utc)
#
#             current_duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#
#             # Check if adding current duration would exceed allocated hours
#             projected_consumed = consumed + current_duration
#
#             if projected_consumed >= allocated:
#                 # Stop the timer - module hours exhausted
#                 logger.info(f"⚠️ Stopping timer {timer['id']} - Module '{module.get('name')}' hours exhausted ({projected_consumed:.2f}h >= {allocated:.1f}h)")
#
#                 # Calculate how much time can be added (up to the limit)
#                 actual_duration = max(0, allocated - consumed)
#
#                 # Stop timer
#                 await db.timelogs.update_one(
#                     {"id": timer['id']},
#                     {"$set": {
#                         "status": "stopped",
#                         "duration": actual_duration,
#                         "end_time": datetime.now(timezone.utc).isoformat(),
#                         "stop_reason": "module-hours-exhausted"
#                     }}
#                 )
#
#                 # Update module hours
#                 if actual_duration > 0:
#                     await db.modules.update_one(
#                         {"id": timer['module_id']},
#                         {"$inc": {"consumed_hours": actual_duration}}
#                     )
#
#                 # Get user info
#                 user = await db.users.find_one({"id": timer['user_id']}, {"_id": 0})
#                 if not user:
#                     continue
#
#                 # Send notification
#                 notification = {
#                     "id": str(uuid.uuid4()),
#                     "user_id": timer['user_id'],
#                     "sender_id": "system",
#                     "sender_name": "System",
#                     "notification_type": "module_hours_exhausted",
#                     "type": "timer_auto_stopped",
#                     "title": "⚠️ Timer Stopped - No More Hours!",
#                     "message": f"Your timer has been automatically stopped because module '{module.get('name')}' has NO remaining hours (Used: {allocated:.1f}h / {allocated:.1f}h). Please request more hours from your manager to continue work on this module.",
#                     "is_read": False,
#                     "read": False,
#                     "created_at": datetime.now(timezone.utc).isoformat()
#                 }
#                 await db.notifications.insert_one(notification)
#
#                 # Send via WebSocket
#                 notification_clean = clean_for_websocket(notification)
#                 await manager.send_personal_message({
#                     "type": "notification",
#                     "data": notification_clean
#                 }, timer['user_id'])
#
#                 # Create audit log
#                 audit_entry = {
#                     "id": str(uuid.uuid4()),
#                     "action": "auto_stop_timer_hours_exhausted",
#                     "entity_type": "time_log",
#                     "entity_id": timer['id'],
#                     "user_id": timer['user_id'],
#                     "performed_by": "system",
#                     "details": f"Auto-stopped timer - Module '{module.get('name')}' hours exhausted. Allocated: {allocated:.1f}h, Timer duration: {actual_duration:.2f}h",
#                     "timestamp": datetime.now(timezone.utc).isoformat()
#                 }
#                 await db.audit_logs.insert_one(audit_entry)
#
#                 stopped_count += 1
#                 logger.info(f"  - Stopped timer for {user.get('name', timer['user_id'])}, module: {module.get('name')}")
#
#         if stopped_count > 0:
#             logger.info(f"✅ Stopped {stopped_count} timers due to exhausted module hours.")
#         else:
#             logger.info(f"✅ All running timers are within budget.")
#
#     except Exception as e:
#         logger.error(f"Error in check_and_stop_exhausted_timers: {str(e)}")
#         import traceback
#         traceback.print_exc()
#
# # ============== MODELS ==============
#
# class UserRole:
#     DEVELOPER = "developer"
#     DESIGNER = "designer"
#     TL = "team_lead"
#     MANAGER = "manager"
#     CEO = "ceo"
#     QA_TESTER = "qa_tester"
#
# class User(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     email: EmailStr
#     name: str
#     nickname: Optional[str] = None
#     profile_photo: Optional[str] = None
#     role: str
#     department: Optional[str] = None
#     salary: Optional[float] = None
#     hourly_rate: Optional[float] = None  # For payroll calculation
#     manager_id: Optional[str] = None  # ID of the user's manager
#     team_lead_id: Optional[str] = None  # ID of the user's team lead
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#     is_active: bool = True
#
# class UserCreate(BaseModel):
#     email: EmailStr
#     name: str
#     password: str
#     role: str
#     department: Optional[str] = None
#     salary: Optional[float] = None
#     manager_id: Optional[str] = None
#     team_lead_id: Optional[str] = None
#
# class UserLogin(BaseModel):
#     email: EmailStr
#     password: str
#
# class ChangePasswordRequest(BaseModel):
#     current_password: Optional[str] = None
#     new_password: str
#
# class Token(BaseModel):
#     access_token: str
#     token_type: str
#     user: User
#
# class Project(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     name: str
#     description: Optional[str] = None
#     budget: Optional[float] = None
#     start_date: Optional[datetime] = None  # Optional for hours-first model
#     end_date: Optional[datetime] = None  # Optional for hours-first model
#     created_by: str
#     team_members: List[str] = []
#     status: str = "active"
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class Module(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     project_id: str
#     name: str
#     description: Optional[str] = None
#     allocated_hours: float  # Total hours allocated for this module
#     consumed_hours: float = 0.0  # Hours used from timer
#     assigned_to: str  # Single user assignment (not list)
#     status: str = "pending"
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class Task(BaseModel):
#     model_config = ConfigDict(extra="allow")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     module_id: Optional[str] = None
#     project_id: Optional[str] = None
#     title: str
#     description: Optional[str] = None
#     assigned_to: str
#     created_by: Optional[str] = None
#     estimated_hours: float = 0.0
#     actual_hours: float = 0.0
#     status: str = "pending"
#     priority: str = "medium"
#     submission_notes: Optional[str] = None
#     submission_link: Optional[str] = None
#     submitted_at: Optional[str] = None
#     in_progress_started_at: Optional[str] = None
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class TimeLog(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     user_id: str
#     project_id: Optional[str] = None  # Optional for QA testers
#     module_id: Optional[str] = None
#     task_id: Optional[str] = None
#     task_name: Optional[str] = None  # For QA testers who start timer without task_id
#     task_description: Optional[str] = None  # For QA testers
#     start_time: datetime
#     end_time: Optional[datetime] = None
#     duration: float = 0.0  # in hours
#     status: str = "running"  # running, paused, stopped
#     stop_reason: Optional[str] = None  # manual-logout, auto-midnight-logout, manual-stop
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class DailyReport(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     user_id: str
#     user_name: Optional[str] = None  # Added to show who submitted the report
#     date: datetime
#     work_summary: str
#     hours_worked: float
#     projects: List[str] = []
#     blockers: Optional[str] = None
#     next_day_plan: Optional[str] = None
#     submitted_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class Attendance(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     user_id: str
#     date: datetime
#     check_in: Optional[datetime] = None  # Optional for absent users
#     check_out: Optional[datetime] = None
#     status: str = "present"
#     total_hours: float = 0.0    
#     working_hours: Optional[float] = 0.0
#     sessions: List[dict] = []  # List of {check_in, check_out} objects
#     manual_adjustment_reason: Optional[str] = None
#     holiday:bool = False
#
# class DeleteMessagesRequest(BaseModel):
#     message_ids: List[str]
#
# class ChatStream(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     name: str
#     type: str  # project, team, department, organization, direct
#     description: Optional[str] = None
#     project_id: Optional[str] = None
#     members: List[str] = []
#     created_by: str
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class ChatMessage(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     stream_id: str
#     topic: str
#     sender_id: str
#     sender_name: str
#     message_text: str
#     attachments: List[Any] = []  # Can store either string or dict with filename/original_name
#     mentions: List[str] = []
#     reactions: List[Dict[str, Any]] = []
#     read_by: List[str] = []  # List of user IDs who have read this message
#     reply_to: Optional[str] = None  # ID of message being replied to
#     reply_to_text: Optional[str] = None  # Preview of replied message text
#     reply_to_sender: Optional[str] = None  # Name of original sender
#     forwarded_from: Optional[str] = None  # ID of original message if forwarded
#     is_forwarded: bool = False
#     edited_at: Optional[datetime] = None
#     is_deleted: bool = False
#     timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class Bug(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     project_id: str
#     title: str
#     description: str
#     severity: str = "medium"  # low, medium, high, critical
#     status: str = "open"  # open, in_progress, resolved, closed
#     reported_by: str
#     reporter_name: str
#     assigned_to: Optional[str] = None
#     screenshots: List[str] = []
#     steps_to_reproduce: Optional[str] = None
#     expected_behavior: Optional[str] = None
#     actual_behavior: Optional[str] = None
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#     resolved_at: Optional[datetime] = None
#
# class DirectMessage(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     sender_id: str
#     receiver_id: str
#     message_text: str
#     attachments: List[Any] = []  # Can store either string or dict with filename/original_name
#     is_read: bool = False
#     read_at: Optional[datetime] = None
#     reply_to: Optional[str] = None  # ID of message being replied to
#     reply_to_text: Optional[str] = None  # Preview of replied message text
#     reply_to_sender: Optional[str] = None  # Name of original sender
#     forwarded_from: Optional[str] = None  # ID of original message if forwarded
#     is_forwarded: bool = False
#     edited_at: Optional[datetime] = None
#     is_deleted: bool = False
#     timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class ChatGroup(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     name: str
#     description: Optional[str] = None
#     created_by: str
#     admins: List[str] = []  # User IDs who can manage group
#     members: List[str] = []
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class GroupMessage(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     group_id: str
#     sender_id: str
#     sender_name: str
#     message_text: str
#     attachments: List[str] = []
#     mentions: List[str] = []
#     reactions: List[Dict[str, Any]] = []
#     edited_at: Optional[datetime] = None
#     edit_history: List[Dict[str, Any]] = []  # Track message edits
#     is_deleted: bool = False
#     timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class PayrollEntry(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     user_id: str
#     user_name: str
#     month: str  # Format: YYYY-MM
#     hourly_rate: float
#     approved_hours: float
#     pending_hours: float
#     manual_adjustment_hours: float = 0.0
#     manual_adjustment_reason: Optional[str] = None
#     total_salary: float
#     status: str = "draft"  # draft, finalized
#     finalized_by: Optional[str] = None
#     finalized_at: Optional[datetime] = None
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class AuditLog(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     event_type: str  # auto-midnight-logout, manual-logout, timer-approved, timer-rejected, payroll-finalized
#     user_id: str
#     performed_by: Optional[str] = None
#     details: Dict[str, Any] = {}
#     timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class Notification(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     user_id: str  # recipient
#     sender_id: str
#     sender_name: str
#     notification_type: str  # dm, group_message, stream_message
#     message: str
#     reference_id: Optional[str] = None  # message_id or group_id
#     is_read: bool = False
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class CalendarEvent(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     title: str
#     description: Optional[str] = None
#     date: str  # ISO format date string (YYYY-MM-DD)
#     event_type: str  # holiday, vacation, event
#     created_by: str
#     created_by_name: str
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class CalendarEventCreate(BaseModel):
#     title: str
#     description: Optional[str] = None
#     date: str  # ISO format date string
#     event_type: str  # holiday, vacation, event
#
# class CalendarEventUpdate(BaseModel):
#     title: Optional[str] = None
#     description: Optional[str] = None
#     date: Optional[str] = None
#     event_type: Optional[str] = None
#
# class EstimationRequest(BaseModel):
#     model_config = ConfigDict(extra="ignore")
#     id: str = Field(default_factory=lambda: str(uuid.uuid4()))
#     module_id: str
#     module_name: str
#     project_id: str
#     project_name: str
#     user_id: str
#     user_name: str
#     requested_hours: float
#     current_hours: float  # Current allocated hours
#     reason: str
#     status: str = "pending"  # pending, approved, rejected
#     approved_by: Optional[str] = None
#     approved_by_name: Optional[str] = None
#     approved_at: Optional[datetime] = None
#     rejection_reason: Optional[str] = None
#     created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
#
# class EstimationRequestCreate(BaseModel):
#     requested_hours: float
#     reason: str
#
# class EstimationRequestResponse(BaseModel):
#     approved: bool
#     reason: Optional[str] = None
#
# class ManualCheckoutUpdate(BaseModel):
#     user_id: str
#     date: str
#     new_checkout_time: str  # ISO format: "2026-02-13T15:30:00Z"
#     reason: str
#
#
# class ManualCheckinUpdate(BaseModel):
#     user_id: str
#     date: str
#     new_checkin_time: str  # ISO format: "2026-02-13T15:30:00Z"
#     reason: str
# # ========================================== UTILITY FUNCTIONS ==========================================
#
# def verify_password(plain_password: str, hashed_password: str) -> bool:
#     return pwd_context.verify(plain_password, hashed_password)
#
# def get_password_hash(password: str) -> str:
#     return pwd_context.hash(password)
#
# def create_access_token(data: dict, expires_delta: Optional[timedelta] = None):
#     to_encode = data.copy()
#     if expires_delta:
#         expire = datetime.now(timezone.utc) + expires_delta
#     else:
#         expire = datetime.now(timezone.utc) + timedelta(minutes=ACCESS_TOKEN_EXPIRE_MINUTES)
#     to_encode.update({"exp": expire})
#     encoded_jwt = jwt.encode(to_encode, SECRET_KEY, algorithm=ALGORITHM)
#     return encoded_jwt
#
# # ============== CENTRALIZED TIME CALCULATION ==============
#
# def calculate_timer_duration(timelog: dict) -> float:
#     """
#     CENTRALIZED TIME CALCULATION FUNCTION
#     This function calculates the duration for a timer log consistently across the entire application.
#     Used by: daily-summary, work-hours dashboard, calendar, timer summary, and all time displays.
#
#     Args:
#         timelog: Dictionary containing timer log data with 'status', 'start_time', and optional 'duration'
#
#     Returns:
#         float: Duration in decimal hours (e.g., 2.5 = 2 hours 30 minutes)
#
#     Rules:
#         - For 'stopped' timers: Use the stored 'duration' field
#         - For 'running' timers: Calculate from start_time to current time
#         - Always returns duration in hours as float
#         - Handles timezone conversions properly
#     """
#     if not timelog or not timelog.get('start_time'):
#         return 0.0
#
#     status = timelog.get('status', 'stopped')
#     start_time = timelog.get('start_time')
#
#     # Parse start_time if it's a string
#     if isinstance(start_time, str):
#         try:
#             start_time = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
#         except:
#             try:
#                 start_time = datetime.fromisoformat(start_time)
#             except:
#                 logger.error(f"Invalid start_time format: {start_time}")
#                 return 0.0
#
#     # Ensure timezone awareness
#     if not start_time.tzinfo:
#         start_time = start_time.replace(tzinfo=timezone.utc)
#
#     if status == 'running':
#         # For running timers: calculate from start_time to now
#         current_time = datetime.now(timezone.utc)
#         duration_seconds = (current_time - start_time).total_seconds()
#         duration_hours = duration_seconds / 3600.0
#         return max(0.0, duration_hours)  # Ensure non-negative
#     else:
#         # For stopped timers: use the stored duration
#         stored_duration = timelog.get('duration', 0.0)
#         if stored_duration is None:
#             return 0.0
#         return float(stored_duration)
#
# async def get_daily_timelogs_for_date(user_id: str, target_date: datetime.date, db) -> list:
#     """
#     CENTRALIZED FUNCTION to get all timelogs for a specific date.
#     Used consistently across all endpoints.
#
#     Args:
#         user_id: User ID to filter timelogs
#         target_date: Date object (datetime.date)
#         db: Database instance
#
#     Returns:
#         list: List of timelog documents for that date
#     """
#     start_of_day = datetime.combine(target_date, datetime.min.time()).replace(tzinfo=timezone.utc)
#     end_of_day = datetime.combine(target_date, datetime.max.time()).replace(tzinfo=timezone.utc)
#
#     timelogs = await db.timelogs.find({
#         "user_id": user_id,
#         "start_time": {
#             "$gte": start_of_day.isoformat(),
#             "$lte": end_of_day.isoformat()
#         }
#     }, {"_id": 0}).to_list(length=None)
#
#     return timelogs
#
# def calculate_total_hours_for_day(timelogs: list) -> float:
#     """
#     CENTRALIZED FUNCTION to calculate total hours for a day from timelogs.
#     Uses the centralized calculate_timer_duration function.
#
#     Args:
#         timelogs: List of timelog dictionaries
#
#     Returns:
#         float: Total hours for the day
#     """
#     total_hours = 0.0
#     for log in timelogs:
#         duration = calculate_timer_duration(log)
#         total_hours += duration
#     return total_hours
#
# async def get_current_user(credentials: HTTPAuthorizationCredentials = Depends(security)) -> User:
#     token = credentials.credentials
#     try:
#         payload = jwt.decode(token, SECRET_KEY, algorithms=[ALGORITHM])
#         user_id: str = payload.get("sub")
#         if user_id is None:
#             raise HTTPException(status_code=401, detail="Invalid authentication credentials")
#     except JWTError:
#         raise HTTPException(status_code=401, detail="Invalid authentication credentials")
#
#     user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
#     if user_doc is None:
#         raise HTTPException(status_code=401, detail="User not found")
#
#     # Convert ISO string timestamps back to datetime
#     if isinstance(user_doc.get('created_at'), str):
#         user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
#
#     return User(**user_doc)
#
# async def init_ceo_user():
#     """Initialize CEO user if not exists"""
#     ceo = await db.users.find_one({"role": UserRole.CEO}, {"_id": 0})
#     if not ceo:
#         ceo_user = User(
#             email="ceo@bitai.com",
#             name="CEO Admin",
#             role=UserRole.CEO,
#             department="Management",
#             salary=0.0
#         )
#         doc = ceo_user.model_dump()
#         doc['created_at'] = doc['created_at'].isoformat()
#         doc['password'] = get_password_hash("admin123")
#         await db.users.insert_one(doc)
#         logger.info("CEO user created: ceo@bitai.com / admin123")
#
# # ============== AUTH ROUTES ==============
#
# @api_router.post("/auth/login", response_model=Token)
# async def login(credentials: UserLogin):
#     user_doc = await db.users.find_one({"email": credentials.email}, {"_id": 0})
#     # # # print("user doc",user_doc)
#     # if not user_doc or not verify_password(credentials.password, user_doc['password']):
#     #     raise HTTPException(status_code=401, detail="Incorrect email or password")
#
#     if not user_doc.get('is_active', True):
#         raise HTTPException(status_code=401, detail="User account is disabled")
#
#     # Convert ISO string to datetime
#     if isinstance(user_doc.get('created_at'), str):
#         user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
#
#     user = User(**user_doc)
#     access_token = create_access_token(data={"sub": user.id})
#
#     return Token(access_token=access_token, token_type="bearer", user=user)
#
# @api_router.get("/auth/me", response_model=User)
# async def get_me(current_user: User = Depends(get_current_user)):
#     return current_user
#
# @api_router.put("/users/me", response_model=User)
# async def update_my_profile(updates: dict, current_user: User = Depends(get_current_user)):
#     allowed_fields = {"nickname"}
#     safe_updates = {k: v for k, v in (updates or {}).items() if k in allowed_fields}
#
#     if "nickname" in safe_updates and safe_updates["nickname"] is not None:
#         safe_updates["nickname"] = str(safe_updates["nickname"]).strip()
#         if safe_updates["nickname"] == "":
#             safe_updates["nickname"] = None
#
#     if safe_updates:
#         await db.users.update_one({"id": current_user.id}, {"$set": safe_updates})
#
#     user_doc = await db.users.find_one({"id": current_user.id}, {"_id": 0, "password": 0})
#     if isinstance(user_doc.get('created_at'), str):
#         user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
#     return User(**user_doc)
#
# @api_router.put("/users/me/password")
# async def change_my_password(
#     data: ChangePasswordRequest,
#     current_user: User = Depends(get_current_user)
# ):
#     if not data.new_password or len(data.new_password.strip()) < 6:
#         raise HTTPException(status_code=400, detail="New password must be at least 6 characters long")
#
#     user_doc = await db.users.find_one({"id": current_user.id})
#     if not user_doc:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     new_hash = get_password_hash(data.new_password)
#     await db.users.update_one({"id": current_user.id}, {"$set": {"password": new_hash}})
#     return {"message": "Password changed successfully"}
#
# @api_router.post("/users/me/profile-photo", response_model=User)
# async def upload_my_profile_photo(
#     file: UploadFile = File(...),
#     current_user: User = Depends(get_current_user)
# ):
#     if not file:
#         raise HTTPException(status_code=400, detail="No file uploaded")
#
#     content_type = file.content_type or ""
#     if not content_type.startswith("image/"):
#         raise HTTPException(status_code=400, detail="Only image files are allowed")
#
#     original_filename = file.filename or "photo"
#     file_ext = original_filename.split('.')[-1].lower() if '.' in original_filename else ''
#     if not file_ext:
#         if content_type == "image/png":
#             file_ext = "png"
#         elif content_type == "image/jpeg":
#             file_ext = "jpg"
#         elif content_type == "image/webp":
#             file_ext = "webp"
#         else:
#             file_ext = "img"
#
#     upload_dir = Path(__file__).parent / "uploads" / "profile_photos"
#     upload_dir.mkdir(parents=True, exist_ok=True)
#
#     filename = f"{uuid.uuid4()}.{file_ext}"
#     file_path = upload_dir / filename
#
#     async with aiofiles.open(str(file_path), 'wb') as f:
#         content = await file.read()
#         await f.write(content)
#
#     await db.users.update_one({"id": current_user.id}, {"$set": {"profile_photo": filename}})
#
#     user_doc = await db.users.find_one({"id": current_user.id}, {"_id": 0, "password": 0})
#     if isinstance(user_doc.get('created_at'), str):
#         user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
#     return User(**user_doc)
#
# @api_router.get("/users/profile-photo/{filename}")
# async def get_profile_photo(filename: str):
#     from fastapi.responses import FileResponse
#     file_path = Path(__file__).parent / "uploads" / "profile_photos" / filename
#     if not file_path.exists():
#         raise HTTPException(status_code=404, detail="File not found")
#     return FileResponse(str(file_path))
#
# # ============== USER MANAGEMENT (CEO ONLY) ==============
#
# @api_router.post("/users", response_model=User)
# async def create_user(user_create: UserCreate, current_user: User = Depends(get_current_user)):
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can create users")
#
#     existing = await db.users.find_one({"email": user_create.email}, {"_id": 0})
#     if existing:
#         raise HTTPException(status_code=400, detail="User with this email already exists")
#
#     # Validate manager_id if provided
#     if user_create.manager_id:
#         manager = await db.users.find_one({"id": user_create.manager_id}, {"_id": 0})
#         if not manager or manager['role'] not in ['manager', 'ceo']:
#             raise HTTPException(status_code=400, detail="Manager must be a Manager or CEO")
#
#     # Validate team_lead_id if provided
#     if user_create.team_lead_id:
#         team_lead = await db.users.find_one({"id": user_create.team_lead_id}, {"_id": 0})
#         if not team_lead or team_lead['role'] != 'team_lead':
#             raise HTTPException(status_code=400, detail="Team Lead must be a Team Lead")
#
#     user = User(
#         email=user_create.email,
#         name=user_create.name,
#         role=user_create.role,
#         department=user_create.department,
#         salary=user_create.salary,
#         manager_id=user_create.manager_id,
#         team_lead_id=user_create.team_lead_id
#     )
#
#     doc = user.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#     doc['password'] = get_password_hash(user_create.password)
#     await db.users.insert_one(doc)
#
#     return user
#
# @api_router.get("/users", response_model=List[User])
# async def get_users(current_user: User = Depends(get_current_user)):
#     users = await db.users.find({}, {"_id": 0, "password": 0}).to_list(1000)
#     for user in users:
#         if isinstance(user.get('created_at'), str):
#             user['created_at'] = datetime.fromisoformat(user['created_at'])
#     return users
#
# @api_router.put("/users/{user_id}", response_model=User)
# async def update_user(user_id: str, updates: dict, current_user: User = Depends(get_current_user)):
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can update users")
#
#     if 'password' in updates:
#         updates['password'] = get_password_hash(updates['password'])
#
#     await db.users.update_one({"id": user_id}, {"$set": updates})
#     user_doc = await db.users.find_one({"id": user_id}, {"_id": 0, "password": 0})
#     if isinstance(user_doc.get('created_at'), str):
#         user_doc['created_at'] = datetime.fromisoformat(user_doc['created_at'])
#     return User(**user_doc)
#
# @api_router.delete("/users/{user_id}")
# async def delete_user(user_id: str, current_user: User = Depends(get_current_user)):
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can delete users")
#     await db.users.delete_one({"id": user_id})
#     return {"message": "User deleted successfully"}
#
# @api_router.put("/users/{user_id}/salary")
# async def update_user_salary(
#     user_id: str, 
#     salary_data: dict,
#     current_user: User = Depends(get_current_user)
# ):
#     """Update user salary with audit trail. CEO only."""
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can update salaries")
#
#     user = await db.users.find_one({"id": user_id}, {"_id": 0})
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     new_salary = salary_data.get('salary', 0)
#     effective_date = salary_data.get('effective_date')
#     reason = salary_data.get('reason', '')
#
#     # Update user salary
#     await db.users.update_one(
#         {"id": user_id},
#         {"$set": {"salary": new_salary}}
#     )
#
#     # Create audit log
#     audit_entry = {
#         "id": str(uuid.uuid4()),
#         "action": "salary_update",
#         "entity_type": "user",
#         "entity_id": user_id,
#         "user_id": user_id,
#         "performed_by": current_user.id,
#         "details": {
#             "old_salary": user.get('salary', 0),
#             "new_salary": new_salary,
#             "effective_date": effective_date,
#             "reason": reason,
#             "updated_by_name": current_user.name
#         },
#         "timestamp": datetime.now(timezone.utc).isoformat()
#     }
#     await db.audit_logs.insert_one(audit_entry)
#
#     return {"message": "Salary updated successfully", "new_salary": new_salary}
#
# # ============== CALENDAR EVENT MANAGEMENT (CEO & MANAGER) ==============
#
# @api_router.post("/calendar/events", response_model=CalendarEvent)
# async def create_calendar_event(
#     event_data: CalendarEventCreate,
#     current_user: User = Depends(get_current_user)
# ):
#     """Create a calendar event (holiday, vacation, or company event). CEO and Manager only."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO and Manager can create calendar events")
#
#     # Validate event_type
#     if event_data.event_type not in ['holiday', 'vacation', 'event']:
#         raise HTTPException(status_code=400, detail="Invalid event_type. Must be 'holiday', 'vacation', or 'event'")
#
#     # Create event
#     event = CalendarEvent(
#         **event_data.model_dump(),
#         created_by=current_user.id,
#         created_by_name=current_user.name
#     )
#
#     doc = event.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#
#     await db.calendar_events.insert_one(doc)
#     return event
#
# @api_router.get("/calendar/events", response_model=List[CalendarEvent])
# async def get_calendar_events(
#     start_date: Optional[str] = None,
#     end_date: Optional[str] = None,
#     current_user: User = Depends(get_current_user)
# ):
#     """Get all calendar events, optionally filtered by date range."""
#     query = {}
#
#     if start_date and end_date:
#         query['date'] = {'$gte': start_date, '$lte': end_date}
#     elif start_date:
#         query['date'] = {'$gte': start_date}
#     elif end_date:
#         query['date'] = {'$lte': end_date}
#
#     events = await db.calendar_events.find(query, {"_id": 0}).sort("date", 1).to_list(length=None)
#     return [CalendarEvent(**event) for event in events]
#
# @api_router.put("/calendar/events/{event_id}", response_model=CalendarEvent)
# async def update_calendar_event(
#     event_id: str,
#     event_data: CalendarEventUpdate,
#     current_user: User = Depends(get_current_user)
# ):
#     """Update a calendar event. CEO and Manager only."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO and Manager can update calendar events")
#
#     event = await db.calendar_events.find_one({"id": event_id}, {"_id": 0})
#     if not event:
#         raise HTTPException(status_code=404, detail="Event not found")
#
#     update_data = {k: v for k, v in event_data.model_dump().items() if v is not None}
#
#     if update_data.get('event_type') and update_data['event_type'] not in ['holiday', 'vacation', 'event']:
#         raise HTTPException(status_code=400, detail="Invalid event_type")
#
#     if update_data:
#         await db.calendar_events.update_one({"id": event_id}, {"$set": update_data})
#         event.update(update_data)
#
#     return CalendarEvent(**event)
#
# @api_router.delete("/calendar/events/{event_id}")
# async def delete_calendar_event(
#     event_id: str,
#     current_user: User = Depends(get_current_user)
# ):
#     """Delete a calendar event. CEO and Manager only."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO and Manager can delete calendar events")
#
#     result = await db.calendar_events.delete_one({"id": event_id})
#     if result.deleted_count == 0:
#         raise HTTPException(status_code=404, detail="Event not found")
#
#     return {"message": "Event deleted successfully"}
#
# @api_router.get("/calendar/working-days/{year}/{month}")
# async def get_working_days(
#     year: int,
#     month: int,
#     current_user: User = Depends(get_current_user)
# ):
#     """Calculate working days in a month, excluding only Sundays and calendar events."""
#     from calendar import monthrange
#
#     # Get number of days in month
#     _, num_days = monthrange(year, month)
#
#     # Get all events for this month
#     start_date = f"{year}-{month:02d}-01"
#     end_date = f"{year}-{month:02d}-{num_days:02d}"
#
#     events = await db.calendar_events.find({
#         'date': {'$gte': start_date, '$lte': end_date}
#     }, {"_id": 0}).to_list(length=None)
#
#     event_dates = {event['date'] for event in events}
#
#     working_days = 0
#     weekends = []
#     holidays = []
#
#     for day in range(1, num_days + 1):
#         date_obj = datetime(year, month, day)
#         date_str = f"{year}-{month:02d}-{day:02d}"
#
#         # Check if Sunday only (Sunday=6, Saturday=5 is working day now)
#         if date_obj.weekday() == 6:  # Only Sunday is weekend
#             weekends.append(date_str)
#         # Check if holiday/vacation event
#         elif date_str in event_dates:
#             holidays.append(date_str)
#         else:
#             working_days += 1
#
#     return {
#         "year": year,
#         "month": month,
#         "total_days": num_days,
#         "working_days": working_days,
#         "weekends": weekends,
#         "holidays": holidays,
#         "events": events
#     }
#
# # ============== PROJECT MANAGEMENT ==============
#
# @api_router.post("/projects", response_model=Project)
# async def create_project(project_data: dict, current_user: User = Depends(get_current_user)):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can create projects")
#
#     project = Project(**project_data, created_by=current_user.id)
#     doc = project.model_dump()
#     doc['start_date'] = doc['start_date'].isoformat()
#     doc['end_date'] = doc['end_date'].isoformat()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.projects.insert_one(doc)
#
#     # Create project stream automatically
#     stream = ChatStream(
#         name=f"Project: {project.name}",
#         type="project",
#         project_id=project.id,
#         members=project.team_members + [current_user.id],
#         created_by=current_user.id
#     )
#     stream_doc = stream.model_dump()
#     stream_doc['created_at'] = stream_doc['created_at'].isoformat()
#     await db.chat_streams.insert_one(stream_doc)
#
#     # Send notifications to all team members
#     for member_id in project.team_members:
#         if member_id != current_user.id:  # Don't notify the creator
#             notification = {
#                 "id": str(uuid.uuid4()),
#                 "user_id": member_id,
#                 "sender_id": current_user.id,
#                 "sender_name": current_user.name,
#                 "notification_type": "project_created",
#                 "message": f"You have been added to project '{project.name}'",
#                 "reference_id": project.id,
#                 "is_read": False,
#                 "created_at": datetime.now(timezone.utc).isoformat()
#             }
#             await db.notifications.insert_one(notification)
#
#             # Send via WebSocket (clean ObjectId)
#             notification_clean = clean_for_websocket(notification)
#             await manager.send_personal_message({
#                 "type": "notification",
#                 "data": notification_clean
#             }, member_id)
#
#             print(f"📤 Sent project assignment notification to {member_id}")
#
#     return project
#
# @api_router.get("/projects")
# async def get_projects(current_user: User = Depends(get_current_user)):
#     # CEO, Managers, and QA Testers can see all projects
#     # QA Testers need to see all projects to report bugs on any project
#     if current_user.role in [UserRole.CEO, UserRole.MANAGER, UserRole.QA_TESTER]:
#         projects = await db.projects.find({}, {"_id": 0}).to_list(1000)
#     else:
#         projects = await db.projects.find({"team_members": current_user.id}, {"_id": 0}).to_list(1000)
#
#     for project in projects:
#         if isinstance(project.get('start_date'), str):
#             project['start_date'] = datetime.fromisoformat(project['start_date'])
#         if isinstance(project.get('end_date'), str):
#             project['end_date'] = datetime.fromisoformat(project['end_date'])
#         if isinstance(project.get('created_at'), str):
#             project['created_at'] = datetime.fromisoformat(project['created_at'])
#
#         # Add team members count for each project
#         team_members = project.get('team_members', [])
#         project['team_members_count'] = len(team_members)
#
#     return projects
#
# @api_router.get("/projects/{project_id}")
# async def get_project(project_id: str, current_user: User = Depends(get_current_user)):
#     project_doc = await db.projects.find_one({"id": project_id}, {"_id": 0})
#     if not project_doc:
#         raise HTTPException(status_code=404, detail="Project not found")
#
#     # Check access: CEO, Manager, QA Tester can see all projects; others only if team member
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER, UserRole.QA_TESTER]:
#         if current_user.id not in project_doc.get('team_members', []):
#             raise HTTPException(status_code=403, detail="Access denied")
#
#     if isinstance(project_doc.get('start_date'), str):
#         project_doc['start_date'] = datetime.fromisoformat(project_doc['start_date'])
#     if isinstance(project_doc.get('end_date'), str):
#         project_doc['end_date'] = datetime.fromisoformat(project_doc['end_date'])
#     if isinstance(project_doc.get('created_at'), str):
#         project_doc['created_at'] = datetime.fromisoformat(project_doc['created_at'])
#
#     # Fetch team member details
#     team_members = project_doc.get('team_members', [])
#     team_member_details = []
#     if team_members:
#         user_cursor = db.users.find({"id": {"$in": team_members}}, {"_id": 0, "id": 1, "name": 1, "email": 1, "role": 1})
#         team_member_details = await user_cursor.to_list(1000)
#
#     # Fetch creator details
#     created_by_user = None
#     if project_doc.get('created_by'):
#         created_by_doc = await db.users.find_one({"id": project_doc['created_by']}, {"_id": 0, "id": 1, "name": 1, "email": 1})
#         if created_by_doc:
#             created_by_user = created_by_doc
#
#     # Get modules count for this project
#     modules_count = await db.modules.count_documents({"project_id": project_id})
#
#     # Build response with additional details
#     response = {
#         **project_doc,
#         "team_members_details": team_member_details,
#         "team_members_count": len(team_members),
#         "created_by_user": created_by_user,
#         "modules_count": modules_count
#     }
#
#     return response
#
# @api_router.delete("/projects/{project_id}")
# async def delete_project(project_id: str, current_user: User = Depends(get_current_user)):
#     """Delete a project and all its modules. CEO/Manager only."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can delete projects")
#
#     # Check if project exists
#     project = await db.projects.find_one({"id": project_id}, {"_id": 0})
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")
#
#     # Delete all modules associated with this project
#     await db.modules.delete_many({"project_id": project_id})
#
#     # Delete all tasks associated with this project
#     await db.tasks.delete_many({"project_id": project_id})
#
#     # Delete the project
#     await db.projects.delete_one({"id": project_id})
#
#     return {"message": "Project deleted successfully"}
#
# @api_router.post("/projects/{project_id}/add-user")
# async def add_user_to_project(
#     project_id: str,
#     user_id: str,
#     current_user: User = Depends(get_current_user)
# ):
#     """Add a user to a project. CEO and Manager only."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can add users to projects")
#
#     # Check if project exists
#     project = await db.projects.find_one({"id": project_id}, {"_id": 0})
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")
#
#     # Check if user exists
#     user = await db.users.find_one({"id": user_id}, {"_id": 0})
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     # Check if user is already in project
#     if user_id in project.get('team_members', []):
#         raise HTTPException(status_code=400, detail="User is already a member of this project")
#
#     # Add user to project
#     await db.projects.update_one(
#         {"id": project_id},
#         {"$addToSet": {"team_members": user_id}}
#     )
#
#     # Update project stream if it exists
#     stream = await db.chat_streams.find_one({"project_id": project_id}, {"_id": 0})
#     if stream:
#         await db.chat_streams.update_one(
#             {"project_id": project_id},
#             {"$addToSet": {"members": user_id}}
#         )
#
#     # Send notification to user
#     notification = {
#         "id": str(uuid.uuid4()),
#         "user_id": user_id,
#         "sender_id": current_user.id,
#         "sender_name": current_user.name,
#         "notification_type": "project_assigned",
#         "message": f"You have been added to project '{project['name']}'",
#         "reference_id": project_id,
#         "is_read": False,
#         "created_at": datetime.now(timezone.utc).isoformat()
#     }
#     await db.notifications.insert_one(notification)
#
#     # Send via WebSocket
#     notification_clean = clean_for_websocket(notification)
#     await manager.send_personal_message({
#         "type": "notification",
#         "data": notification_clean
#     }, user_id)
#
#     return {"message": f"User '{user.get('name', user_id)}' added to project successfully"}
#
# @api_router.post("/projects/{project_id}/remove-user")
# async def remove_user_from_project(
#     project_id: str,
#     user_id: str,
#     current_user: User = Depends(get_current_user)
# ):
#     """Remove a user from a project and unassign from all modules. CEO and Manager only."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can remove users from projects")
#
#     # Check if project exists
#     project = await db.projects.find_one({"id": project_id}, {"_id": 0})
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")
#
#     # Check if user exists
#     user = await db.users.find_one({"id": user_id}, {"_id": 0})
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     # Check if user is in project
#     if user_id not in project.get('team_members', []):
#         raise HTTPException(status_code=400, detail="User is not a member of this project")
#
#     # Remove user from project
#     await db.projects.update_one(
#         {"id": project_id},
#         {"$pull": {"team_members": user_id}}
#     )
#
#     # Update project stream if it exists
#     stream = await db.chat_streams.find_one({"project_id": project_id}, {"_id": 0})
#     if stream:
#         await db.chat_streams.update_one(
#             {"project_id": project_id},
#             {"$pull": {"members": user_id}}
#         )
#
#     # Find all modules assigned to this user in this project
#     modules = await db.modules.find({"project_id": project_id, "assigned_to": user_id}, {"_id": 0}).to_list(1000)
#
#     # Delete all modules assigned to this user
#     if modules:
#         module_ids = [m['id'] for m in modules]
#         await db.modules.delete_many({"project_id": project_id, "assigned_to": user_id})
#
#         # Also delete tasks associated with these modules
#         await db.tasks.delete_many({"module_id": {"$in": module_ids}})
#
#     # Send notification to user
#     notification = {
#         "id": str(uuid.uuid4()),
#         "user_id": user_id,
#         "sender_id": current_user.id,
#         "sender_name": current_user.name,
#         "notification_type": "project_removed",
#         "message": f"You have been removed from project '{project['name']}'",
#         "reference_id": project_id,
#         "is_read": False,
#         "created_at": datetime.now(timezone.utc).isoformat()
#     }
#     await db.notifications.insert_one(notification)
#
#     # Send via WebSocket
#     notification_clean = clean_for_websocket(notification)
#     await manager.send_personal_message({
#         "type": "notification",
#         "data": notification_clean
#     }, user_id)
#
#     return {
#         "message": f"User '{user.get('name', user_id)}' removed from project successfully",
#         "deleted_modules": len(modules) if modules else 0
#     }
#
# # ============== MODULE MANAGEMENT ==============
#
# @api_router.post("/modules", response_model=Module)
# async def create_module(module_data: dict, current_user: User = Depends(get_current_user)):
#     # Only CEO or Manager can create modules
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can create modules")
#
#     # Validate assigned user exists
#     if module_data.get('assigned_to'):
#         assigned_user = await db.users.find_one({"id": module_data['assigned_to']}, {"_id": 0})
#         if not assigned_user:
#             raise HTTPException(status_code=404, detail="Assigned user not found")
#
#     # Ensure allocated_hours is set (use estimated_hours if provided as fallback)
#     if 'allocated_hours' not in module_data and 'estimated_hours' in module_data:
#         module_data['allocated_hours'] = module_data.pop('estimated_hours')
#
#     module = Module(**module_data)
#     doc = module.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.modules.insert_one(doc)
#
#     # Add assigned user to project team if not already a member
#     if module_data.get('assigned_to') and module_data.get('project_id'):
#         await db.projects.update_one(
#             {"id": module_data['project_id']},
#             {"$addToSet": {"team_members": module_data['assigned_to']}}
#         )
#
#     # Send notification to assigned user
#     if module_data.get('assigned_to'):
#         # Get project name for better notification message
#         project = await db.projects.find_one({"id": module_data.get('project_id')}, {"_id": 0})
#         project_name = project['name'] if project else 'a project'
#
#         notification = {
#             "id": str(uuid.uuid4()),
#             "user_id": module_data['assigned_to'],
#             "sender_id": current_user.id,
#             "sender_name": current_user.name,
#             "notification_type": "project_assigned",
#             "message": f"You have been assigned to module '{module.name}' in project '{project_name}'",
#             "reference_id": module.id,
#             "is_read": False,
#             "created_at": datetime.now(timezone.utc).isoformat()
#         }
#         await db.notifications.insert_one(notification)
#
#         # Send via WebSocket (clean ObjectId)
#         notification_clean = clean_for_websocket(notification)
#         await manager.send_personal_message({
#             "type": "notification",
#             "data": notification_clean
#         }, module_data['assigned_to'])
#
#         print(f"📤 Sent module assignment notification to {module_data['assigned_to']}")
#
#     return module
#
# @api_router.get("/modules", response_model=List[Module])
# async def get_modules(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
#     query = {"project_id": project_id} if project_id else {}
#     modules = await db.modules.find(query, {"_id": 0}).to_list(1000)
#     for module in modules:
#         if isinstance(module.get('created_at'), str):
#             module['created_at'] = datetime.fromisoformat(module['created_at'])
#     return modules
#
# @api_router.delete("/modules/{module_id}")
# async def delete_module(
#     module_id: str,
#     current_user: User = Depends(get_current_user)
# ):
#     """Delete a module and all its tasks. CEO and Manager only."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can delete modules")
#
#     # Check if module exists
#     module = await db.modules.find_one({"id": module_id}, {"_id": 0})
#     if not module:
#         raise HTTPException(status_code=404, detail="Module not found")
#
#     # Delete all tasks associated with this module
#     await db.tasks.delete_many({"module_id": module_id})
#
#     # Delete the module
#     await db.modules.delete_one({"id": module_id})
#
#     return {"message": "Module deleted successfully"}
#
# # ============== TASK MANAGEMENT ==============
#
# @api_router.post("/tasks")
# async def create_task(task_data: dict, current_user: User = Depends(get_current_user)):
#     """Create and assign a task. Only CEO, Manager, and Team Lead can create tasks."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER, UserRole.TL]:
#         raise HTTPException(status_code=403, detail="Only CEO and Manager can create and assign tasks")
#
#     if not task_data.get('title'):
#         raise HTTPException(status_code=400, detail="Task title is required")
#     if not task_data.get('assigned_to'):
#         raise HTTPException(status_code=400, detail="Assignee (assigned_to) is required")
#
#     task_data['created_by'] = current_user.id
#     task = Task(**task_data)
#     doc = task.model_dump()
#     if isinstance(doc.get('created_at'), datetime):
#         doc['created_at'] = doc['created_at'].isoformat()
#
#     await db.tasks.insert_one(doc)
#
#     # Send notification to assigned employee
#     try:
#         notification = {
#             "id": str(uuid.uuid4()),
#             "user_id": doc['assigned_to'],
#             "sender_id": current_user.id,
#             "sender_name": current_user.name,
#             "notification_type": "task_assigned",
#             "title": "New Task Assigned",
#             "message": f"You have been assigned a new task: '{doc.get('title')}' by {current_user.name}.",
#             "reference_id": doc['id'],
#             "is_read": False,
#             "created_at": datetime.now(timezone.utc).isoformat()
#         }
#         await db.notifications.insert_one(notification)
#         notification_clean = clean_for_websocket(notification)
#         await manager.send_personal_message({
#             "type": "notification",
#             "data": notification_clean
#         }, doc['assigned_to'])
#         logger.info(f"📤 Sent task_assigned notification to employee {doc['assigned_to']}")
#     except Exception as e:
#         logger.warning(f"Could not send task notification: {e}")
#
#     # Return enriched task dict
#     doc.pop('_id', None)
#     assignee = await db.users.find_one({"id": doc.get('assigned_to')}, {"_id": 0, "name": 1})
#     doc['assigned_to_name'] = assignee.get('name', 'Unknown') if assignee else 'Unknown'
#     creator = await db.users.find_one({"id": current_user.id}, {"_id": 0, "name": 1})
#     doc['created_by_name'] = creator.get('name', 'Unknown') if creator else 'Unknown'
#
#     return doc
#
# @api_router.get("/tasks")
# async def get_tasks(
#     module_id: Optional[str] = None,
#     project_id: Optional[str] = None,
#     assigned_to: Optional[str] = None,
#     status: Optional[str] = None,
#     current_user: User = Depends(get_current_user)
# ):
#     """Get tasks based on role and filters."""
#     query = {}
#
#     # Role based scoping
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         query["assigned_to"] = current_user.id
#     elif assigned_to:
#         query["assigned_to"] = assigned_to
#
#     if module_id:
#         query["module_id"] = module_id
#     if project_id:
#         query["project_id"] = project_id
#     if status and status != 'all':
#         query["status"] = status
#
#     tasks = await db.tasks.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
#
#     # Cache users, projects, modules for fast lookup
#     users_cursor = await db.users.find({}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
#     user_map = {u['id']: u.get('name', 'Unknown') for u in users_cursor}
#
#     projects_cursor = await db.projects.find({}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
#     project_map = {p['id']: p.get('name', 'Unknown') for p in projects_cursor}
#
#     modules_cursor = await db.modules.find({}, {"_id": 0, "id": 1, "name": 1}).to_list(1000)
#     module_map = {m['id']: m.get('name', 'Unknown') for m in modules_cursor}
#
#     now_utc = datetime.now(timezone.utc)
#     for task in tasks:
#         # Calculate live worked hours if task is currently in_progress
#         if task.get('status') == 'in_progress' and task.get('in_progress_started_at'):
#             started_dt = _parse_dt(task['in_progress_started_at'])
#             if started_dt:
#                 live_elapsed = max(0.0, (now_utc - started_dt).total_seconds() / 3600.0)
#                 task['actual_hours'] = round((task.get('actual_hours', 0.0) or 0.0) + live_elapsed, 2)
#
#         task['assigned_to_name'] = user_map.get(task.get('assigned_to'), 'Unassigned')
#         task['created_by_name'] = user_map.get(task.get('created_by'), 'System')
#         if task.get('project_id'):
#             task['project_name'] = project_map.get(task.get('project_id'), '')
#         if task.get('module_id'):
#             task['module_name'] = module_map.get(task.get('module_id'), '')
#
#     return tasks
#
# @api_router.put("/tasks/{task_id}")
# async def update_task(task_id: str, updates: dict, current_user: User = Depends(get_current_user)):
#     """Update task details, status, or submission fields."""
#     task_doc = await db.tasks.find_one({"id": task_id}, {"_id": 0})
#     if not task_doc:
#         raise HTTPException(status_code=404, detail="Task not found")
#
#     # Security check: Non CEO/Manager can only update their own assigned tasks
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER] and task_doc.get('assigned_to') != current_user.id:
#         raise HTTPException(status_code=403, detail="You can only update tasks assigned to you")
#
#     new_status = updates.get('status')
#     now_utc = datetime.now(timezone.utc)
#     now_iso = now_utc.isoformat()
#
#     # Rule 1: Single active in_progress task per employee
#     if new_status == 'in_progress':
#         assigned_user = task_doc.get('assigned_to')
#         # Revert any other active in_progress tasks for this user to pending and accumulate their time
#         other_active_tasks = await db.tasks.find({
#             "assigned_to": assigned_user,
#             "status": "in_progress",
#             "id": {"$ne": task_id}
#         }, {"_id": 0}).to_list(100)
#
#         for other_task in other_active_tasks:
#             started_at_str = other_task.get('in_progress_started_at')
#             added_hours = 0.0
#             if started_at_str:
#                 started_dt = _parse_dt(started_at_str)
#                 if started_dt:
#                     added_hours = max(0.0, (now_utc - started_dt).total_seconds() / 3600.0)
#
#             new_actual = round((other_task.get('actual_hours', 0.0) or 0.0) + added_hours, 2)
#             await db.tasks.update_one(
#                 {"id": other_task['id']},
#                 {"$set": {"status": "pending", "in_progress_started_at": None, "actual_hours": new_actual}}
#             )
#
#         if not task_doc.get('in_progress_started_at'):
#             updates['in_progress_started_at'] = now_iso
#
#     elif new_status and new_status != 'in_progress':
#         # Reverting from in_progress to pending / completed: calculate elapsed hours up to now
#         started_at_str = task_doc.get('in_progress_started_at')
#         if started_at_str:
#             started_dt = _parse_dt(started_at_str)
#             if started_dt:
#                 added_hours = max(0.0, (now_utc - started_dt).total_seconds() / 3600.0)
#                 current_actual = task_doc.get('actual_hours', 0.0) or 0.0
#                 updates['actual_hours'] = round(current_actual + added_hours, 2)
#             updates['in_progress_started_at'] = None
#
#     if new_status in ['completed', 'submitted'] and not task_doc.get('submitted_at'):
#         updates['submitted_at'] = now_iso
#
#     await db.tasks.update_one({"id": task_id}, {"$set": updates})
#     updated_doc = await db.tasks.find_one({"id": task_id}, {"_id": 0})
#
#     # Send notification to creator when task is completed or submitted
#     if new_status in ['completed', 'submitted'] and task_doc.get('created_by') and task_doc.get('created_by') != current_user.id:
#         try:
#             notification = {
#                 "id": str(uuid.uuid4()),
#                 "user_id": task_doc['created_by'],
#                 "sender_id": current_user.id,
#                 "sender_name": current_user.name,
#                 "notification_type": "task_completed",
#                 "title": "Task Completed & Submitted",
#                 "message": f"Task '{task_doc.get('title')}' was submitted by {current_user.name}.",
#                 "reference_id": task_id,
#                 "is_read": False,
#                 "created_at": datetime.now(timezone.utc).isoformat()
#             }
#             await db.notifications.insert_one(notification)
#             notification_clean = clean_for_websocket(notification)
#             await manager.send_personal_message({
#                 "type": "notification",
#                 "data": notification_clean
#             }, task_doc['created_by'])
#         except Exception as e:
#             logger.warning(f"Could not send task submission notification: {e}")
#
#     # Enrich response
#     if updated_doc.get('assigned_to'):
#         assignee = await db.users.find_one({"id": updated_doc['assigned_to']}, {"_id": 0, "name": 1})
#         if assignee:
#             updated_doc['assigned_to_name'] = assignee.get('name')
#     if updated_doc.get('created_by'):
#         creator = await db.users.find_one({"id": updated_doc['created_by']}, {"_id": 0, "name": 1})
#         if creator:
#             updated_doc['created_by_name'] = creator.get('name')
#
#     return updated_doc
#
# @api_router.delete("/tasks/{task_id}")
# async def delete_task(task_id: str, current_user: User = Depends(get_current_user)):
#     """Delete a task. Only CEO and Manager."""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO and Manager can delete tasks")
#
#     result = await db.tasks.delete_one({"id": task_id})
#     if result.deleted_count == 0:
#         raise HTTPException(status_code=404, detail="Task not found")
#
#     return {"message": "Task deleted successfully"}
#
# # ============== MORE ESTIMATION REQUESTS ==============
#
# @api_router.post("/modules/{module_id}/request-hours", response_model=EstimationRequest)
# async def request_more_hours(
#     module_id: str,
#     request_data: EstimationRequestCreate,
#     current_user: User = Depends(get_current_user)
# ):
#     """Developer/Designer requests additional hours for a module."""
#     if current_user.role not in ['developer', 'designer']:
#         raise HTTPException(status_code=403, detail="Only developers and designers can request additional hours")
#
#     # Get module details
#     module = await db.modules.find_one({"id": module_id}, {"_id": 0})
#     if not module:
#         raise HTTPException(status_code=404, detail="Module not found")
#
#     # Verify user is assigned to this module
#     if module.get('assigned_to') != current_user.id:
#         raise HTTPException(status_code=403, detail="You are not assigned to this module")
#
#     # Check if there's already a pending request for this module
#     existing_pending = await db.estimation_requests.find_one({
#         "module_id": module_id,
#         "user_id": current_user.id,
#         "status": "pending"
#     }, {"_id": 0})
#
#     if existing_pending:
#         raise HTTPException(status_code=400, detail="You already have a pending request for this module")
#
#     # Get project details
#     project = await db.projects.find_one({"id": module['project_id']}, {"_id": 0})
#
#     # Create estimation request
#     estimation_request = EstimationRequest(
#         module_id=module_id,
#         module_name=module['name'],
#         project_id=module['project_id'],
#         project_name=project['name'] if project else "Unknown",
#         user_id=current_user.id,
#         user_name=current_user.name,
#         requested_hours=request_data.requested_hours,
#         current_hours=module.get('allocated_hours', 0),
#         reason=request_data.reason
#     )
#
#     doc = estimation_request.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#
#     await db.estimation_requests.insert_one(doc)
#
#     logger.info(f"Estimation request created: {doc['id']} by {current_user.id} for module {module_id}")
#
#     # Send notification to managers/team leads (non-blocking)
#     try:
#         manager_users = await db.users.find({"role": {"$in": ["manager", "team_lead", "ceo"]}}, {"_id": 0}).to_list(length=None)
#
#         for manager_user in manager_users:
#             notification = {
#                 "id": str(uuid.uuid4()),
#                 "user_id": manager_user['id'],
#                 "sender_id": current_user.id,
#                 "sender_name": current_user.name,
#                 "notification_type": "estimation_request",
#                 "message": f"{current_user.name} requested {request_data.requested_hours} more hours for {module['name']}",
#                 "reference_id": estimation_request.id,
#                 "is_read": False,
#                 "created_at": datetime.now(timezone.utc).isoformat()
#             }
#             await db.notifications.insert_one(notification)
#
#             # Send real-time notification via WebSocket (non-blocking)
#             try:
#                 notification_clean = clean_for_websocket(notification)
#                 await manager.send_personal_message({
#                     "type": "notification",
#                     "data": notification_clean
#                 }, manager_user['id'])
#             except Exception as e:
#                 logger.warning(f"Failed to send WebSocket notification to {manager_user['id']}: {str(e)}")
#                 # Continue even if WebSocket fails
#     except Exception as e:
#         logger.warning(f"Failed to send notifications for estimation request: {str(e)}")
#         # Don't fail the request if notifications fail
#
#     # Return the created request - ensure proper datetime conversion
#     return_doc = await db.estimation_requests.find_one({"id": estimation_request.id}, {"_id": 0})
#     if not return_doc:
#         # Fallback: return the model we created if DB fetch fails
#         logger.warning(f"Could not fetch created estimation request {estimation_request.id}, using created model")
#         return estimation_request
#
#     # Convert datetime strings to datetime objects for Pydantic
#     if isinstance(return_doc.get('created_at'), str):
#         return_doc['created_at'] = datetime.fromisoformat(return_doc['created_at'])
#     if return_doc.get('approved_at') and isinstance(return_doc['approved_at'], str):
#         return_doc['approved_at'] = datetime.fromisoformat(return_doc['approved_at'])
#
#     try:
#         return EstimationRequest(**return_doc)
#     except Exception as e:
#         logger.error(f"Error serializing EstimationRequest response: {str(e)}")
#         logger.error(f"Return doc: {return_doc}")
#         # Return simplified response to avoid validation error
#         return estimation_request
#
# @api_router.get("/estimation-requests", response_model=List[EstimationRequest])
# async def get_estimation_requests(
#     status: Optional[str] = None,
#     current_user: User = Depends(get_current_user)
# ):
#     """Get estimation requests. Developers see their own, Managers/TLs see all."""
#     query = {}
#
#     if current_user.role in ['developer', 'designer']:
#         query['user_id'] = current_user.id
#     elif current_user.role not in ['manager', 'team_lead', 'ceo']:
#         raise HTTPException(status_code=403, detail="Access denied")
#
#     if status:
#         query['status'] = status
#
#     requests = await db.estimation_requests.find(query, {"_id": 0}).sort("created_at", -1).to_list(length=None)
#
#     # Convert datetime strings to datetime objects for Pydantic
#     for req in requests:
#         if isinstance(req.get('created_at'), str):
#             req['created_at'] = datetime.fromisoformat(req['created_at'])
#         if req.get('approved_at') and isinstance(req['approved_at'], str):
#             req['approved_at'] = datetime.fromisoformat(req['approved_at'])
#
#     return [EstimationRequest(**req) for req in requests]
#
# @api_router.put("/estimation-requests/{request_id}/approve")
# async def approve_estimation_request(
#     request_id: str,
#     current_user: User = Depends(get_current_user)
# ):
#     """Approve an estimation request and add hours to module. Manager/TL only."""
#     if current_user.role not in ['manager', 'team_lead', 'ceo']:
#         raise HTTPException(status_code=403, detail="Only managers and team leads can approve requests")
#
#     request_doc = await db.estimation_requests.find_one({"id": request_id}, {"_id": 0})
#     if not request_doc:
#         raise HTTPException(status_code=404, detail="Request not found")
#
#     if request_doc['status'] != 'pending':
#         raise HTTPException(status_code=400, detail="Request already processed")
#
#     # Update module hours
#     module = await db.modules.find_one({"id": request_doc['module_id']}, {"_id": 0})
#     if not module:
#         raise HTTPException(status_code=404, detail="Module not found")
#
#     current_allocated = module.get('allocated_hours', 0)
#     requested_hours = request_doc['requested_hours']
#     new_allocated_hours = current_allocated + requested_hours
#
#     logger.info(f"Updating module {request_doc['module_id']}: {current_allocated}h + {requested_hours}h = {new_allocated_hours}h")
#
#     result = await db.modules.update_one(
#         {"id": request_doc['module_id']},
#         {"$set": {"allocated_hours": new_allocated_hours}}
#     )
#
#     logger.info(f"Module update result: {result.modified_count} document(s) modified")
#
#     # Verify the update
#     updated_module = await db.modules.find_one({"id": request_doc['module_id']}, {"_id": 0})
#     logger.info(f"Module allocated_hours after update: {updated_module.get('allocated_hours')}")
#
#     # Update request status
#     await db.estimation_requests.update_one(
#         {"id": request_id},
#         {"$set": {
#             "status": "approved",
#             "approved_by": current_user.id,
#             "approved_by_name": current_user.name,
#             "approved_at": datetime.now(timezone.utc).isoformat()
#         }}
#     )
#
#     # Notify requester
#     notification = {
#         "id": str(uuid.uuid4()),
#         "user_id": request_doc['user_id'],
#         "sender_id": current_user.id,
#         "sender_name": current_user.name,
#         "notification_type": "estimation_approved",
#         "message": f"Your request for {request_doc['requested_hours']} hours on {request_doc['module_name']} has been approved",
#         "reference_id": request_id,
#         "is_read": False,
#         "created_at": datetime.now(timezone.utc).isoformat()
#     }
#     await db.notifications.insert_one(notification)
#
#     notification_clean = clean_for_websocket(notification)
#     await manager.send_personal_message({
#         "type": "notification",
#         "data": notification_clean
#     }, request_doc['user_id'])
#
#     return {"message": "Request approved successfully", "new_allocated_hours": new_allocated_hours}
#
# @api_router.put("/estimation-requests/{request_id}/reject")
# async def reject_estimation_request(
#     request_id: str,
#     response_data: EstimationRequestResponse,
#     current_user: User = Depends(get_current_user)
# ):
#     """Reject an estimation request. Manager/TL only."""
#     if current_user.role not in ['manager', 'team_lead', 'ceo']:
#         raise HTTPException(status_code=403, detail="Only managers and team leads can reject requests")
#
#     request_doc = await db.estimation_requests.find_one({"id": request_id}, {"_id": 0})
#     if not request_doc:
#         raise HTTPException(status_code=404, detail="Request not found")
#
#     if request_doc['status'] != 'pending':
#         raise HTTPException(status_code=400, detail="Request already processed")
#
#     # Update request status
#     await db.estimation_requests.update_one(
#         {"id": request_id},
#         {"$set": {
#             "status": "rejected",
#             "approved_by": current_user.id,
#             "approved_by_name": current_user.name,
#             "approved_at": datetime.now(timezone.utc).isoformat(),
#             "rejection_reason": response_data.reason
#         }}
#     )
#
#     # Notify requester
#     notification = {
#         "id": str(uuid.uuid4()),
#         "user_id": request_doc['user_id'],
#         "sender_id": current_user.id,
#         "sender_name": current_user.name,
#         "notification_type": "estimation_rejected",
#         "message": f"Your request for {request_doc['requested_hours']} hours on {request_doc['module_name']} has been rejected",
#         "reference_id": request_id,
#         "is_read": False,
#         "created_at": datetime.now(timezone.utc).isoformat()
#     }
#     await db.notifications.insert_one(notification)
#
#     notification_clean = clean_for_websocket(notification)
#     await manager.send_personal_message({
#         "type": "notification",
#         "data": notification_clean
#     }, request_doc['user_id'])
#
#     return {"message": "Request rejected successfully"}
#
# # ============== TIME TRACKING ==============
#
# @api_router.post("/timelogs/start", response_model=TimeLog)
# async def start_timer(timer_data: dict, current_user: User = Depends(get_current_user)):
#     # Check if user has checked in today (attendance validation)
#     today = datetime.now(timezone.utc).date()
#     today_str = today.isoformat()
#     attendance = await db.attendance.find_one({"user_id": current_user.id, "date": today_str}, {"_id": 0})
#
#     if not attendance:
#         raise HTTPException(
#             status_code=400, 
#             detail="You must check in before starting a timer. Please check in from the Attendance page first."
#         )
#
#     # LUNCH BREAK CHECK: Block timer starts between 2:00 PM and 2:30 PM IST
#     # IST is UTC+5:30, so we need to check IST time
#     current_utc = datetime.now(timezone.utc)
#     ist_offset = timedelta(hours=5, minutes=30)
#     current_ist = current_utc + ist_offset
#
#     # Extract hour and minute in IST
#     ist_hour = current_ist.hour
#     ist_minute = current_ist.minute
#
#     # Check if current time is between 14:00 (2:00 PM) and 14:30 (2:30 PM) IST
#     is_lunch_break = (ist_hour == 14 and ist_minute < 30)
#
#     if is_lunch_break:
#         raise HTTPException(
#             status_code=400,
#             detail="🍽️ Lunch Break Time! Please take a 30-minute break for your health. You can start your timer after 2:30 PM IST. This break is mandatory for your well-being."
#         )
#
#     # Check if user has running timer
#     existing = await db.timelogs.find_one({"user_id": current_user.id, "status": "running"}, {"_id": 0})
#     if existing:
#         raise HTTPException(status_code=400, detail="You already have a running timer")
#
#     # QA Testers, CEO, and Managers can start timer without project/module
#     if current_user.role in [UserRole.QA_TESTER, UserRole.CEO, UserRole.MANAGER]:
#         # For QA testers, CEO, and Managers: create timer with just task info
#         timelog_data = {
#             "user_id": current_user.id,
#             "project_id": None,  # Timers don't require project for QA/CEO/Manager
#             "module_id": None,
#             "task_id": None,
#             "start_time": datetime.now(timezone.utc),
#             "status": "running",
#             "task_name": timer_data.get('task_name', ''),
#             "task_description": timer_data.get('task_description', '')
#         }
#         timelog = TimeLog(**timelog_data)
#         doc = timelog.model_dump(exclude_none=True)
#         doc['start_time'] = doc['start_time'].isoformat()
#         doc['created_at'] = doc['created_at'].isoformat()
#         await db.timelogs.insert_one(doc)
#         return timelog
#
#     # Regular users: require project/module
#     if not timer_data.get('project_id'):
#         raise HTTPException(status_code=400, detail="Project ID is required")
#
#     # Check if module has remaining hours
#     if timer_data.get('module_id'):
#         module = await db.modules.find_one({"id": timer_data['module_id']}, {"_id": 0})
#         if not module:
#             raise HTTPException(status_code=404, detail="Module not found")
#
#         # Calculate remaining hours
#         consumed_hours = module.get('consumed_hours', 0)
#         allocated_hours = module.get('allocated_hours', 0)
#         remaining_hours = allocated_hours - consumed_hours
#
#         # BLOCK: Prevent starting timer if module has no remaining hours
#         if remaining_hours <= 0:
#             # Check if there's a pending estimation request
#             pending_request = await db.estimation_requests.find_one({
#                 "module_id": timer_data['module_id'],
#                 "user_id": current_user.id,
#                 "status": "pending"
#             }, {"_id": 0})
#
#             if pending_request:
#                 raise HTTPException(
#                     status_code=400, 
#                     detail=f"Cannot start timer. Module '{module.get('name')}' has no remaining hours ({remaining_hours:.1f}h). Your estimation request is pending approval."
#                 )
#             else:
#                 raise HTTPException(
#                     status_code=400, 
#                     detail=f"Cannot start timer. Module '{module.get('name')}' has no remaining hours ({remaining_hours:.1f}h). Please request more hours from your manager."
#                 )
#
#         logger.info(f"Starting timer on module '{module.get('name')}': {remaining_hours:.1f}h remaining")
#
#     timelog = TimeLog(**timer_data, user_id=current_user.id, start_time=datetime.now(timezone.utc))
#     doc = timelog.model_dump()
#     doc['start_time'] = doc['start_time'].isoformat()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.timelogs.insert_one(doc)
#     return timelog
#
# @api_router.put("/timelogs/{timelog_id}/pause")
# async def pause_timer(timelog_id: str, current_user: User = Depends(get_current_user)):
#     timelog_doc = await db.timelogs.find_one({"id": timelog_id, "user_id": current_user.id}, {"_id": 0})
#     if not timelog_doc:
#         raise HTTPException(status_code=404, detail="Timer not found")
#
#     if timelog_doc['status'] != "running":
#         raise HTTPException(status_code=400, detail="Timer is not running")
#
#     start_time = datetime.fromisoformat(timelog_doc['start_time']) if isinstance(timelog_doc['start_time'], str) else timelog_doc['start_time']
#     duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#
#     await db.timelogs.update_one(
#         {"id": timelog_id},
#         {"$set": {"status": "paused", "duration": duration, "end_time": datetime.now(timezone.utc).isoformat()}}
#     )
#     return {"message": "Timer paused", "duration": duration}
#
# @api_router.put("/timelogs/{timelog_id}/resume")
# async def resume_timer(timelog_id: str, current_user: User = Depends(get_current_user)):
#     timelog_doc = await db.timelogs.find_one({"id": timelog_id, "user_id": current_user.id}, {"_id": 0})
#     if not timelog_doc:
#         raise HTTPException(status_code=404, detail="Timer not found")
#
#     if timelog_doc['status'] != "paused":
#         raise HTTPException(status_code=400, detail="Timer is not paused")
#
#     # Keep the accumulated duration from the pause
#     # Resume by updating status to running and resetting start_time
#     # The duration field will preserve the accumulated time before pause
#     await db.timelogs.update_one(
#         {"id": timelog_id},
#         {"$set": {
#             "status": "running", 
#             "start_time": datetime.now(timezone.utc).isoformat(),
#             "end_time": None
#             # Note: duration is kept as-is to preserve accumulated time
#         }}
#     )
#     return {"message": "Timer resumed"}
#
# @api_router.put("/timelogs/{timelog_id}/stop")
# async def stop_timer(timelog_id: str, current_user: User = Depends(get_current_user)):
#     timelog_doc = await db.timelogs.find_one({"id": timelog_id, "user_id": current_user.id}, {"_id": 0})
#     if not timelog_doc:
#         raise HTTPException(status_code=404, detail="Timer not found")
#
#     start_time = datetime.fromisoformat(timelog_doc['start_time']) if isinstance(timelog_doc['start_time'], str) else timelog_doc['start_time']
#     duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#
#     # Update timelog - directly add all duration to consumed hours
#     await db.timelogs.update_one(
#         {"id": timelog_id},
#         {"$set": {
#             "status": "stopped", 
#             "duration": duration, 
#             "end_time": datetime.now(timezone.utc).isoformat()
#         }}
#     )
#
#     # Update task actual hours
#     if timelog_doc.get('task_id'):
#         await db.tasks.update_one(
#             {"id": timelog_doc['task_id']},
#             {"$inc": {"actual_hours": duration}}
#         )
#
#     # Update module hours - add directly to consumed_hours
#     if timelog_doc.get('module_id'):
#         await db.modules.update_one(
#             {"id": timelog_doc['module_id']},
#             {"$inc": {"consumed_hours": duration}}
#         )
#
#         # Check remaining hours and send notification if low
#         module = await db.modules.find_one({"id": timelog_doc['module_id']}, {"_id": 0})
#         if module:
#             allocated = module.get('allocated_hours', 0)
#             consumed = module.get('consumed_hours', 0) + duration  # Include current duration
#             remaining_hours = allocated - consumed
#             usage_percentage = (consumed / allocated) * 100 if allocated > 0 else 100
#
#             send_notification = False
#             notification_message = ""
#
#             if remaining_hours <= 0:
#                 send_notification = True
#                 notification_message = f"⚠️ URGENT: Module '{module.get('name')}' has EXHAUSTED all allocated hours! Consumed: {consumed:.1f}h / {allocated:.1f}h. Please request more hours immediately to continue work."
#             elif usage_percentage >= 95:
#                 send_notification = True
#                 notification_message = f"⚠️ URGENT: Module '{module.get('name')}' is 95% used! Only {remaining_hours:.1f}h remaining. Please request more hours immediately."
#             elif usage_percentage >= 90:
#                 send_notification = True
#                 notification_message = f"⚠️ WARNING: Module '{module.get('name')}' is 90% used! Only {remaining_hours:.1f}h remaining. Consider requesting more hours."
#             elif usage_percentage >= 80:
#                 send_notification = True
#                 notification_message = f"ℹ️ NOTICE: Module '{module.get('name')}' is 80% used. {remaining_hours:.1f}h remaining."
#
#             if send_notification and notification_message:
#                 notification = {
#                     "id": str(uuid.uuid4()),
#                     "user_id": current_user.id,
#                     "sender_id": "system",
#                     "sender_name": "System",
#                     "notification_type": "module_low_hours",
#                     "message": notification_message,
#                     "reference_id": timelog_doc.get('module_id'),
#                     "is_read": False,
#                     "created_at": datetime.now(timezone.utc).isoformat()
#                 }
#                 await db.notifications.insert_one(notification)
#
#                 # Send via WebSocket
#                 notification_clean = clean_for_websocket(notification)
#                 await manager.send_personal_message({
#                     "type": "notification",
#                     "data": notification_clean
#                 }, current_user.id)
#
#                 logger.info(f"📢 Sent low hours notification to user {current_user.id}: {notification_message}")
#
#     return {"message": "Timer stopped", "duration": duration}
#
# @api_router.put("/timelogs/{timelog_id}/switch-module")
# async def switch_timer_module(
#     timelog_id: str,
#     switch_data: dict,
#     current_user: User = Depends(get_current_user)
# ):
#     """Switch the running timer to a different module/project without stopping it"""
#     timelog_doc = await db.timelogs.find_one({"id": timelog_id, "user_id": current_user.id}, {"_id": 0})
#     if not timelog_doc:
#         raise HTTPException(status_code=404, detail="Timer not found")
#
#     if timelog_doc['status'] != 'running':
#         raise HTTPException(status_code=400, detail="Can only switch module on running timers")
#
#     new_module_id = switch_data.get('module_id')
#     new_project_id = switch_data.get('project_id')
#     new_task_id = switch_data.get('task_id')
#
#     if not new_module_id or not new_project_id or not new_task_id:
#         raise HTTPException(status_code=400, detail="module_id, project_id, and task_id are required")
#
#     # Verify the new module exists and has remaining hours
#     module = await db.modules.find_one({"id": new_module_id}, {"_id": 0})
#     if not module:
#         raise HTTPException(status_code=404, detail="Module not found")
#
#     allocated = module.get('allocated_hours', 0)
#     consumed = module.get('consumed_hours', 0)
#     remaining_hours = allocated - consumed
#
#     if remaining_hours <= 0:
#         raise HTTPException(
#             status_code=400,
#             detail=f"Cannot switch to module '{module.get('name')}': No remaining hours"
#         )
#
#     # Update the timer with new module/project/task
#     update_fields = {
#         "project_id": new_project_id,
#         "module_id": new_module_id,
#         "task_id": new_task_id,
#     }
#
#     # Update task name and description if provided
#     if switch_data.get('task_name'):
#         update_fields["task_name"] = switch_data['task_name']
#     if switch_data.get('task_description'):
#         update_fields["task_description"] = switch_data['task_description']
#
#     await db.timelogs.update_one(
#         {"id": timelog_id},
#         {"$set": update_fields}
#     )
#
#     logger.info(f"Timer {timelog_id} switched from module {timelog_doc.get('module_id')} to {new_module_id}")
#
#     return {
#         "message": "Timer module switched successfully",
#         "timer_id": timelog_id,
#         "new_module_id": new_module_id,
#         "new_project_id": new_project_id,
#         "remaining_hours": remaining_hours
#     }
#
# @api_router.put("/timelogs/{timelog_id}")
# async def update_timelog(
#     timelog_id: str, 
#     update_data: dict,
#     current_user: User = Depends(get_current_user)
# ):
#     """Update timelog task name and description. Only allowed for today's entries."""
#     timelog_doc = await db.timelogs.find_one({"id": timelog_id, "user_id": current_user.id}, {"_id": 0})
#     if not timelog_doc:
#         raise HTTPException(status_code=404, detail="Timer entry not found")
#
#     # Check if the timelog is from today
#     start_time = datetime.fromisoformat(timelog_doc['start_time']) if isinstance(timelog_doc['start_time'], str) else timelog_doc['start_time']
#     today = datetime.now(timezone.utc).date()
#     timelog_date = start_time.date()
#
#     if timelog_date != today:
#         raise HTTPException(status_code=403, detail="You can only edit today's tasks")
#
#     # Prepare update fields
#     update_fields = {}
#     if 'task_name' in update_data:
#         update_fields['task_name'] = update_data['task_name'].strip()
#     if 'task_description' in update_data:
#         update_fields['task_description'] = update_data['task_description'].strip()
#
#     if not update_fields:
#         raise HTTPException(status_code=400, detail="No valid fields to update")
#
#     # Update the timelog
#     await db.timelogs.update_one(
#         {"id": timelog_id},
#         {"$set": update_fields}
#     )
#
#     # If this timelog has a task_id, also update the actual task
#     if timelog_doc.get('task_id'):
#         task_update_fields = {}
#         if 'task_name' in update_fields:
#             task_update_fields['title'] = update_fields['task_name']
#         if 'task_description' in update_fields:
#             task_update_fields['description'] = update_fields['task_description']
#
#         if task_update_fields:
#             # Update the task in tasks collection
#             await db.tasks.update_one(
#                 {"id": timelog_doc['task_id']},
#                 {"$set": task_update_fields}
#             )
#
#     return {"message": "Task updated successfully", "updated_fields": update_fields}
#
# @api_router.get("/timelogs", response_model=List[TimeLog])
# async def get_timelogs(current_user: User = Depends(get_current_user)):
#     if current_user.role in [UserRole.CEO, UserRole.MANAGER]:
#         timelogs = await db.timelogs.find({}, {"_id": 0}).to_list(1000)
#     else:
#         timelogs = await db.timelogs.find({"user_id": current_user.id}, {"_id": 0}).to_list(1000)
#
#     for log in timelogs:
#         if isinstance(log.get('start_time'), str):
#             log['start_time'] = datetime.fromisoformat(log['start_time'])
#         if log.get('end_time') and isinstance(log['end_time'], str):
#             log['end_time'] = datetime.fromisoformat(log['end_time'])
#         if isinstance(log.get('created_at'), str):
#             log['created_at'] = datetime.fromisoformat(log['created_at'])
#
#         # Enrich with task details so CEO can see task and description in payroll timesheet
#         if (not log.get('task_name') or not log.get('task_description')) and log.get('task_id'):
#             task_doc = await db.tasks.find_one({"id": log['task_id']}, {"_id": 0, "title": 1, "description": 1})
#             if task_doc:
#                 if not log.get('task_name'):
#                     log['task_name'] = task_doc.get('title')
#                 if not log.get('task_description'):
#                     log['task_description'] = task_doc.get('description')
#     return timelogs
#
# @api_router.get("/timelogs/active")
# async def get_active_timer(current_user: User = Depends(get_current_user)):
#     timelog = await db.timelogs.find_one({"user_id": current_user.id, "status": "running"}, {"_id": 0})
#     if not timelog:
#         return None
#
#     if isinstance(timelog.get('start_time'), str):
#         timelog['start_time'] = datetime.fromisoformat(timelog['start_time'])
#     if isinstance(timelog.get('created_at'), str):
#         timelog['created_at'] = datetime.fromisoformat(timelog['created_at'])
#     return timelog
#
# @api_router.get("/timelogs/daily-summary/{date}")
# async def get_daily_summary(date: str, current_user: User = Depends(get_current_user)):
#     """Get task-wise timer summary for a specific date. Format: YYYY-MM-DD
#     Uses CENTRALIZED time calculation for consistency."""
#     try:
#         # Parse date - handle both YYYY-MM-DD and YYYY-MM-DDTHH:MM:SS formats
#         if 'T' in date:
#             target_date = datetime.fromisoformat(date).date()
#         else:
#             target_date = datetime.strptime(date, "%Y-%m-%d").date()
#
#         # Use centralized function to get timelogs
#         timelogs = await get_daily_timelogs_for_date(current_user.id, target_date, db)
#
#         # Debug log
#         logger.info(f"Daily summary for {date}: Found {len(timelogs)} timelogs for user {current_user.id}")
#
#         # Group by task and calculate totals using CENTRALIZED calculation
#         task_summary = {}
#         total_hours = 0.0
#
#         for log in timelogs:
#             task_key = log.get('task_id', 'no-task')
#
#             if task_key not in task_summary:
#                 task_summary[task_key] = {
#                     'task_id': task_key,
#                     'project_id': log.get('project_id'),
#                     'module_id': log.get('module_id'),
#                     'total_hours': 0.0,
#                     'entries': []
#                 }
#
#             # Use CENTRALIZED calculation function
#             duration = calculate_timer_duration(log)
#             logger.info(f"  - Timer {log['id']}: status={log.get('status')}, duration={duration:.2f}h")
#
#             task_summary[task_key]['total_hours'] += duration
#             total_hours += duration
#
#             entry_data = {
#                 'id': log['id'],
#                 'start_time': log['start_time'],
#                 'end_time': log.get('end_time'),
#                 'duration': duration,
#                 'status': log['status'],
#                 'approval_status': 'approved'  # All timers are automatically approved now
#             }
#             # Include task_name and task_description for QA/CEO timers
#             if log.get('task_name'):
#                 entry_data['task_name'] = log['task_name']
#             if log.get('task_description'):
#                 entry_data['task_description'] = log['task_description']
#             task_summary[task_key]['entries'].append(entry_data)
#
#         # Get task names
#         for task_data in task_summary.values():
#             if task_data['task_id'] != 'no-task':
#                 task = await db.tasks.find_one({"id": task_data['task_id']}, {"_id": 0})
#                 if task:
#                     task_data['task_name'] = task.get('title', task.get('name', 'Unknown Task'))
#                     # Get project and module names
#                     if task_data.get('project_id'):
#                         project = await db.projects.find_one({"id": task_data['project_id']}, {"_id": 0})
#                         if project:
#                             task_data['project_name'] = project['name']
#                     if task_data.get('module_id'):
#                         module = await db.modules.find_one({"id": task_data['module_id']}, {"_id": 0})
#                         if module:
#                             task_data['module_name'] = module['name']
#             else:
#                 task_data['task_name'] = 'No Task Specified'
#                 # For 'no-task' entries, try to get task_name from the first entry if available
#                 if task_data['entries'] and task_data['entries'][0].get('task_name'):
#                     task_data['task_name'] = task_data['entries'][0]['task_name']
#
#         return {
#             'date': date,
#             'total_hours': round(total_hours, 2),
#             'task_summary': list(task_summary.values())
#         }
#
#     except ValueError as e:
#         raise HTTPException(status_code=400, detail=f"Invalid date format. Expected YYYY-MM-DD: {str(e)}")
#     except Exception as e:
#         logger.error(f"Error in daily-summary endpoint: {str(e)}")
#         raise HTTPException(status_code=500, detail=f"Internal server error: {str(e)}")
#
# @api_router.get("/timelogs/task-summary/{task_id}")
# async def get_task_summary(task_id: str, current_user: User = Depends(get_current_user)):
#     """Get all timer entries for a specific task."""
#     # Get task details
#     task = await db.tasks.find_one({"id": task_id}, {"_id": 0})
#     if not task:
#         raise HTTPException(status_code=404, detail="Task not found")
#
#     # Get all timelogs for this task
#     timelogs = await db.timelogs.find({
#         "task_id": task_id
#     }, {"_id": 0}).sort("start_time", -1).to_list(length=None)
#
#     total_hours = sum(log.get('duration', 0.0) for log in timelogs)
#
#     # Get project and module names
#     project_name = None
#     module_name = None
#
#     if task.get('project_id'):
#         project = await db.projects.find_one({"id": task['project_id']}, {"_id": 0})
#         if project:
#             project_name = project['name']
#
#     if task.get('module_id'):
#         module = await db.modules.find_one({"id": task['module_id']}, {"_id": 0})
#         if module:
#             module_name = module['name']
#
#     return {
#         'task': {
#             'id': task['id'],
#             'name': task.get('title', task.get('name', 'Unknown Task')),
#             'description': task.get('description'),
#             'project_name': project_name,
#             'module_name': module_name
#         },
#         'total_hours': round(total_hours, 2),
#         'entries': timelogs
#     }
#
# # ============== DAILY REPORTS ==============
#
# @api_router.post("/reports/daily", response_model=DailyReport)
# async def submit_daily_report(report_data: dict, current_user: User = Depends(get_current_user)):
#     report = DailyReport(**report_data, user_id=current_user.id)
#     doc = report.model_dump()
#     doc['date'] = doc['date'].isoformat()
#     doc['submitted_at'] = doc['submitted_at'].isoformat()
#     await db.daily_reports.insert_one(doc)
#
#     # Send notification to CEO and Managers ONLY (not all users)
#     managers_and_ceo = await db.users.find({
#         "is_active": True,
#         "role": {"$in": ["ceo", "manager"]}
#     }, {"_id": 0, "id": 1}).to_list(100)
#
#     # Create ONE notification for each manager/CEO
#     for user in managers_and_ceo:
#         # Don't notify if they are the one who created the report (edge case)
#         if user['id'] != current_user.id:
#             notification = {
#                 "id": str(uuid.uuid4()),
#                 "user_id": user['id'],
#                 "sender_id": current_user.id,
#                 "sender_name": current_user.name,
#                 "notification_type": "daily_report",
#                 "title": "New Daily Report",
#                 "message": f"{current_user.name} submitted a daily report",
#                 "reference_id": report.id,
#                 "is_read": False,
#                 "created_at": datetime.now(timezone.utc).isoformat()
#             }
#             await db.notifications.insert_one(notification)
#
#             # Send real-time notification via WebSocket
#             notification_clean = clean_for_websocket(notification)
#             await manager.send_personal_message({
#                 "type": "notification",
#                 "data": notification_clean
#             }, user['id'])
#
#     logger.info(f"📢 Daily report notification sent to {len(managers_and_ceo)} managers/CEOs for report by {current_user.name}")
#
#     return report
#
# @api_router.get("/reports/daily", response_model=List[DailyReport])
# async def get_daily_reports(user_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
#     # GLOBAL: All users can see all reports
#     if user_id:
#         # If specific user_id is provided, filter by that user
#         query = {"user_id": user_id}
#     else:
#         # Show all reports to everyone
#         query = {}
#
#     reports = await db.daily_reports.find(query, {"_id": 0}).sort("submitted_at", -1).to_list(1000)
#     for report in reports:
#         if isinstance(report.get('date'), str):
#             report['date'] = datetime.fromisoformat(report['date'])
#         if isinstance(report.get('submitted_at'), str):
#             report['submitted_at'] = datetime.fromisoformat(report['submitted_at'])
#
#         # Add user name to each report
#         user_doc = await db.users.find_one({"id": report['user_id']}, {"_id": 0, "name": 1})
#         if user_doc:
#             report['user_name'] = user_doc.get('name', 'Unknown User')
#         else:
#             report['user_name'] = 'Unknown User'
#     return reports
#
# # ============== ATTENDANCE ==============
#
# # Concurrency lock dictionary per user to prevent duplicate check-ins / race conditions on rapid multi-clicks
# _user_attendance_locks: Dict[str, asyncio.Lock] = {}
#
# def _get_user_attendance_lock(user_id: str) -> asyncio.Lock:
#     if user_id not in _user_attendance_locks:
#         _user_attendance_locks[user_id] = asyncio.Lock()
#     return _user_attendance_locks[user_id]
#
# @api_router.post("/attendance/checkin", response_model=Attendance)
# async def check_in(current_user: User = Depends(get_current_user)):
#     async with _get_user_attendance_lock(current_user.id):
#         now = datetime.now(timezone.utc)
#         today_str = _ist_date_str(now)  # YYYY-MM-DD format (IST)
#
#         # Check if a record exists for today
#         existing = await db.attendance.find_one({"user_id": current_user.id, "date": today_str}, {"_id": 0})
#
#         if existing:
#             sessions = existing.get('sessions', []) or []
#             if not sessions and existing.get('check_in'):
#                 sessions = [{"check_in": existing.get('check_in'), "check_out": existing.get('check_out')}]
#
#             if sessions and sessions[-1].get('check_in') and not sessions[-1].get('check_out'):
#                 raise HTTPException(status_code=400, detail="Already checked in")
#
#             sessions.append({"check_in": now.isoformat(), "check_out": None})
#             total_hours = _calculate_attendance_total_hours({**existing, "sessions": sessions}, now)
#
#             await db.attendance.update_one(
#                 {"id": existing['id']},
#                 {"$set": {
#                     "check_out": None,
#                     "sessions": sessions,
#                     "total_hours": total_hours
#                 }}
#             )
#
#             existing['check_out'] = None
#             existing['sessions'] = sessions
#             existing['total_hours'] = total_hours
#             if not existing.get('check_in') and sessions:
#                 existing['check_in'] = sessions[0].get('check_in')
#             return existing
#
#         # New attendance record
#         attendance = Attendance(
#             user_id=current_user.id,
#             date=now,
#             check_in=now,
#             sessions=[{"check_in": now.isoformat(), "check_out": None}]
#         )
#         doc = attendance.model_dump()
#         # Store date as date string (YYYY-MM-DD) for consistent querying
#         doc['date'] = today_str
#         doc['check_in'] = doc['check_in'].isoformat()
#         doc['total_hours'] = 0.0
#         try:
#             await db.attendance.insert_one(doc)
#         except pymongo.errors.DuplicateKeyError:
#             # If concurrent checkin occurred, fetch and return the created record
#             existing_doc = await db.attendance.find_one({"user_id": current_user.id, "date": today_str}, {"_id": 0})
#             if existing_doc:
#                 return existing_doc
#             raise HTTPException(status_code=400, detail="Already checked in")
#         return attendance
#
# @api_router.put("/attendance/checkout")
# async def check_out(current_user: User = Depends(get_current_user)):
#     async with _get_user_attendance_lock(current_user.id):
#         now = datetime.now(timezone.utc)
#         today_str = _ist_date_str(now)
#         existing = await db.attendance.find_one({"user_id": current_user.id, "date": today_str}, {"_id": 0})
#
#         if not existing:
#             raise HTTPException(status_code=400, detail="No check-in found for today")
#
#         sessions = existing.get('sessions', []) or []
#         if not sessions and existing.get('check_in'):
#             sessions = [{"check_in": existing.get('check_in'), "check_out": existing.get('check_out')}]
#
#         if not sessions or not sessions[-1].get('check_in') or sessions[-1].get('check_out'):
#             raise HTTPException(status_code=400, detail="No active check-in")
#
#         sessions[-1]['check_out'] = now.isoformat()
#         total_hours = _calculate_attendance_total_hours({**existing, "sessions": sessions}, now)
#
#         await db.attendance.update_one(
#             {"id": existing['id']},
#             {"$set": {
#                 "check_out": now.isoformat(),
#                 "total_hours": total_hours,
#                 "sessions": sessions
#             }}
#         )
#         return {"message": "Checked out successfully", "total_hours": total_hours}
#
# @api_router.get("/attendance/check-pending-checkout")
# async def check_pending_checkout(current_user: User = Depends(get_current_user)):
#     # 1. Sabse recent record dhundna (Sirf 1 record)
#     # Hum 'date' aur 'sessions.check_in' ke hisaab se sort karenge taaki latest mil sake
#     today_str = datetime.now().strftime("%d-%m-%Y")
#     last_record = await db.attendance.find(
#         {
#             "user_id": current_user.id,
#             "date": {"$ne": today_str} # Sirf purani dates check karega
#         },
#         {"_id": 1, "date": 1, "sessions": 1}
#     ).sort([("date", -1), ("_id", -1)]).to_list(1)
#
#     if not last_record:
#         return {"has_pending": False}
#
#     record = last_record[0]
#     sessions = record.get("sessions", [])
#
#     if not sessions or sessions[-1].get("check_out") is not None:
#         return {"has_pending": False}
#
#     # 2. Check karna ki kya aakhri session mein check_out 'None' hai?
#     last_session = sessions[-1] # Sabse aakhri session
#
#     admin_user = await db.users.find_one(
#         {"role": {"$in": ["ceo", "manager"]}}, 
#         {"id": 1} # Sirf ID chahiye
#     )
#
#     admin_id = admin_user["id"] if admin_user else None
#     if last_session.get("check_out") is None:
#         # User ne check-out nahi kiya hai
#         return {
#             "has_pending": True,
#             "record_id": str(record["_id"]),
#             "date": record["date"],
#             "check_in_time": last_session.get("check_in"),
#             "admin_id": admin_id,
#             "message": f"Looks like you forgot to check out on {record['date']}. Please update your status."
#         }
#
#     return {"has_pending": False}
#
#
#
# @api_router.get("/attendance", response_model=List[Attendance])
# async def get_attendance(
#     user_id: Optional[str] = None, 
#     month: Optional[str] = None,  # Format: YYYY-MM
#     date: Optional[str] = None,   # Format: YYYY-MM-DD
#     all_users: Optional[bool] = False,
#     current_user: User = Depends(get_current_user)
# ):
#     try:
#         # --- 1. Query Setup ---
#         # if user_id and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
#         #     query = {"user_id": user_id}
#         # elif all_users and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
#         #     query = {}
#         # else:
#         #     query = {"user_id": current_user.id} 
#
#         # if date:
#         #     query["date"] = date
#         # elif month:
#         #     query["date"] = {"$regex": f"^{month}"}
#
#         query = {}
#         print("date",date)
# # Role based user filtering
#         if all_users and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
#             pass 
#         elif user_id and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
#             query["user_id"] = user_id
#         else:
#             query["user_id"] = current_user.id
#
#         # DATE Filter with Regex for ISO compatibility
#         if date:
#             query["date"] = {"$regex": f"^{date}"} # Robust match
#         elif month:
#             query["date"] = {"$regex": f"^{month}"}
#
#         # --- 2. Fetch Events & Attendance ---
#         # Saare holidays/vacations fetch karein taaki hum check kar sakein
#         events = await db.calendar_events.find({
#             "event_type": {"$in": ["holiday", "vacation"]}
#         }).to_list(length=None)
#         holiday_dates = {e['date'] for e in events}
#
#         attendance_list = await db.attendance.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
#
#         # --- 3. Absent Logic (Day View) ---
#         if date and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
#             all_users_list = await db.users.find({"is_active": True}, {"_id": 0, "id": 1}).to_list(1000)
#             present_user_ids = {att['user_id'] for att in attendance_list}
#
#             # Simple string date handling for absent entries
#             for user_doc in all_users_list:
#                 if user_doc['id'] not in present_user_ids:
#                     attendance_list.append({
#                         "id": f"absent-{user_doc['id']}-{date}",
#                         "user_id": user_doc['id'],
#                         "date": date,
#                         "check_in": None,
#                         "check_out": None,
#                         "total_hours": 0.0,
#                         "status": "absent"
#                     })
#
#         # --- 4. Process Records & Holiday Logic ---
#         now_utc = datetime.now(timezone.utc)
#
#         for att in attendance_list:
#             # Date String parse karein
#             att_date_str = att.get('date')
#             if isinstance(att_date_str, datetime):
#                 att_date_str = att_date_str.strftime("%Y-%m-%d")
#
#             # A. Check if it's Sunday or Holiday
#             dt_obj = datetime.fromisoformat(att_date_str)
#             is_sunday = dt_obj.weekday() == 6  # 6 = Sunday
#             is_event_holiday = att_date_str in holiday_dates
#
#             # B. Add 'holiday' key to response
#             att['holiday'] = True if (is_sunday or is_event_holiday) else False
#
#             # C. Total Hours Calculation
#             if att.get('status') != 'absent':
#                 att['working_hours'] = att.get('total_hours', 0)
#                 # Calculate current live hours
#                 att['total_hours'] = _calculate_attendance_total_hours(att, now_utc)
#
#                 # SPECIAL RULE: Agar holiday/sunday hai, toh half-day penalty nahi lagegi
#                 # Hum yahan 'is_holiday' flag set kar rahe hain jo frontend ya 
#                 # payroll calculation function use karega.
#
#             # D. Ensure Status
#             if not att.get('status'):
#                 att['status'] = 'present' if att.get('check_in') else 'absent'
#
#         return attendance_list
#
#     except Exception as e:
#         logger.error(f"Error: {str(e)}", exc_info=True)
#         raise HTTPException(status_code=500, detail=str(e))
#
#
# # @api_router.get("/attendance", response_model=List[Attendance])
# # async def get_attendance(
# #     user_id: Optional[str] = None, 
# #     month: Optional[str] = None,  # Format: YYYY-MM
# #     date: Optional[str] = None,   # Format: YYYY-MM-DD (for day-wise view)
# #     all_users: Optional[bool] = False,
# #     current_user: User = Depends(get_current_user)
# # ):
# #     """
# #     Get attendance records
# #     - Regular users: See only their own attendance
# #     - CEO/Manager: Can see all users' attendance, filter by month or specific date
# #     """
# #     try:
# #         # Build base query
# #         if user_id and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
# #             query = {"user_id": user_id}
# #         elif all_users and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
# #             query = {}  # Get all users
# #         elif current_user.role in [UserRole.CEO, UserRole.MANAGER]:
# #             query = {}  # Get all users for managers/CEO
# #         else:
# #             query = {"user_id": current_user.id}  # Regular users see only their own
#
# #         # Add date or month filter if provided (for CEO/Manager views)
# #         # if current_user.role in [UserRole.CEO, UserRole.MANAGER]:
# #             if date:
# #                 # Specific date filter (day-wise view)
# #                 query["date"] = date
# #                 logger.info(f"Filtering attendance for date: {date}")
# #             elif month:
# #                 # Month filter (monthly view)
# #                 query["date"] = {"$regex": f"^{month}"}
# #                 logger.info(f"Filtering attendance for month: {month}")
#
# #         attendance_list = await db.attendance.find(query, {"_id": 0}).sort("date", -1).to_list(1000)
#
# #         # For day view (specific date), also include absent users (users who didn't check in)
# #         if date and current_user.role in [UserRole.CEO, UserRole.MANAGER]:
# #             # Get all active users
# #             all_users_list = await db.users.find({"is_active": True}, {"_id": 0, "id": 1}).to_list(1000)
# #             present_user_ids = {att['user_id'] for att in attendance_list}
#
# #             # Parse date string to datetime for absent entries
# #             try:
# #                 date_obj = datetime.fromisoformat(date).replace(tzinfo=timezone.utc) if isinstance(date, str) else date
# #                 if not date_obj.tzinfo:
# #                     date_obj = date_obj.replace(tzinfo=timezone.utc)
# #             except:
# #                 date_obj = datetime.fromisoformat(f"{date}T00:00:00").replace(tzinfo=timezone.utc)
#
# #             # Create absent entries for users who didn't check in
# #             for user_doc in all_users_list:
# #                 if user_doc['id'] not in present_user_ids:
# #                     # Create datetime object for the date at midnight UTC
# #                     absent_date = date_obj.replace(hour=0, minute=0, second=0, microsecond=0)
# #                     absent_entry = {
# #                         "id": f"absent-{user_doc['id']}-{date}",  # Unique ID for absent entry
# #                         "user_id": user_doc['id'],
# #                         "date": absent_date,  # Use datetime object
# #                         "check_in": None,  # No check-in for absent users
# #                         "check_out": None,
# #                         "total_hours": 0.0,
# #                         "status": "absent"
# #                     }
# #                     attendance_list.append(absent_entry)
#
# #         logger.info(f"Fetched {len(attendance_list)} attendance records for role={current_user.role}, date={date}, month={month}")
#
# #         for att in attendance_list:
# #             # Convert date to datetime if it's a string
# #             if isinstance(att.get('date'), str):
# #                 try:
# #                     # Try parsing as ISO format first
# #                     att['date'] = datetime.fromisoformat(att['date'].replace('Z', '+00:00')).replace(tzinfo=timezone.utc)
# #                 except:
# #                     try:
# #                         # Try parsing as YYYY-MM-DD format
# #                         att['date'] = datetime.fromisoformat(f"{att['date']}T00:00:00").replace(tzinfo=timezone.utc)
# #                     except Exception as e:
# #                         logger.error(f"Error parsing date: {att.get('date')}, error: {e}")
# #                         # Use current date as fallback
# #                         att['date'] = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
# #             elif att.get('date') and not isinstance(att.get('date'), datetime):
# #                 # If date exists but is not datetime, try to convert
# #                 att['date'] = datetime.now(timezone.utc).replace(hour=0, minute=0, second=0, microsecond=0)
#
# #             # Convert check_in string to datetime if needed (skip for absent users)
# #             if att.get('status') != 'absent':
# #                 if att.get('check_in') and isinstance(att.get('check_in'), str):
# #                     try:
# #                         att['check_in'] = datetime.fromisoformat(att['check_in'].replace('Z', '+00:00')).replace(tzinfo=timezone.utc)
# #                     except:
# #                         att['check_in'] = datetime.now(timezone.utc)
# #             else:
# #                 # For absent users, ensure check_in is None
# #                 att['check_in'] = None
#
# #             # Convert check_out string to datetime if needed
# #             if att.get('check_out') and isinstance(att.get('check_out'), str):
# #                 try:
# #                     att['check_out'] = datetime.fromisoformat(att['check_out'].replace('Z', '+00:00')).replace(tzinfo=timezone.utc)
# #                 except:
# #                     att['check_out'] = None
#
# #             if att.get('status') != 'absent':
# #                 if att.get('sessions') is None:
# #                     att['sessions'] = []
# #                 now_utc = datetime.now(timezone.utc)
# #                 att['working_hours'] = att['total_hours']
# #                 att['manual_adjustment_reason'] = att.get('manual_adjustment_reason', None)
# #                 att['total_hours'] = _calculate_attendance_total_hours(att, now_utc)
#
#
# #             # Ensure status is set
# #             if not att.get('status'):
# #                 if att.get('check_in') and att.get('check_in') != att.get('date'):
# #                     att['status'] = 'present'
# #                 else:
# #                     att['status'] = 'absent'
#
# #         return attendance_list
# #     except Exception as e:
# #         logger.error(f"Error fetching attendance: {str(e)}", exc_info=True)
# #         raise HTTPException(status_code=500, detail=f"Failed to fetch attendance: {str(e)}")
#
#
# # @api_router.post("/attendance/manual-checkout")
# # async def manual_checkout(
# #     data: ManualCheckoutUpdate,
# #     current_user: User = Depends(get_current_user)
# # ):
#
# #     # Role check
# #     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
# #         raise HTTPException(status_code=403, detail="Not authorized")
#
# #     # Find attendance record
# #     existing = await db.attendance.find_one({
# #         "user_id": data.user_id,
# #         "date": data.date
# #     })
#
# #     if not existing:
# #         raise HTTPException(status_code=404, detail="Record not found")
#
# #     sessions = existing.get("sessions", []) or []
#
# #     # Find active session
# #     active_idx = next(
# #         (i for i, s in enumerate(sessions) if s.get("check_out") is None),
# #         -1
# #     )
#
# #     if active_idx == -1:
# #         raise HTTPException(status_code=400, detail="No active check-in found")
#
# #     # Parse ISO UTC time
# #     try:
# #         checkout_dt = datetime.fromisoformat(
# #             data.new_checkout_time.replace("Z", "+00:00")
# #         )
# #     except Exception:
# #         raise HTTPException(status_code=400, detail="Invalid datetime format")
#
# #     # Update session checkout
# #     sessions[active_idx]["check_out"] = checkout_dt.isoformat()
#
# #     # Recalculate total hours
# #     updated_record = {**existing, "sessions": sessions}
# #     total_hours = _calculate_attendance_total_hours(updated_record, checkout_dt)
#
# #     # Update DB
# #     await db.attendance.update_one(
# #         {"_id": existing["_id"]},
# #         {
# #             "$set": {
# #                 "check_out": checkout_dt.isoformat(),
# #                 "total_hours": total_hours,
# #                 "sessions": sessions,
# #                 "manual_adjustment_reason": data.reason,
# #                 "status": "present"
# #             }
# #         }
# #     )
# #     return {
# #         "message": "Checkout updated successfully",
# #         "total_hours": total_hours,
# #         "checkout_time_utc": checkout_dt.isoformat()
# #     }
#
#
# @api_router.post("/attendance/manual-checkout")
# async def manual_checkout(
#     data: ManualCheckoutUpdate,
#     current_user: User = Depends(get_current_user)
# ):
#     # 1. Role check (CEO/Manager only)
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Not authorized")
#
#     # 2. Find attendance record
#     existing = await db.attendance.find_one({
#         "user_id": data.user_id,
#         "date": data.date
#     })
#
#     if not existing:
#         raise HTTPException(status_code=404, detail="Record not found")
#
#     sessions = existing.get("sessions", []) or []
#
#     # 3. Find active session
#     active_idx = next(
#         (i for i, s in enumerate(sessions) if s.get("check_out") is None),
#         -1
#     )
#
#     if active_idx == -1:
#         raise HTTPException(status_code=400, detail="No active check-in found")
#
#     # 4. Parse Time
#     try:
#         checkout_dt = datetime.fromisoformat(
#             data.new_checkout_time.replace("Z", "+00:00")
#         )
#     except Exception:
#         raise HTTPException(status_code=400, detail="Invalid datetime format")
#
#     sessions[active_idx]["check_out"] = checkout_dt.isoformat()
#
#     # 5. Recalculate total hours
#     updated_record = {**existing, "sessions": sessions}
#     print("updated_record",updated_record)
#     total_hours = _calculate_attendance_total_hours(updated_record, checkout_dt)
#     print("total_hours",total_hours)
#     # 6. Update DB
#     await db.attendance.update_one(
#         {"_id": existing["_id"]},
#         {
#             "$set": {
#                 "check_out": checkout_dt.isoformat(),
#                 "total_hours": total_hours,
#                 "sessions": sessions,
#                 "manual_adjustment_reason": data.reason,
#                 "status": "present"
#             }
#         }
#     )
#
#     # --- 👇 NOTIFICATION LOGIC START 👇 ---
#
#     # Notification object banana (aapke schema ke hisaab se)
#     new_notification = {
#      "id": str(uuid.uuid4()),
#         "user_id": data.user_id,  # Jis user ka checkout hua usko notification jayegi
#         "sender_id": current_user.id, # Jisne checkout kiya (CEO/Manager)
#         "sender_name": current_user.name,
#         "notification_type": "attendance_update", # "dm" ki jagah attendance type use karein
#         "message": f"Your checkout time for {data.date} has been manually updated by {current_user.name}.",
#         "reference_id": str(existing["_id"]), # Attendance record ki ID
#           "created_at": datetime.now(timezone.utc).isoformat(),
#         "is_read": False
#     }
#
#     # Database mein notification save karna
#     await db.notifications.insert_one(new_notification)
#
#     # --- 👆 NOTIFICATION LOGIC END 👆 ---
#
#     return {
#         "message": "Checkout updated successfully and user notified",
#         "total_hours": total_hours,
#         "checkout_time_utc": checkout_dt.isoformat()
#     }
#
#
# @api_router.post("/attendance/manual-checkin")
# async def manual_checkin_update(
#     data: ManualCheckinUpdate, # Naya Pydantic model banana hoga
#     current_user: User = Depends(get_current_user)
# ):
#     # 1. Role check (CEO/Manager only)
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Not authorized")
#
#     # 2. Find attendance record
#     existing = await db.attendance.find_one({
#         "user_id": data.user_id,
#         "date": data.date
#     })
#
#     if not existing:
#         raise HTTPException(status_code=404, detail="Attendance record not found for this date")
#
#     sessions = existing.get("sessions", []) or []
#
#     if not sessions:
#         raise HTTPException(status_code=400, detail="No sessions found to update")
#
#     # 3. Parse New Check-in Time
#     try:
#         new_checkin_dt = datetime.fromisoformat(
#             data.new_checkin_time.replace("Z", "+00:00")
#         )
#     except Exception:
#         raise HTTPException(status_code=400, detail="Invalid datetime format")
#
#     # 4. Update the FIRST session's check_in
#     # Hamesha index 0 wala session update hoga
#     sessions[0]["check_in"] = new_checkin_dt.isoformat()
#
#     # 5. Recalculate total hours (Zaroori hai kyunki check-in change hua hai)
#     # Note: Agar session[0] ka check_out ho chuka hai, tabhi recalculate sahi kaam karega
#     updated_record = {**existing, "sessions": sessions}
#     total_hours = _calculate_attendance_total_hours(updated_record, None)
#
#     # 6. Update DB
#     await db.attendance.update_one(
#         {"_id": existing["_id"]},
#         {
#             "$set": {
#                 "check_in": new_checkin_dt.isoformat(), # Main record ka check_in
#                 "total_hours": total_hours,
#                 "sessions": sessions,
#                 "manual_adjustment_reason": data.reason ,
#                 "status": "present"
#             }
#         }
#     )
#
#     # 7. NOTIFICATION LOGIC
#     new_notification = {
#         "id": str(uuid.uuid4()),
#         "user_id": data.user_id,
#         "sender_id": str(current_user.id),
#         "sender_name": current_user.name,
#         "notification_type": "attendance_update",
#         "message": f"Your check-in time for {data.date} has been manually updated by {current_user.name}.",
#         "reference_id": str(existing["_id"]),
#         "created_at": datetime.now(timezone.utc).isoformat(),
#         "is_read": False
#     }
#     await db.notifications.insert_one(new_notification)
#
#     return {
#         "message": "First check-in updated successfully",
#         "total_hours": total_hours,
#         "checkin_time_utc": new_checkin_dt.isoformat()
#     }
#
#
# @api_router.get("/attendance/ceo/summary")
# async def get_ceo_attendance_monthly_summary(
#     user_id: str,
#     month: str,  # YYYY-MM
#     current_user: User = Depends(get_current_user)
# ):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Access denied")
#
#     try:
#         parts = month.split('-')
#         if len(parts) != 2:
#             raise ValueError("Invalid month format")
#         year = int(parts[0])
#         month_num = int(parts[1])
#         if month_num < 1 or month_num > 12:
#             raise ValueError("Invalid month")
#     except Exception:
#         raise HTTPException(status_code=400, detail="Invalid month. Expected YYYY-MM")
#
#     docs = await db.attendance.find(
#         {"user_id": user_id, "date": {"$regex": f"^{month}"}},
#         {"_id": 0}
#     ).to_list(1000)
#     docs_by_date = {d.get('date'): d for d in docs if d.get('date')}
#
#     now_utc = datetime.now(timezone.utc)
#     today_ist = _ist_date_str(now_utc)
#     dim = _days_in_month(year, month_num)
#
#     days_out: List[Dict[str, Any]] = []
#     month_total_hours = 0.0
#
#     for day in range(1, dim + 1):
#         date_str = f"{year}-{month_num:02d}-{day:02d}"
#         doc = docs_by_date.get(date_str)
#
#         if not doc:
#             days_out.append({
#                 "date": date_str,
#                 "status": "absent",
#                 "sessions": [],
#                 "total_hours": 0.0,
#                 "check_in": None,
#                 "check_out": None
#             })
#             continue
#
#         sessions = doc.get('sessions', []) or []
#         if not sessions and doc.get('check_in'):
#             sessions = [{"check_in": doc.get('check_in'), "check_out": doc.get('check_out')}]
#
#         safe_sessions: List[Dict[str, Any]] = []
#         total_hours = 0.0
#         for sess in sessions:
#             start = _parse_dt(sess.get('check_in'))
#             end = _parse_dt(sess.get('check_out'))
#             if start and start.tzinfo is None:
#                 start = start.replace(tzinfo=timezone.utc)
#             if end and end.tzinfo is None:
#                 end = end.replace(tzinfo=timezone.utc)
#
#             if start and end:
#                 total_hours += (end - start).total_seconds() / 3600
#             elif start and (date_str == today_ist):
#                 total_hours += (now_utc - start).total_seconds() / 3600
#
#             safe_sessions.append({
#                 "check_in": sess.get('check_in'),
#                 "check_out": sess.get('check_out')
#             })
#
#         total_hours = max(0.0, float(total_hours))
#         month_total_hours += total_hours
#
#         check_in_val = doc.get('check_in')
#         check_out_val = doc.get('check_out')
#         if not check_in_val and safe_sessions:
#             check_in_val = safe_sessions[0].get('check_in')
#         if not check_out_val and safe_sessions:
#             last = safe_sessions[-1]
#             check_out_val = last.get('check_out')
#
#         days_out.append({
#             "date": date_str,
#             "status": doc.get('status') or ("present" if safe_sessions else "absent"),
#             "sessions": safe_sessions,
#             "total_hours": total_hours,
#             "check_in": check_in_val,
#             "check_out": check_out_val
#         })
#
#     user_doc = await db.users.find_one({"id": user_id}, {"_id": 0, "id": 1, "name": 1, "email": 1, "role": 1})
#     if not user_doc:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     return {
#         "user": user_doc,
#         "month": month,
#         "month_total_hours": round(month_total_hours, 6),
#         "days": days_out
#     }
#
# # ============== USER ACTIVITY DASHBOARD (CEO) ==============
#
# @api_router.get("/users/activity/summary")
# async def get_user_activity_summary(current_user: User = Depends(get_current_user)):
#     """Get all users with their today's activity summary (CEO only)"""
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Access denied")
#
#     # Get all active users
#     users = await db.users.find({"is_active": True}, {"_id": 0}).to_list(1000)
#
#     today = datetime.now(timezone.utc).date().isoformat()
#
#     user_summaries = []
#     for user_doc in users:
#         # Get today's attendance
#         attendance = await db.attendance.find_one({
#             "user_id": user_doc['id'],
#             "date": today
#         }, {"_id": 0})
#
#         # Get today's timer logs
#         timelogs = await db.timelogs.find({
#             "user_id": user_doc['id'],
#             "start_time": {"$regex": f"^{today}"}
#         }, {"_id": 0}).to_list(1000)
#
#         total_hours = sum(log.get('duration', 0.0) for log in timelogs if log.get('duration'))
#
#         user_summaries.append({
#             "user_id": user_doc['id'],
#             "name": user_doc['name'],
#             "email": user_doc['email'],
#             "role": user_doc['role'],
#             "department": user_doc.get('department'),
#             "is_checked_in": attendance is not None,
#             "check_in_time": attendance.get('check_in') if attendance else None,
#             "check_out_time": attendance.get('check_out') if attendance else None,
#             "total_hours_today": round(total_hours, 2),
#             "active_tasks": len([log for log in timelogs if log.get('status') == 'running'])
#         })
#
#     return user_summaries
#
# @api_router.get("/users/{user_id}/activity")
# async def get_user_activity_detail(
#     user_id: str,
#     date: Optional[str] = None,
#     current_user: User = Depends(get_current_user)
# ):
#     """Get detailed activity for a specific user on a specific date (CEO only)"""
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Access denied")
#
#     # Get user info
#     user_doc = await db.users.find_one({"id": user_id}, {"_id": 0})
#     if not user_doc:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     # Default to today if no date provided
#     target_date = date if date else datetime.now(timezone.utc).date().isoformat()
#
#     # Get attendance for the date
#     attendance = await db.attendance.find_one({
#         "user_id": user_id,
#         "date": target_date
#     }, {"_id": 0})
#
#     # Get all timelogs for the date
#     timelogs = await db.timelogs.find({
#         "user_id": user_id,
#         "start_time": {"$regex": f"^{target_date}"}
#     }, {"_id": 0}).sort("start_time", -1).to_list(1000)
#
#     # Enrich timelogs with task/project/module names
#     enriched_logs = []
#     for log in timelogs:
#         task_name = "Unknown Task"
#         project_name = None
#         module_name = None
#
#         if log.get('task_id'):
#             task = await db.tasks.find_one({"id": log['task_id']}, {"_id": 0})
#             if task:
#                 task_name = task.get('title', task.get('name', 'Unknown Task'))
#
#                 if task.get('project_id'):
#                     project = await db.projects.find_one({"id": task['project_id']}, {"_id": 0})
#                     if project:
#                         project_name = project['name']
#
#                 if task.get('module_id'):
#                     module = await db.modules.find_one({"id": task['module_id']}, {"_id": 0})
#                     if module:
#                         module_name = module['name']
#
#         # Remove pending/approval related fields - all timers are automatically approved
#         clean_log = {k: v for k, v in log.items() if k not in [
#             'approval_status', 'pending_duration', 'approved_duration', 
#             'approved_by', 'approved_at', 'rejection_reason'
#         ]}
#
#         enriched_logs.append({
#             **clean_log,
#             "task_name": task_name,
#             "project_name": project_name,
#             "module_name": module_name
#         })
#
#     # Calculate total hours
#     total_hours = sum(log.get('duration', 0.0) for log in timelogs if log.get('duration'))
#
#     # Calculate total hours using CENTRALIZED calculation
#     total_hours_calculated = 0.0
#     for log in timelogs:
#         duration = calculate_timer_duration(log)
#         total_hours_calculated += duration
#
#     return {
#         "user": {
#             "id": user_doc['id'],
#             "name": user_doc['name'],
#             "email": user_doc['email'],
#             "role": user_doc['role'],
#             "department": user_doc.get('department')
#         },
#         "date": target_date,
#         "attendance": {
#             "check_in": attendance.get('check_in') if attendance else None,
#             "check_out": attendance.get('check_out') if attendance else None,
#             "total_hours": attendance.get('total_hours', 0) if attendance else 0,
#             "status": "Present" if attendance else "Absent"
#         },
#         "timer_summary": {
#             "total_hours": round(total_hours_calculated, 2),
#             "entries_count": len(timelogs)
#         },
#         "time_entries": enriched_logs
#     }
#
# @api_router.put("/users/{user_id}/stop-timer")
# async def stop_user_timer_by_ceo(
#     user_id: str,
#     current_user: User = Depends(get_current_user)
# ):
#     """CEO endpoint to stop any user's active timer"""
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can stop other users' timers")
#
#     # Get the target user info
#     target_user = await db.users.find_one({"id": user_id}, {"_id": 0})
#     if not target_user:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     # Find the user's active timer
#     active_timer = await db.timelogs.find_one(
#         {"user_id": user_id, "status": "running"},
#         {"_id": 0}
#     )
#
#     if not active_timer:
#         raise HTTPException(status_code=404, detail="No active timer found for this user")
#
#     # Calculate duration
#     start_time = datetime.fromisoformat(active_timer['start_time']) if isinstance(active_timer['start_time'], str) else active_timer['start_time']
#     duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#
#     # Update the timelog - directly add all duration to consumed hours
#     await db.timelogs.update_one(
#         {"id": active_timer['id']},
#         {"$set": {
#             "status": "stopped",
#             "duration": duration,
#             "end_time": datetime.now(timezone.utc).isoformat()
#         }}
#     )
#
#     # Update task actual hours if applicable
#     if active_timer.get('task_id'):
#         await db.tasks.update_one(
#             {"id": active_timer['task_id']},
#             {"$inc": {"actual_hours": duration}}
#         )
#
#     # Update module hours - add directly to consumed_hours
#     if active_timer.get('module_id'):
#         await db.modules.update_one(
#             {"id": active_timer['module_id']},
#             {"$inc": {"consumed_hours": duration}}
#         )
#
#     # Send notification to the user that their timer was stopped by CEO
#     notification = {
#         "id": str(uuid.uuid4()),
#         "user_id": user_id,
#         "sender_id": current_user.id,
#         "sender_name": current_user.name,
#         "notification_type": "timer_stopped",
#         "message": f"Your timer was stopped by {current_user.name} (CEO). Duration: {duration:.2f} hours. Please start a new timer to continue tracking your work.",
#         "reference_id": active_timer['id'],
#         "is_read": False,
#         "created_at": datetime.now(timezone.utc).isoformat()
#     }
#     await db.notifications.insert_one(notification)
#
#     # Send real-time notification via WebSocket
#     try:
#         notification_clean = clean_for_websocket(notification)
#         await manager.send_personal_message({
#             "type": "notification",
#             "data": notification_clean
#         }, user_id)
#
#         # Also send timer_stopped event to refresh the user's UI
#         await manager.send_personal_message({
#             "type": "timer_stopped_by_ceo",
#             "message": f"Your timer was stopped by {current_user.name}",
#             "duration": round(duration, 2)
#         }, user_id)
#     except Exception as e:
#         logger.error(f"Failed to send WebSocket notification: {e}")
#
#     logger.info(f"CEO {current_user.name} stopped timer for user {target_user.get('name')} - Duration: {duration:.2f}h")
#
#     return {
#         "message": f"Timer stopped for {target_user.get('name')}",
#         "duration": round(duration, 2)
#     }
#
# # ============== CHAT STREAMS ==============
#
# @api_router.post("/chat/streams", response_model=ChatStream)
# async def create_stream(stream_data: dict, current_user: User = Depends(get_current_user)):
#     stream = ChatStream(**stream_data, created_by=current_user.id)
#     if current_user.id not in stream.members:
#         stream.members.append(current_user.id)
#
#     doc = stream.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.chat_streams.insert_one(doc)
#     return stream
#
# @api_router.get("/chat/streams", response_model=List[ChatStream])
# async def get_streams(current_user: User = Depends(get_current_user)):
#     if current_user.role == UserRole.CEO:
#         streams = await db.chat_streams.find({}, {"_id": 0}).to_list(1000)
#     else:
#         streams = await db.chat_streams.find({"members": current_user.id}, {"_id": 0}).to_list(1000)
#
#     for stream in streams:
#         if isinstance(stream.get('created_at'), str):
#             stream['created_at'] = datetime.fromisoformat(stream['created_at'])
#     return streams
#
# # ============== CHAT MESSAGES ==============
#
# @api_router.post("/chat/messages", response_model=ChatMessage)
# async def send_message(
#     stream_id: str = Form(...),
#     topic: str = Form(...),
#     message_text: str = Form(""),  # Allow empty string for file-only messages
#     mentions: str = Form("[]"),
#     reply_to: Optional[str] = Form(None),
#     forwarded_from: Optional[str] = Form(None),
#     files: List[UploadFile] = File([]),  # Changed to accept multiple files
#     current_user: User = Depends(get_current_user)
# ):
#     # Validate: require either message_text or files
#     if not message_text and (not files or len(files) == 0):
#         raise HTTPException(status_code=422, detail="Either message_text or files must be provided")
#
#     attachments = []
#
#     # Handle multiple files
#     if files and len(files) > 0:
#         logger.info(f"Processing {len(files)} file(s) upload")
#
#         # Use relative path for uploads (Windows compatible)
#         upload_dir = Path(__file__).parent / "uploads" / "chat_files"
#         upload_dir.mkdir(parents=True, exist_ok=True)
#
#         for file in files:
#             # Keep original filename for chat files
#             original_filename = file.filename
#             file_ext = original_filename.split('.')[-1] if '.' in original_filename else ''
#
#             # Generate unique filename with original name preserved
#             unique_filename = f"{uuid.uuid4()}-{original_filename}"
#             file_path = upload_dir / unique_filename
#
#             # Write file
#             async with aiofiles.open(str(file_path), 'wb') as f:
#                 content = await file.read()
#                 await f.write(content)
#
#             # Store both unique filename (for server) and display name (for frontend)
#             attachments.append({
#                 "filename": unique_filename,
#                 "original_name": original_filename
#             })
#
#             logger.info(f"  ✅ Saved file: {original_filename} as {unique_filename}")
#
#     # Handle reply_to - fetch original message preview
#     reply_to_text = None
#     reply_to_sender = None
#     if reply_to:
#         original_msg = await db.chat_messages.find_one({"id": reply_to}, {"_id": 0})
#         if original_msg:
#             reply_to_text = original_msg.get('message_text', '')[:100]  # First 100 chars
#             reply_to_sender = original_msg.get('sender_name', 'Unknown')
#
#     message = ChatMessage(
#         stream_id=stream_id,
#         topic=topic,
#         sender_id=current_user.id,
#         sender_name=current_user.name,
#         message_text=message_text,
#         attachments=attachments,
#         mentions=json.loads(mentions),
#         reply_to=reply_to,
#         reply_to_text=reply_to_text,
#         reply_to_sender=reply_to_sender,
#         forwarded_from=forwarded_from,
#         is_forwarded=bool(forwarded_from)
#     )
#
#     doc = message.model_dump()
#     doc['timestamp'] = doc['timestamp'].isoformat()
#     await db.chat_messages.insert_one(doc)
#
#     # Get stream info for notifications
#     stream = await db.chat_streams.find_one({"id": stream_id}, {"_id": 0})
#
#     # Send notifications to stream members except sender
#     if stream:
#         for member_id in stream.get('members', []):
#             if member_id != current_user.id:
#                 notification = Notification(
#                     user_id=member_id,
#                     sender_id=current_user.id,
#                     sender_name=current_user.name,
#                     notification_type="stream_message",
#                     message=f"{current_user.name} in #{stream['name']}: {message_text[:50]}",
#                     reference_id=stream_id
#                 )
#                 notif_doc = notification.model_dump()
#                 notif_doc['created_at'] = notif_doc['created_at'].isoformat()
#                 await db.notifications.insert_one(notif_doc)
#
#                 # Send WebSocket notification (clean ObjectId)
#                 notif_for_ws = notification.model_dump(mode='json')
#                 if 'created_at' in notif_for_ws and isinstance(notif_for_ws['created_at'], datetime):
#                     notif_for_ws['created_at'] = notif_for_ws['created_at'].isoformat()
#
#                 notif_for_ws = clean_for_websocket(notif_for_ws)
#                 await manager.send_personal_message({
#                     "type": "notification",
#                     "data": notif_for_ws
#                 }, member_id)
#
#     # Broadcast stream message to all stream members for real-time chat update
#     if stream:
#         msg_for_ws = message.model_dump(mode='json')
#         if 'timestamp' in msg_for_ws and isinstance(msg_for_ws['timestamp'], datetime):
#             msg_for_ws['timestamp'] = msg_for_ws['timestamp'].isoformat()
#
#         for member_id in stream.get('members', []):
#             await manager.send_personal_message({
#                 "type": "stream_message",
#                 "message": msg_for_ws
#             }, member_id)
#
#     return message
#
# @api_router.get("/chat/messages", response_model=List[ChatMessage])
# async def get_messages(stream_id: str, topic: Optional[str] = None, current_user: User = Depends(get_current_user)):
#     query = {"stream_id": stream_id, "is_deleted": False}
#     if topic:
#         query["topic"] = topic
#
#     messages = await db.chat_messages.find(query, {"_id": 0}).sort("timestamp", 1).to_list(1000)
#     for msg in messages:
#         if isinstance(msg.get('timestamp'), str):
#             msg['timestamp'] = datetime.fromisoformat(msg['timestamp'])
#         if msg.get('edited_at') and isinstance(msg['edited_at'], str):
#             msg['edited_at'] = datetime.fromisoformat(msg['edited_at'])
#     # Auto-mark messages as read by current user
#     unread_messages = [msg['id'] for msg in messages if current_user.id not in msg.get('read_by', [])]
#     if unread_messages:
#         await db.chat_messages.update_many(
#             {"id": {"$in": unread_messages}},
#             {"$addToSet": {"read_by": current_user.id}}
#         )
#         # Update messages in memory
#         for msg in messages:
#             if msg['id'] in unread_messages:
#                 if 'read_by' not in msg:
#                     msg['read_by'] = []
#                 if current_user.id not in msg['read_by']:
#                     msg['read_by'].append(current_user.id)
#
#     return messages
#
# @api_router.post("/chat/messages/{message_id}/mark-read")
# async def mark_message_read(message_id: str, current_user: User = Depends(get_current_user)):
#     """Mark a specific message as read by current user"""
#     result = await db.chat_messages.update_one(
#         {"id": message_id},
#         {"$addToSet": {"read_by": current_user.id}}
#     )
#
#     if result.modified_count > 0:
#         # Send WebSocket notification to sender about read status
#         message = await db.chat_messages.find_one({"id": message_id}, {"_id": 0})
#         if message:
#             await manager.send_personal_message({
#                 "type": "message_read",
#                 "message_id": message_id,
#                 "read_by_id": current_user.id,
#                 "read_by_name": current_user.name
#             }, message['sender_id'])
#
#     return {"message": "Message marked as read"}
#
# @api_router.post("/chat/messages/{message_id}/forward")
# async def forward_message(
#     message_id: str,
#     target_stream_id: str = Form(...),
#     target_topic: str = Form(...),
#     current_user: User = Depends(get_current_user)
# ):
#     """Forward a message to another stream/topic"""
#     # Get original message
#     original_msg = await db.chat_messages.find_one({"id": message_id}, {"_id": 0})
#     if not original_msg:
#         raise HTTPException(status_code=404, detail="Message not found")
#
#     # Create forwarded message
#     forwarded_msg = ChatMessage(
#         stream_id=target_stream_id,
#         topic=target_topic,
#         sender_id=current_user.id,
#         sender_name=current_user.name,
#         message_text=original_msg['message_text'],
#         attachments=original_msg.get('attachments', []),
#         forwarded_from=message_id,
#         is_forwarded=True
#     )
#
#     doc = forwarded_msg.model_dump()
#     doc['timestamp'] = doc['timestamp'].isoformat()
#     await db.chat_messages.insert_one(doc)
#
#     # Send WebSocket update
#     msg_for_ws = clean_for_websocket(doc)
#     stream = await db.chat_streams.find_one({"id": target_stream_id}, {"_id": 0})
#     if stream:
#         for member_id in stream.get('members', []):
#             await manager.send_personal_message({
#                 "type": "chat_message",
#                 "message": msg_for_ws
#             }, member_id)
#
#     return forwarded_msg
#
# @api_router.post("/chat/messages/{message_id}/forward-to-dm")
# async def forward_group_message_to_dm(
#     message_id: str,
#     target_user_id: str = Form(...),
#     current_user: User = Depends(get_current_user)
# ):
#     """Forward a group message to a direct message"""
#     # Get original message
#     original_msg = await db.chat_messages.find_one({"id": message_id}, {"_id": 0})
#     if not original_msg:
#         raise HTTPException(status_code=404, detail="Message not found")
#
#     # Check if target user exists
#     target_user = await db.users.find_one({"id": target_user_id}, {"_id": 0})
#     if not target_user:
#         raise HTTPException(status_code=404, detail="Target user not found")
#
#     # Create direct message
#     dm = DirectMessage(
#         sender_id=current_user.id,
#         sender_name=current_user.name,
#         receiver_id=target_user_id,
#         receiver_name=target_user['name'],
#         message_text=original_msg.get('message_text', ''),
#         attachments=original_msg.get('attachments', []),
#         forwarded_from=message_id,
#         is_forwarded=True
#     )
#
#     doc = dm.model_dump()
#     doc['timestamp'] = doc['timestamp'].isoformat()
#     await db.direct_messages.insert_one(doc)
#
#     # Send WebSocket update to both sender and receiver
#     msg_for_ws = clean_for_websocket(doc)
#     await manager.send_personal_message({
#         "type": "direct_message",
#         "message": msg_for_ws
#     }, current_user.id)
#     await manager.send_personal_message({
#         "type": "direct_message",
#         "message": msg_for_ws
#     }, target_user_id)
#
#     return dm
#
# @api_router.get("/chat/messages/{stream_id}/topics")
# async def get_topics(stream_id: str, current_user: User = Depends(get_current_user)):
#     pipeline = [
#         {"$match": {"stream_id": stream_id, "is_deleted": False}},
#         {"$group": {"_id": "$topic", "last_message": {"$max": "$timestamp"}, "count": {"$sum": 1}}},
#         {"$sort": {"last_message": -1}}
#     ]
#     topics = await db.chat_messages.aggregate(pipeline).to_list(100)
#     return topics
#
# @api_router.put("/chat/messages/{message_id}/react")
# async def react_to_message(message_id: str, reaction: dict, current_user: User = Depends(get_current_user)):
#     """Toggle emoji reaction to a group message (add if not exists, remove if exists)"""
#     message = await db.chat_messages.find_one({"id": message_id}, {"_id": 0})
#     if not message:
#         raise HTTPException(status_code=404, detail="Message not found")
#
#     reactions = message.get('reactions', [])
#     emoji = reaction.get('emoji')
#
#     # Check if user already reacted with this emoji
#     existing_reaction_index = None
#     for idx, r in enumerate(reactions):
#         if r.get('user_id') == current_user.id and r.get('emoji') == emoji:
#             existing_reaction_index = idx
#             break
#
#     if existing_reaction_index is not None:
#         # Remove reaction (unreact)
#         reactions.pop(existing_reaction_index)
#         action = "removed"
#     else:
#         # Add reaction
#         reactions.append({
#             "emoji": emoji,
#             "user_id": current_user.id,
#             "user_name": current_user.name
#         })
#         action = "added"
#
#     await db.chat_messages.update_one({"id": message_id}, {"$set": {"reactions": reactions}})
#     return {"message": f"Reaction {action}", "action": action, "reactions": reactions}
#
# @api_router.get("/chat/files/{filename}")
# async def get_chat_file(filename: str):
#     from fastapi.responses import FileResponse
#     import re
#     # Use relative path for Windows compatibility
#     file_path = Path(__file__).parent / "uploads" / "chat_files" / filename
#     if not file_path.exists():
#         raise HTTPException(status_code=404, detail="File not found")
#
#     # Extract original filename from UUID-filename format
#     # Format: "xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx-originalname.ext" → "originalname.ext"
#     # UUID pattern: 8 hex digits, then 4 groups of (hyphen + 4 or 12 hex digits)
#     original_name = filename
#     uuid_pattern = r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-(.+)$'
#     match = re.match(uuid_pattern, filename, re.IGNORECASE)
#     if match:
#         original_name = match.group(1)  # Get everything after the UUID and hyphen
#
#     # Return file with original filename for download
#     # Set explicit Content-Disposition header to ensure browser uses original filename
#     from fastapi import Response
#     headers = {
#         'Content-Disposition': f'attachment; filename="{original_name}"'
#     }
#     return FileResponse(
#         str(file_path),
#         filename=original_name,  # This sets the download filename
#         media_type='application/octet-stream',
#         headers=headers
#     )
#
# # ============== DASHBOARD STATS ==============
#
# @api_router.get("/dashboard/stats")
# async def get_dashboard_stats(current_user: User = Depends(get_current_user)):
#     stats = {}
#
#     if current_user.role == UserRole.CEO:
#         # CEO dashboard - unchanged
#         stats['total_users'] = await db.users.count_documents({})
#         stats['total_projects'] = await db.projects.count_documents({})
#         stats['active_projects'] = await db.projects.count_documents({"status": "active"})
#         stats['total_modules'] = await db.modules.count_documents({})
#
#         # Time logged today
#         today = datetime.now(timezone.utc).date()
#         timelogs_today = await db.timelogs.find({
#             "user_id": current_user.id,
#             "created_at": {"$regex": f"^{today.isoformat()}"}
#         }, {"_id": 0}).to_list(100)
#
#         hours_today = 0
#         for log in timelogs_today:
#             if log.get('status') == 'running' and log.get('start_time'):
#                 start_time = datetime.fromisoformat(log['start_time']) if isinstance(log['start_time'], str) else log['start_time']
#                 if not start_time.tzinfo:
#                     start_time = start_time.replace(tzinfo=timezone.utc)
#                 current_duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#                 hours_today += current_duration
#             else:
#                 hours_today += log.get('duration', 0)
#
#         stats['hours_today'] = round(hours_today, 2)
#     elif current_user.role == UserRole.MANAGER:
#         stats['total_projects'] = await db.projects.count_documents({})
#         stats['active_projects'] = await db.projects.count_documents({"status": "active"})
#         stats['team_members'] = await db.users.count_documents({"role": {"$in": [UserRole.DEVELOPER, UserRole.DESIGNER]}})
#
#         # Time logged today
#         today = datetime.now(timezone.utc).date()
#         timelogs_today = await db.timelogs.find({
#             "user_id": current_user.id,
#             "created_at": {"$regex": f"^{today.isoformat()}"}
#         }, {"_id": 0}).to_list(100)
#
#         hours_today = 0
#         for log in timelogs_today:
#             if log.get('status') == 'running' and log.get('start_time'):
#                 start_time = datetime.fromisoformat(log['start_time']) if isinstance(log['start_time'], str) else log['start_time']
#                 if not start_time.tzinfo:
#                     start_time = start_time.replace(tzinfo=timezone.utc)
#                 current_duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#                 hours_today += current_duration
#             else:
#                 hours_today += log.get('duration', 0)
#
#         stats['hours_today'] = round(hours_today, 2)
#     else:
#         stats['assigned_tasks'] = await db.tasks.count_documents({"assigned_to": current_user.id})
#         stats['pending_tasks'] = await db.tasks.count_documents({"assigned_to": current_user.id, "status": "pending"})
#         stats['completed_tasks'] = await db.tasks.count_documents({"assigned_to": current_user.id, "status": "completed"})
#
#         # Time logged today
#         today = datetime.now(timezone.utc).date()
#         timelogs_today = await db.timelogs.find({
#             "user_id": current_user.id,
#             "created_at": {"$regex": f"^{today.isoformat()}"}
#         }, {"_id": 0}).to_list(100)
#
#         hours_today = 0
#         for log in timelogs_today:
#             if log.get('status') == 'running' and log.get('start_time'):
#                 start_time = datetime.fromisoformat(log['start_time']) if isinstance(log['start_time'], str) else log['start_time']
#                 if not start_time.tzinfo:
#                     start_time = start_time.replace(tzinfo=timezone.utc)
#                 current_duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#                 hours_today += current_duration
#             else:
#                 hours_today += log.get('duration', 0)
#
#         stats['hours_today'] = round(hours_today, 2)
#
#     return stats
#
# @api_router.get("/timelogs/debug/today")
# async def debug_today_timelogs(current_user: User = Depends(get_current_user)):
#     """Debug endpoint to check all timer entries for today"""
#     today = datetime.now(timezone.utc).date()
#     start_of_day = datetime.combine(today, datetime.min.time()).replace(tzinfo=timezone.utc)
#     end_of_day = datetime.combine(today, datetime.max.time()).replace(tzinfo=timezone.utc)
#
#     all_timelogs = await db.timelogs.find({
#         "user_id": current_user.id,
#         "start_time": {
#             "$gte": start_of_day.isoformat(),
#             "$lte": end_of_day.isoformat()
#         }
#     }, {"_id": 0}).to_list(1000)
#
#     debug_info = {
#         "date": today.isoformat(),
#         "total_entries": len(all_timelogs),
#         "entries": []
#     }
#
#     total_from_stopped = 0
#     total_from_running = 0
#
#     for log in all_timelogs:
#         entry_info = {
#             "id": log['id'],
#             "status": log['status'],
#             "start_time": log['start_time'],
#             "end_time": log.get('end_time'),
#             "duration": log.get('duration', 0),
#             "approved_duration": log.get('approved_duration', 0),
#             "pending_duration": log.get('pending_duration', 0),
#             "approval_status": log.get('approval_status', 'pending')
#         }
#
#         if log['status'] == 'running':
#             start_time = datetime.fromisoformat(log['start_time']) if isinstance(log['start_time'], str) else log['start_time']
#             current_dur = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#             entry_info['calculated_running_duration'] = round(current_dur, 2)
#             total_from_running += current_dur
#         else:
#             if 'approved_duration' in log:
#                 total_from_stopped += log.get('approved_duration', 0)
#             else:
#                 if log.get('approval_status') == 'approved':
#                     total_from_stopped += log.get('duration', 0)
#
#         debug_info['entries'].append(entry_info)
#
#     debug_info['total_from_stopped_timers'] = round(total_from_stopped, 2)
#     debug_info['total_from_running_timer'] = round(total_from_running, 2)
#     debug_info['grand_total'] = round(total_from_stopped + total_from_running, 2)
#
#     return debug_info
#
# @api_router.get("/dashboard/work-hours")
# async def get_work_hours_dashboard(current_user: User = Depends(get_current_user)):
#     """Get work hours dashboard data (required, completed, remaining, overtime, monthly chart, calendar)"""
#     from calendar import monthrange
#
#     now = datetime.now(timezone.utc)
#     year = now.year
#     month = now.month
#     month_str = f"{year}-{month:02d}"
#
#     # Get working days (excluding Sundays and holidays)
#     _, num_days = monthrange(year, month)
#
#     # Get calendar events for this month
#     start_date = f"{year}-{month:02d}-01"
#     end_date = f"{year}-{month:02d}-{num_days:02d}"
#
#     events = await db.calendar_events.find({
#         'date': {'$gte': start_date, '$lte': end_date}
#     }, {"_id": 0}).to_list(length=None)
#
#     event_dates = {event['date']: event for event in events}
#
#     # Calculate working days and identify Sundays/holidays
#     working_days = 0
#     weekends = []
#     holidays = []
#     daily_required = {}  # day -> required hours (9 if working day, 0 otherwise)
#
#     for day in range(1, num_days + 1):
#         date_obj = datetime(year, month, day)
#         date_str = f"{year}-{month:02d}-{day:02d}"
#         weekday = date_obj.weekday()
#
#         if weekday == 6:  # Sunday
#             weekends.append(date_str)
#             daily_required[day] = 0
#         elif date_str in event_dates:
#             event = event_dates[date_str]
#             if event.get('event_type') in ['holiday', 'vacation']:
#                 holidays.append(date_str)
#                 daily_required[day] = 0
#             else:
#                 working_days += 1
#                 daily_required[day] = 9
#         else:
#             working_days += 1
#             daily_required[day] = 9
#
#     # Get all timelogs for this month - use start_time to find logs in this month
#     start_of_month = datetime(year, month, 1).replace(tzinfo=timezone.utc)
#     end_of_month = datetime(year, month, num_days, 23, 59, 59).replace(tzinfo=timezone.utc)
#
#     all_timelogs = await db.timelogs.find({
#         "user_id": current_user.id,
#         "start_time": {
#             "$gte": start_of_month.isoformat(),
#             "$lte": end_of_month.isoformat()
#         }
#     }, {"_id": 0}).to_list(1000)
#
#     # Calculate daily hours logged using CENTRALIZED calculation
#     daily_logged = {}  # day -> logged hours
#     for day in range(1, num_days + 1):
#         daily_logged[day] = 0
#
#     total_logged = 0
#
#     logger.info(f"Processing {len(all_timelogs)} timelogs for month {month} using CENTRALIZED calculation")
#
#     # Process all timelogs using CENTRALIZED calculation function
#     for log in all_timelogs:
#         if log.get('start_time'):
#             start_time = datetime.fromisoformat(log['start_time']) if isinstance(log['start_time'], str) else log['start_time']
#             if not start_time.tzinfo:
#                 start_time = start_time.replace(tzinfo=timezone.utc)
#
#             # Only process if it's in the correct month
#             if start_time.year == year and start_time.month == month:
#                 day = start_time.day
#
#                 # Use CENTRALIZED calculation function (same as daily-summary)
#                 duration = calculate_timer_duration(log)
#
#                 logger.info(f"  Day {day} - Timer {log['id'][:8]}: status={log.get('status')}, duration={duration:.2f}h")
#
#                 if day in daily_logged:
#                     daily_logged[day] += duration
#                     total_logged += duration
#             else:
#                 logger.warning(f"  Skipping timer {log['id'][:8]} - wrong month/year: {start_time.year}-{start_time.month} (expected {year}-{month})")
#
#     # Build calendar data FIRST - Use EXACT same calculation as daily-summary for perfect consistency
#     # This ensures calendar hours match timer summary hours exactly (no rounding differences)
#     calendar_data = {}
#     for day in range(1, num_days + 1):
#         date_str = f"{year}-{month:02d}-{day:02d}"
#         date_obj = datetime(year, month, day)
#
#         if date_str in weekends:
#             calendar_data[day] = {"type": "sunday", "hours": 0}
#         elif date_str in holidays:
#             calendar_data[day] = {"type": "holiday", "hours": 0, "event": event_dates.get(date_str, {}).get('name', 'Holiday')}
#         else:
#             # CRITICAL: Use EXACT same query and calculation as daily-summary endpoint
#             # This ensures calendar hours = timer summary hours (perfect match)
#             target_date = datetime(year, month, day).date()
#             day_timelogs = await get_daily_timelogs_for_date(current_user.id, target_date, db)
#             logged = calculate_total_hours_for_day(day_timelogs)
#
#             # Store EXACT value (no rounding) in daily_logged for accurate total calculation
#             daily_logged[day] = logged
#
#             # Use same rounding as daily-summary (2 decimal places) for display only
#             calendar_data[day] = {"type": "worked" if logged > 0 else "regular", "hours": round(logged, 2)}
#
#     # Calculate summary AFTER calendar data is built - Use EXACT values (not rounded) for total
#     # This ensures total matches exactly when you add up individual calendar day times
#     # Use daily_logged (exact values) instead of calendar_data (rounded values) for accurate sum
#     total_from_calendar = 0.0
#     for day in range(1, num_days + 1):
#         # Use EXACT value from daily_logged (before rounding) for accurate total
#         # This ensures sum of individual calendar times = completed hours total
#         day_hours = daily_logged.get(day, 0)
#         total_from_calendar += day_hours
#
#     required_hours = working_days * 9
#     completed_hours = round(total_from_calendar, 2)  # Use calendar total for perfect match
#     remaining_hours = max(0, required_hours - completed_hours)
#     overtime_hours = max(0, completed_hours - required_hours)
#     completion_percentage = (completed_hours / required_hours * 100) if required_hours > 0 else 0
#
#     # Debug log for today
#     today_day = datetime.now(timezone.utc).day
#     today_date = datetime.now(timezone.utc).date()
#     if today_date.month == month and today_date.year == year:
#         today_timelogs = await get_daily_timelogs_for_date(current_user.id, today_date, db)
#         today_total = calculate_total_hours_for_day(today_timelogs)
#         logger.info(f"Work hours summary - Today (day {today_day}): calendar={calendar_data.get(today_day, {}).get('hours', 0):.2f}h, daily-summary={today_total:.2f}h, total={completed_hours:.2f}h")
#
#     # Build monthly chart data - Use calendar data for consistency
#     chart_data = []
#     for day in range(1, num_days + 1):
#         # Use calendar data which has exact same calculation as daily-summary
#         logged = calendar_data.get(day, {}).get('hours', 0)
#
#         chart_data.append({
#             "day": day,
#             "required": daily_required.get(day, 0),
#             "logged": round(logged, 2)  # Same rounding as calendar and daily-summary
#         })
#
#     return {
#         "summary": {
#             "required_hours": required_hours,
#             "working_days": working_days,
#             "completed_hours": completed_hours,
#             "completion_percentage": round(completion_percentage, 1),
#             "remaining_hours": round(remaining_hours, 2),
#             "overtime_hours": round(overtime_hours, 2)
#         },
#         "chart_data": chart_data,
#         "calendar_data": calendar_data,
#         "month": month,
#         "year": year,
#         "month_name": now.strftime("%B %Y")
#     }
#
# # ============== BUG REPORTING ==============
#
# @api_router.post("/bugs", response_model=Bug)
# async def create_bug(
#     project_id: str = Form(...),
#     title: str = Form(...),
#     description: str = Form(...),
#     severity: str = Form("medium"),
#     assigned_to: str = Form(None),
#     steps_to_reproduce: str = Form(None),
#     expected_behavior: str = Form(None),
#     actual_behavior: str = Form(None),
#     screenshots: List[UploadFile] = File([]),
#     current_user: User = Depends(get_current_user)
# ):
#     # Only QA testers can create bug reports
#     if current_user.role != UserRole.QA_TESTER:
#         raise HTTPException(status_code=403, detail="Only QA Testers can report bugs")
#
#     # Check if project exists
#     project = await db.projects.find_one({"id": project_id}, {"_id": 0})
#     if not project:
#         raise HTTPException(status_code=404, detail="Project not found")
#
#     # Validate assigned user if provided
#     if assigned_to:
#         assigned_user = await db.users.find_one({"id": assigned_to}, {"_id": 0})
#         if not assigned_user:
#             raise HTTPException(status_code=404, detail="Assigned user not found")
#
#     screenshot_files = []
#     for screenshot in screenshots:
#         if screenshot.filename:
#             file_ext = screenshot.filename.split('.')[-1]
#             filename = f"{uuid.uuid4()}.{file_ext}"
#             file_path = f"/app/backend/uploads/chat_files/{filename}"
#
#             async with aiofiles.open(file_path, 'wb') as f:
#                 content = await screenshot.read()
#                 await f.write(content)
#
#             screenshot_files.append(filename)
#
#     bug = Bug(
#         project_id=project_id,
#         title=title,
#         description=description,
#         severity=severity,
#         reported_by=current_user.id,
#         reporter_name=current_user.name,
#         assigned_to=assigned_to,
#         screenshots=screenshot_files,
#         steps_to_reproduce=steps_to_reproduce,
#         expected_behavior=expected_behavior,
#         actual_behavior=actual_behavior
#     )
#
#     doc = bug.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.bugs.insert_one(doc)
#
#     # Send notification to assigned user if provided
#     if assigned_to:
#         notification = {
#             "id": str(uuid.uuid4()),
#             "user_id": assigned_to,
#             "notification_type": "bug_assigned",
#             "title": "Bug Assigned to You",
#             "message": f"A new bug '{title}' has been assigned to you",
#             "reference_id": bug.id,
#             "is_read": False,
#             "created_at": datetime.now(timezone.utc).isoformat()
#         }
#         await db.notifications.insert_one(notification)
#
#         # Clean notification for WebSocket (remove _id added by MongoDB)
#         notification_clean = clean_for_websocket(notification)
#         await manager.send_personal_message({
#             "type": "notification",
#             "data": notification_clean
#         }, assigned_to)
#
#     return bug
#
# @api_router.get("/bugs", response_model=List[Bug])
# async def get_bugs(project_id: Optional[str] = None, current_user: User = Depends(get_current_user)):
#     """
#     Get bugs based on user role:
#     - CEO/Manager: See all bugs
#     - QA Tester: See all bugs (they report them)
#     - Developer/Designer/Others: Only see bugs assigned to them
#     """
#     # Base query with project filter if provided
#     query = {"project_id": project_id} if project_id else {}
#
#     # Filter based on role
#     if current_user.role in [UserRole.CEO, UserRole.MANAGER, 'qa_tester']:
#         # CEO, Manager, and QA Tester see all bugs
#         pass
#     else:
#         # Other users only see bugs assigned to them
#         query["assigned_to"] = current_user.id
#
#     bugs = await db.bugs.find(query, {"_id": 0}).sort("created_at", -1).to_list(1000)
#
#     # Add user information for assigned_to field
#     for bug in bugs:
#         if isinstance(bug.get('created_at'), str):
#             bug['created_at'] = datetime.fromisoformat(bug['created_at'])
#         if bug.get('resolved_at') and isinstance(bug['resolved_at'], str):
#             bug['resolved_at'] = datetime.fromisoformat(bug['resolved_at'])
#
#         # Get assigned user name if assigned
#         if bug.get('assigned_to'):
#             assigned_user = await db.users.find_one({"id": bug['assigned_to']}, {"_id": 0, "name": 1})
#             if assigned_user:
#                 bug['assigned_to_name'] = assigned_user.get('name')
#
#     return bugs
#
# @api_router.get("/bugs/{bug_id}", response_model=Bug)
# async def get_bug(bug_id: str, current_user: User = Depends(get_current_user)):
#     bug_doc = await db.bugs.find_one({"id": bug_id}, {"_id": 0})
#     if not bug_doc:
#         raise HTTPException(status_code=404, detail="Bug not found")
#
#     # Check access
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         project = await db.projects.find_one({"id": bug_doc['project_id']}, {"_id": 0})
#         if current_user.id not in project.get('team_members', []) and bug_doc['reported_by'] != current_user.id:
#             raise HTTPException(status_code=403, detail="Not authorized to view this bug")
#
#     if isinstance(bug_doc.get('created_at'), str):
#         bug_doc['created_at'] = datetime.fromisoformat(bug_doc['created_at'])
#     if bug_doc.get('resolved_at') and isinstance(bug_doc['resolved_at'], str):
#         bug_doc['resolved_at'] = datetime.fromisoformat(bug_doc['resolved_at'])
#     return Bug(**bug_doc)
#
# @api_router.put("/bugs/{bug_id}", response_model=Bug)
# async def update_bug(bug_id: str, updates: dict, current_user: User = Depends(get_current_user)):
#     bug_doc = await db.bugs.find_one({"id": bug_id}, {"_id": 0})
#     if not bug_doc:
#         raise HTTPException(status_code=404, detail="Bug not found")
#
#     # Check access: CEO/Managers can update any bug
#     # Assigned user can update status (solved/not solved)
#     # QA tester who reported can update
#     can_update = False
#     if current_user.role in [UserRole.CEO, UserRole.MANAGER]:
#         can_update = True
#     elif bug_doc.get('assigned_to') == current_user.id:
#         # Assigned user can only update status
#         if 'status' in updates:
#             can_update = True
#     elif bug_doc.get('reported_by') == current_user.id:
#         can_update = True
#
#     if not can_update:
#         raise HTTPException(status_code=403, detail="Not authorized to update this bug")
#
#     # If assigned user is updating status, validate the status values
#     if bug_doc.get('assigned_to') == current_user.id and 'status' in updates:
#         if updates['status'] not in ['resolved', 'open', 'in_progress']:
#             raise HTTPException(status_code=400, detail="Invalid status update")
#
#     if updates.get('status') == 'resolved' and not bug_doc.get('resolved_at'):
#         updates['resolved_at'] = datetime.now(timezone.utc).isoformat()
#     elif updates.get('status') != 'resolved' and bug_doc.get('resolved_at'):
#         # If changing from resolved to something else, clear resolved_at
#         updates['resolved_at'] = None
#
#     await db.bugs.update_one({"id": bug_id}, {"$set": updates})
#     bug_doc = await db.bugs.find_one({"id": bug_id}, {"_id": 0})
#
#     if isinstance(bug_doc.get('created_at'), str):
#         bug_doc['created_at'] = datetime.fromisoformat(bug_doc['created_at'])
#     if bug_doc.get('resolved_at') and isinstance(bug_doc['resolved_at'], str):
#         bug_doc['resolved_at'] = datetime.fromisoformat(bug_doc['resolved_at'])
#
#     # Notify QA tester if bug status changed
#     if 'status' in updates and bug_doc.get('reported_by'):
#         notification = {
#             "id": str(uuid.uuid4()),
#             "user_id": bug_doc['reported_by'],
#             "type": "bug_status_changed",
#             "title": "Bug Status Updated",
#             "message": f"Bug '{bug_doc['title']}' status changed to {updates['status']}",
#             "read": False,
#             "created_at": datetime.now(timezone.utc).isoformat()
#         }
#         await db.notifications.insert_one(notification)
#
#         notification_clean = clean_for_websocket(notification)
#         await manager.send_personal_message({
#             "type": "notification",
#             "data": notification_clean
#         }, bug_doc['reported_by'])
#
#     return Bug(**bug_doc)
#
#
#
#
# @api_router.delete("/bugs/{bug_id}")
# async def delete_bug(bug_id: str, current_user: User = Depends(get_current_user)):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can delete bugs")
#     await db.bugs.delete_one({"id": bug_id})
#     return {"message": "Bug deleted successfully"}
#
# # ============== PAYROLL SYSTEM ==============
#
# # @api_router.get("/payroll/users")
# # async def get_payroll_users(month: Optional[str] = None, current_user: User = Depends(get_current_user)):
# #     """Get payroll data for all users for a specific month. Uses CENTRALIZED calculation."""
# #     if current_user.role != UserRole.CEO:
# #         raise HTTPException(status_code=403, detail="Only CEO can access payroll")
#
# #     # Get all users except CEO
# #     users = await db.users.find({
# #         "role": {"$ne": UserRole.CEO},
# #         "is_active": True
# #     }, {"_id": 0}).to_list(1000)
#
# #     if not month:
# #         month = datetime.now().strftime("%Y-%m")
#
# #     # Parse month to get year and month
# #     parsed_month = month.split('-')
# #     year = int(parsed_month[0])
# #     month_num = int(parsed_month[1])
#
# #     # Get working days and calculate required hours
# #     from calendar import monthrange
# #     _, num_days = monthrange(year, month_num)
#
# #     # Get calendar events for this month
# #     start_date = f"{year}-{month_num:02d}-01"
# #     end_date = f"{year}-{month_num:02d}-{num_days:02d}"
#
# #     events = await db.calendar_events.find({
# #         'date': {'$gte': start_date, '$lte': end_date},
# #         'event_type': {'$in': ['holiday', 'vacation']}
# #     }, {"_id": 0}).to_list(length=None)
#
# #     event_dates = {event['date'] for event in events}
# #     working_days = 0
#
# #     for day in range(1, num_days + 1):
# #         date_obj = datetime(year, month_num, day)
# #         date_str = f"{year}-{month_num:02d}-{day:02d}"
#
# #         # Only count if not Sunday and not a holiday event
# #         if date_obj.weekday() != 6 and date_str not in event_dates:
# #             working_days += 1
#
# #     required_working_hours = working_days * 9
#
# #     payroll_data = []
# #     for user in users:
# #         # Get all timelogs for the month using start_time (not created_at for accuracy)
# #         start_of_month = datetime(year, month_num, 1).replace(tzinfo=timezone.utc)
# #         end_of_month = datetime(year, month_num, num_days, 23, 59, 59).replace(tzinfo=timezone.utc)
#
# #         timelogs = await db.timelogs.find({
# #             "user_id": user['id'],
# #             "start_time": {
# #                 "$gte": start_of_month.isoformat(),
# #                 "$lte": end_of_month.isoformat()
# #             }
# #         }, {"_id": 0}).to_list(1000)
#
# #         # Calculate total hours using CENTRALIZED calculation
# #         total_hours = 0.0
# #         for log in timelogs:
# #             duration = calculate_timer_duration(log)
# #             total_hours += duration
#
# #         hourly_rate = user.get('hourly_rate', 0) or 0
# #         salary = user.get('salary', 0) or 0
#
# #         # Calculate hourly rate from salary if not explicitly set
# #         if not hourly_rate and salary and required_working_hours > 0:
# #             hourly_rate = salary / required_working_hours
#
# #         payroll_data.append({
# #             "user_id": user['id'],
# #             "user_name": user['name'],
# #             "email": user['email'],
# #             "role": user['role'],
# #             "hourly_rate": round(hourly_rate, 2) if hourly_rate else 0,
# #             "salary": salary,
# #             "total_hours": round(total_hours, 2),  # Total hours worked (no pending/approved split)
# #             "required_hours": required_working_hours,  # Required hours for the month
# #             "working_days": working_days,
# #             "computed_salary": round(hourly_rate * total_hours, 2) if hourly_rate and total_hours else 0
# #         })
#
# #     return payroll_data
#
#
# # @api_router.get("/payroll/users")
# # async def get_payroll_users(month: Optional[str] = None, current_user: User = Depends(get_current_user)):
# #     """Get payroll data for all users for a specific month from attendance table."""
# #     if current_user.role != UserRole.CEO:
# #         raise HTTPException(status_code=403, detail="Only CEO can access payroll")
#
# #     # Get all users except CEO
# #     users = await db.users.find({
# #         "role": {"$ne": UserRole.CEO},
# #         "is_active": True
# #     }, {"_id": 0}).to_list(1000)
#
# #     if not month:
# #         month = datetime.now().strftime("%Y-%m")
#
# #     # Parse month to get year and month
# #     parsed_month = month.split('-')
# #     year = int(parsed_month[0])
# #     month_num = int(parsed_month[1])
#
# #     # Get working days and calculate required hours
# #     from calendar import monthrange
# #     _, num_days = monthrange(year, month_num)
#
# #     # Get calendar events for this month
# #     start_date = f"{year}-{month_num:02d}-01"
# #     end_date = f"{year}-{month_num:02d}-{num_days:02d}"
#
# #     events = await db.calendar_events.find({
# #         'date': {'$gte': start_date, '$lte': end_date},
# #         'event_type': {'$in': ['holiday', 'vacation']}
# #     }, {"_id": 0}).to_list(length=None)
#
# #     event_dates = {event['date'] for event in events}
# #     working_days = 0
# #     for day in range(1, num_days + 1):
# #         date_obj = datetime(year, month_num, day)
# #         date_str = f"{year}-{month_num:02d}-{day:02d}"
# #         if date_obj.weekday() != 6 and date_str not in event_dates:
# #             working_days += 1
#
# #     required_working_hours = working_days * 9
#
# #     payroll_data = []
# #     for user in users:
# #         # Attendance records fetch karna
# #         attendance_records = await db.attendance.find({
# #             "user_id": user['id'],
# #             "date": {
# #                 "$gte": start_date,
# #                 "$lte": end_date
# #             }
# #         }, {"total_hours": 1, "_id": 0}).to_list(length=None)
#
# #         # Total hours ka sum nikalna
# #         total_hours = sum(record.get('total_hours', 0) for record in attendance_records)
# #         present_days = len(attendance_records)
# #         hourly_rate = user.get('hourly_rate', 0) or 0
# #         salary = user.get('salary', 0) or 0
#
# #         # Calculate hourly rate from salary if not explicitly set
# #         if not hourly_rate and salary and required_working_hours > 0:
# #             hourly_rate = salary / required_working_hours
#
# #         payroll_data.append({
# #             "user_id": user['id'],
# #             "user_name": user['name'],
# #             "email": user['email'],
# #             "role": user['role'],
# #             "hourly_rate": round(hourly_rate, 2) if hourly_rate else 0,
# #             "salary": salary,
# #             "total_hours": round(total_hours, 2),
# #             "required_hours": required_working_hours,
# #             "working_days": working_days,
# #             "present_days": present_days,
# #             "present_hours":(present_days * 9),
# #             "computed_salary": round(hourly_rate * total_hours, 2) if hourly_rate and total_hours else 0
# #         })
#
# #     return payroll_data
#
#
# # @api_router.get("/payroll/users")
# # async def get_payroll_users(month: Optional[str] = None, current_user: User = Depends(get_current_user)):
# #     """Get payroll data for all users for a specific month with half-day deductions."""
# #     if current_user.role != UserRole.CEO:
# #         raise HTTPException(status_code=403, detail="Only CEO can access payroll")
#
# #     users = await db.users.find({
# #         "role": {"$ne": UserRole.CEO},
# #         "is_active": True
# #     }, {"_id": 0}).to_list(1000)
#
# #     if not month:
# #         month = datetime.now().strftime("%Y-%m")
#
# #     parsed_month = month.split('-')
# #     year, month_num = int(parsed_month[0]), int(parsed_month[1])
# #     _, num_days = monthrange(year, month_num)
#
# #     start_date = f"{year}-{month_num:02d}-01"
# #     end_date = f"{year}-{month_num:02d}-{num_days:02d}"
#
# #     # Calculate required working days (excluding Sundays and holidays)
# #     events = await db.calendar_events.find({
# #         'date': {'$gte': start_date, '$lte': end_date},
# #         'event_type': {'$in': ['holiday', 'vacation']}
# #     }, {"_id": 0}).to_list(length=None)
#
# #     event_dates = {event['date'] for event in events}
# #     working_days = 0
# #     for day in range(1, num_days + 1):
# #         date_obj = datetime(year, month_num, day)
# #         date_str = f"{year}-{month_num:02d}-{day:02d}"
# #         if date_obj.weekday() != 6 and date_str not in event_dates:
# #             working_days += 1
#
# #     required_working_hours = working_days * 9
#
# #     payroll_data = []
# #     for user in users:
# #         attendance_records = await db.attendance.find({
# #             "user_id": user['id'],
# #             "date": {"$gte": start_date, "$lte": end_date}
# #         }).to_list(length=None)
#
# #         # Calculate total hours with half-day deduction
# #         total_hours = 0
# #         for record in attendance_records:
# #             # Assuming 'status' field contains 'half-day' or similar
# #             # Adjust condition if your DB uses a boolean flag like 'is_half_day'
# #             record_hours = record.get('total_hours', 0)
#
# #             if record.get('status') == 'half-day':
# #                 # Deduction: 4.5 hours
# #                 record_hours = max(0, record_hours - 4.5)
#
# #             total_hours += record_hours
#
# #         present_days = len(attendance_records)
# #         hourly_rate = user.get('hourly_rate', 0) or 0
# #         salary = user.get('salary', 0) or 0
# #         base_present_hours = present_days * 9
#
# #         if not hourly_rate and salary and required_working_hours > 0:
# #             hourly_rate = salary / required_working_hours
#
# #         payroll_data.append({
# #             "user_id": user['id'],
# #             "user_name": user['name'],
# #             "email": user['email'],
# #             "role": user['role'],
# #             "hourly_rate": round(hourly_rate, 2),
# #             "salary": salary,
# #             "total_hours": round(total_hours, 2),
# #             "required_hours": required_working_hours,
# #             "working_days": working_days,
# #             "present_days": present_days,
# #             "present_hours":base_present_hours,
# #             "computed_salary": round(hourly_rate * total_hours, 2) if hourly_rate else 0
# #         })
#
# #     return payroll_data
#
# @api_router.get("/payroll/users")
# async def get_payroll_users(month: Optional[str] = None, current_user: User = Depends(get_current_user)):
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can access payroll")
#
#     if not month:
#         month = datetime.now().strftime("%Y-%m")
#
#     # Date Setup
#     parsed_month = month.split('-')
#     year, month_num = int(parsed_month[0]), int(parsed_month[1])
#     _, num_days = monthrange(year, month_num)
#     start_date = f"{year}-{month_num:02d}-01"
#     end_date = f"{year}-{month_num:02d}-{num_days:02d}"
#
#     # 1. Required Working Days (Company Standard)
#     events = await db.calendar_events.find({
#         'date': {'$gte': start_date, '$lte': end_date},
#         'event_type': {'$in': ['holiday', 'vacation']}
#     }).to_list(length=None)
#     event_dates = {event['date'] for event in events}
#
#     working_days_in_month = sum(1 for d in range(1, num_days + 1) 
#                                if datetime(year, month_num, d).weekday() != 6 
#                                and f"{year}-{month_num:02d}-{d:02d}" not in event_dates)
#
#     required_monthly_hours = working_days_in_month * 9
#
#     users = await db.users.find({"role": {"$ne": UserRole.CEO}, "is_active": True}, {"_id": 0}).to_list(1000)
#
#     payroll_data = []
#     for user in users:
#         attendance_records = await db.attendance.find({
#             "user_id": user['id'],
#             "date": {"$gte": start_date, "$lte": end_date}
#         }).to_list(length=None)
#
#         present_days = len(attendance_records)
#         total_worked_hours = sum(record.get('total_hours', 0) for record in attendance_records)
#
#         # --- AAPKA SPECIFIC LOGIC START ---
#
#         # 1. Pehle "Present Days" ka quota nikalein (20 days * 9 = 180)
#         # Isse overtime khatam ho jayega.
#         present_quota_hours = present_days * 9
#
#         # 2. Check karein kitne Half-Days hain (< 4.5 hours)
#         half_days_count = sum(1 for record in attendance_records if record.get('total_hours', 0) < 5)
#         half_day_penalty = half_days_count * 4.5
#
#         # 3. Final Paid Hours: 180 (Quota) - 4.5 (Penalty) = 175.5
#         # Hum actual_worked_hours ko consider hi nahi karenge agar wo quota se zyada hai
#         final_paid_hours = max(0, present_quota_hours - half_day_penalty)
#
#         # Lekin, agar kisi ne quota se bhi kam kaam kiya hai (e.g. 170 hours), 
#         # toh use wahi milna chahiye. Isliye:
#         actual_payable = min(final_paid_hours, total_worked_hours)
#
#         # --- AAPKA SPECIFIC LOGIC END ---
#
#         salary = user.get('salary', 0) or 0
#         # Hourly rate hamesha full month standard (e.g. 198 hours) par nikalta hai
#         hourly_rate = user.get('hourly_rate', 0) or (salary / required_monthly_hours if required_monthly_hours > 0 else 0)
#
#         computed_salary = round(hourly_rate * actual_payable, 2)
#
#         payroll_data.append({
#             "user_id": user['id'],
#             "user_name": user['name'],
#             "email": user['email'],
#             "role": user['role'],
#             "hourly_rate": round(hourly_rate, 2),
#             "base_salary": salary,
#             "required_monthly_hours": required_monthly_hours,
#             "present_days": present_days,
#             "actual_worked_hours": round(total_worked_hours, 2),
#             "present_quota_limit": present_quota_hours,
#             "half_day_penalty_hours": half_day_penalty,
#             "total_hours":round(actual_payable, 2),
#             "required_hours":required_monthly_hours,
#             "final_paid_hours": round(actual_payable, 2),
#             "computed_salary": computed_salary
#         })
#
#     return payroll_data
#
#
# @api_router.get("/payroll/timesheet/{user_id}")
# async def get_user_timesheet(user_id: str, month: Optional[str] = None, current_user: User = Depends(get_current_user)):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can view timesheets")
#
#     if not month:
#         month = datetime.now().strftime("%Y-%m")
#
#     # Parse month to get date range
#     try:
#         year, month_num = map(int, month.split('-'))
#         start_of_month = datetime(year, month_num, 1, tzinfo=timezone.utc)
#         if month_num == 12:
#             end_of_month = datetime(year + 1, 1, 1, tzinfo=timezone.utc)
#         else:
#             end_of_month = datetime(year, month_num + 1, 1, tzinfo=timezone.utc)
#     except (ValueError, IndexError):
#         # Fallback to regex if month format is invalid
#         timelogs = await db.timelogs.find({
#             "user_id": user_id,
#             "created_at": {"$regex": f"^{month}"}
#         }, {"_id": 0}).sort("start_time", -1).to_list(1000)
#     else:
#         # Query by start_time range for more accurate results
#         timelogs = await db.timelogs.find({
#             "user_id": user_id,
#             "start_time": {
#                 "$gte": start_of_month.isoformat(),
#                 "$lt": end_of_month.isoformat()
#             }
#         }, {"_id": 0}).sort("start_time", -1).to_list(1000)
#
#     # Process timelogs and include running timers if in current month
#     processed_logs = []
#     for log in timelogs:
#         # Convert datetime strings to datetime objects
#         if isinstance(log.get('start_time'), str):
#             log['start_time'] = datetime.fromisoformat(log['start_time'])
#             if not log['start_time'].tzinfo:
#                 log['start_time'] = log['start_time'].replace(tzinfo=timezone.utc)
#
#         if log.get('end_time') and isinstance(log['end_time'], str):
#             log['end_time'] = datetime.fromisoformat(log['end_time'])
#             if not log['end_time'].tzinfo:
#                 log['end_time'] = log['end_time'].replace(tzinfo=timezone.utc)
#
#         # Use CENTRALIZED calculation for duration
#         calculated_duration = calculate_timer_duration(log)
#         log['duration'] = calculated_duration
#
#         if isinstance(log.get('created_at'), str):
#             log['created_at'] = datetime.fromisoformat(log['created_at'])
#
#         # Enrich with task, module, and project names for payroll timesheet
#         try:
#             # Task title/description
#             if log.get('task_id') and (not log.get('task_name') or not log.get('task_description')):
#                 task_doc = await db.tasks.find_one({"id": log['task_id']}, {"_id": 0, "title": 1, "name": 1, "description": 1, "details": 1, "module_id": 1})
#                 if task_doc:
#                     # Prefer title, but fall back to name
#                     log.setdefault('task_name', task_doc.get('title') or task_doc.get('name'))
#                     # Prefer description, fall back to details
#                     log.setdefault('task_description', task_doc.get('description') or task_doc.get('details'))
#                     if not log.get('module_id') and task_doc.get('module_id'):
#                         log['module_id'] = task_doc['module_id']
#
#             # Module name
#             if log.get('module_id') and not log.get('module_name'):
#                 module_doc = await db.modules.find_one({"id": log['module_id']}, {"_id": 0, "name": 1, "project_id": 1})
#                 if module_doc:
#                     log['module_name'] = module_doc.get('name')
#                     if not log.get('project_id') and module_doc.get('project_id'):
#                         log['project_id'] = module_doc['project_id']
#
#             # Project name
#             if log.get('project_id') and not log.get('project_name'):
#                 project_doc = await db.projects.find_one({"id": log['project_id']}, {"_id": 0, "name": 1})
#                 if project_doc:
#                     log['project_name'] = project_doc.get('name')
#         except Exception:
#             # Non-fatal enrichment failure should not break timesheet
#             pass
#
#         # Remove pending/approval related fields - all timers are automatically approved
#         # Clean the log before returning (remove approval_status, pending_duration, approved_duration, etc.)
#         clean_log = {k: v for k, v in log.items() if k not in [
#             'approval_status', 'pending_duration', 'approved_duration', 
#             'approved_by', 'approved_at', 'rejection_reason'
#         ]}
#
#         processed_logs.append(clean_log)
#
#     return processed_logs
#
# @api_router.put("/payroll/approve-timer/{timelog_id}")
# async def approve_timer(timelog_id: str, current_user: User = Depends(get_current_user)):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can approve timers")
#
#     # Get timelog to move hours from pending to consumed
#     timelog = await db.timelogs.find_one({"id": timelog_id}, {"_id": 0})
#     if not timelog:
#         raise HTTPException(status_code=404, detail="Timelog not found")
#
#     old_status = timelog.get('approval_status')
#     duration = timelog.get('duration', 0)
#     module_id = timelog.get('module_id')
#
#     logger.info(f"Approving timer {timelog_id}: status={old_status}, duration={duration}h, module_id={module_id}")
#
#     # Update timelog approval status
#     await db.timelogs.update_one(
#         {"id": timelog_id},
#         {"$set": {
#             "approval_status": "approved",
#             "approved_by": current_user.id,
#             "approved_at": datetime.now(timezone.utc).isoformat()
#         }}
#     )
#
#     # Move hours from pending to consumed in module (ONLY if was previously pending)
#     if module_id and old_status == 'pending':
#         logger.info(f"Moving {duration}h from pending to consumed for module {module_id}")
#
#         # Get current module state before update
#         module_before = await db.modules.find_one({"id": module_id}, {"_id": 0})
#         if module_before:
#             logger.info(f"Module before: consumed={module_before.get('consumed_hours', 0)}h, pending={module_before.get('pending_hours', 0)}h")
#
#         result = await db.modules.update_one(
#             {"id": module_id},
#             {
#                 "$inc": {
#                     "pending_hours": -duration,
#                     "consumed_hours": duration
#                 }
#             }
#         )
#
#         logger.info(f"Module update result: {result.modified_count} document(s) modified")
#
#         # Verify the update
#         module_after = await db.modules.find_one({"id": module_id}, {"_id": 0})
#         if module_after:
#             logger.info(f"Module after: consumed={module_after.get('consumed_hours', 0)}h, pending={module_after.get('pending_hours', 0)}h")
#     elif module_id and old_status != 'pending':
#         logger.info(f"⚠️ Timer was already {old_status}, not moving hours in module")
#     else:
#         logger.info(f"ℹ️ No module_id, skipping module update (Manager/CEO/QA timer)")
#
#     # Log audit trail
#     audit = AuditLog(
#         event_type="timer-approved",
#         user_id=current_user.id,
#         performed_by=current_user.id,
#         details={"timelog_id": timelog_id, "duration": duration, "module_id": module_id, "old_status": old_status}
#     )
#     await db.audit_logs.insert_one(audit.model_dump())
#
#     return {"message": "Timer approved", "duration": duration, "moved_to_consumed": old_status == 'pending' and module_id is not None}
#
# @api_router.put("/payroll/reject-timer/{timelog_id}")
# async def reject_timer(timelog_id: str, reason: str, current_user: User = Depends(get_current_user)):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can reject timers")
#
#     await db.timelogs.update_one(
#         {"id": timelog_id},
#         {"$set": {
#             "approval_status": "rejected",
#             "approved_by": current_user.id,
#             "approved_at": datetime.now(timezone.utc).isoformat(),
#             "rejection_reason": reason
#         }}
#     )
#
#     # Log audit trail
#     audit = AuditLog(
#         event_type="timer-rejected",
#         user_id=current_user.id,
#         performed_by=current_user.id,
#         details={"timelog_id": timelog_id, "reason": reason}
#     )
#     await db.audit_logs.insert_one(audit.model_dump())
#
#     return {"message": "Timer rejected"}
#
# @api_router.post("/payroll/manual-adjustment")
# async def add_manual_adjustment(
#     user_id: str,
#     month: str,
#     hours: float,
#     reason: str,
#     current_user: User = Depends(get_current_user)
# ):
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can add manual adjustments")
#
#     # Create a manual timelog entry
#     manual_log = TimeLog(
#         user_id=user_id,
#         project_id="manual-adjustment",
#         start_time=datetime.now(timezone.utc),
#         end_time=datetime.now(timezone.utc),
#         duration=hours,
#         status="stopped",
#         approval_status="approved",
#         approved_by=current_user.id,
#         stop_reason=f"manual-adjustment: {reason}"
#     )
#     doc = manual_log.model_dump()
#     doc['start_time'] = doc['start_time'].isoformat()
#     doc['end_time'] = doc['end_time'].isoformat()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.timelogs.insert_one(doc)
#
#     # Log audit
#     audit = AuditLog(
#         event_type="manual-hours-adjustment",
#         user_id=user_id,
#         performed_by=current_user.id,
#         details={"month": month, "hours": hours, "reason": reason}
#     )
#     await db.audit_logs.insert_one(audit.model_dump())
#
#     return {"message": "Manual adjustment added"}
#
# @api_router.get("/payroll/audit-log")
# async def get_payroll_audit_log(month: Optional[str] = None, current_user: User = Depends(get_current_user)):
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can view audit logs")
#
#     query = {"event_type": {"$in": ["timer-approved", "timer-rejected", "manual-hours-adjustment", "payroll-finalized"]}}
#     if month:
#         query["timestamp"] = {"$regex": f"^{month}"}
#
#     logs = await db.audit_logs.find(query, {"_id": 0}).sort("timestamp", -1).to_list(1000)
#     return logs
#
# @api_router.put("/users/{user_id}/hourly-rate")
# async def update_hourly_rate(user_id: str, hourly_rate: float, current_user: User = Depends(get_current_user)):
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can update hourly rates")
#
#     await db.users.update_one({"id": user_id}, {"$set": {"hourly_rate": hourly_rate}})
#     return {"message": "Hourly rate updated"}
#
# # ============== AUTO-LOGOUT & ENHANCED LOGOUT ==============
#
# @api_router.post("/auth/logout")
# async def logout(current_user: User = Depends(get_current_user)):
#     # Auto-stop any running timers
#     running_timer = await db.timelogs.find_one({
#         "user_id": current_user.id,
#         "status": "running"
#     }, {"_id": 0})
#
#     if running_timer:
#         start_time = datetime.fromisoformat(running_timer['start_time']) if isinstance(running_timer['start_time'], str) else running_timer['start_time']
#         duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#
#         await db.timelogs.update_one(
#             {"id": running_timer['id']},
#             {"$set": {
#                 "status": "stopped",
#                 "duration": duration,
#                 "end_time": datetime.now(timezone.utc).isoformat(),
#                 "stop_reason": "manual-logout",
#                 "approval_status": "approved"  # Auto-approve manual logouts
#             }}
#         )
#
#     # Log audit
#     audit = AuditLog(
#         event_type="manual-logout",
#         user_id=current_user.id,
#         details={"had_running_timer": bool(running_timer)}
#     )
#     await db.audit_logs.insert_one(audit.model_dump())
#
#     return {"message": "Logged out successfully", "timer_stopped": bool(running_timer)}
#
# # ============== DIRECT MESSAGES ==============
#
# @api_router.post("/chat/dm")
# async def send_direct_message(
#     receiver_id: str = Form(...),
#     message_text: str = Form(default=""),
#     reply_to: Optional[str] = Form(None),
#     forwarded_from: Optional[str] = Form(None),
#     files: List[UploadFile] = File([]),  # Changed to accept multiple files
#     current_user: User = Depends(get_current_user)
# ):
#     # Validate required fields
#     print("receiver_id",receiver_id)
#     if not receiver_id or not receiver_id.strip():
#         raise HTTPException(status_code=422, detail="receiver_id is required")
#
#     # Allow empty message_text if files are attached, otherwise require it
#     if not message_text and len(files) == 0:
#         raise HTTPException(status_code=422, detail="message_text is required if no files are attached")
#
#     attachments = []
#
#     # Handle multiple files
#     if files and len(files) > 0:
#         logger.info(f"Processing {len(files)} file(s) for DM from {current_user.id} to {receiver_id}")
#
#         # Use relative path for uploads (Windows compatible)
#         upload_dir = Path(__file__).parent / "uploads" / "chat_files"
#         upload_dir.mkdir(parents=True, exist_ok=True)
#
#         for file in files:
#             # Keep original filename for chat files
#             original_filename = file.filename
#             file_ext = original_filename.split('.')[-1] if '.' in original_filename else ''
#
#             # Generate unique filename with original name preserved
#             unique_filename = f"{uuid.uuid4()}-{original_filename}"
#             file_path = upload_dir / unique_filename
#
#             # Write file
#             async with aiofiles.open(str(file_path), 'wb') as f:
#                 content = await file.read()
#                 await f.write(content)
#
#             # Store both unique filename (for server) and display name (for frontend)
#             attachments.append({
#                 "filename": unique_filename,
#                 "original_name": original_filename
#             })
#
#             logger.info(f"  ✅ Saved DM file: {original_filename} as {unique_filename}")
#
#     # Handle reply_to - fetch original message preview
#     reply_to_text = None
#     reply_to_sender = None
#     if reply_to:
#         original_msg = await db.direct_messages.find_one({"id": reply_to}, {"_id": 0})
#         if original_msg:
#             reply_to_text = original_msg.get('message_text', '')[:100]  # First 100 chars
#             reply_to_sender = "You" if original_msg.get('sender_id') == current_user.id else "Them"
#             # Get sender name from user database
#             if original_msg.get('sender_id') != current_user.id:
#                 sender_user = await db.users.find_one({"id": original_msg['sender_id']}, {"_id": 0, "name": 1})
#                 if sender_user:
#                     reply_to_sender = sender_user['name']
#
#     dm = DirectMessage(
#         sender_id=current_user.id,
#         receiver_id=receiver_id,
#         message_text=message_text,
#         attachments=attachments,
#         reply_to=reply_to,
#         reply_to_text=reply_to_text,
#         reply_to_sender=reply_to_sender,
#         forwarded_from=forwarded_from,
#         is_forwarded=bool(forwarded_from)
#     )
#     doc = dm.model_dump()
#     doc['timestamp'] = doc['timestamp'].isoformat()
#     await db.direct_messages.insert_one(doc)
#
#     # Create notification for receiver (only if messaging someone else)
#     if receiver_id != current_user.id:
#         notification = Notification(
#             user_id=receiver_id,
#             sender_id=current_user.id,
#             sender_name=current_user.name,
#             notification_type="dm",
#             message=f"New message from {current_user.name}",
#             reference_id=dm.id
#         )
#         notif_doc = notification.model_dump()
#         notif_doc['created_at'] = notif_doc['created_at'].isoformat()
#         await db.notifications.insert_one(notif_doc)
#
#         # Send WebSocket notification (clean data to avoid ObjectId serialization error)
#         notif_doc_for_ws = clean_for_websocket(notif_doc)
#
#         print(f"📤 Sending notification to {receiver_id}")
#         await manager.send_personal_message({
#             "type": "notification",
#             "data": notif_doc_for_ws
#         }, receiver_id)
#
#     # Send WebSocket message for real-time chat update (clean data)
#     dm_for_ws = clean_for_websocket(doc)
#
#     print(f"📤 Sending dm_message to receiver: {receiver_id}")
#     await manager.send_personal_message({
#         "type": "dm_message",
#         "message": dm_for_ws
#     }, receiver_id)
#
#     # Also send to sender for their own message to appear (if different from receiver)
#     if receiver_id != current_user.id:
#         print(f"📤 Sending dm_message to sender: {current_user.id}")
#         await manager.send_personal_message({
#             "type": "dm_message",
#             "message": dm_for_ws
#         }, current_user.id)
#
#     return dm
#
# @api_router.get("/chat/dm/{other_user_id}")
# async def get_direct_messages(other_user_id: str, current_user: User = Depends(get_current_user)):
#     messages = await db.direct_messages.find({
#         "$or": [
#             {"sender_id": current_user.id, "receiver_id": other_user_id},
#             {"sender_id": other_user_id, "receiver_id": current_user.id}
#         ],
#         "is_deleted": False
#     }, {"_id": 0}).sort("timestamp", 1).to_list(1000)
#
#     # Mark as read
#     await db.direct_messages.update_many(
#         {"sender_id": other_user_id, "receiver_id": current_user.id, "is_read": False},
#         {"$set": {"is_read": True, "read_at": datetime.now(timezone.utc).isoformat()}}
#     )
#
#     return messages
#
# @api_router.post("/chat/dm/{message_id}/forward")
# async def forward_dm(
#     message_id: str,
#     target_user_id: str = Form(...),
#     current_user: User = Depends(get_current_user)
# ):
#     """Forward a DM to another user"""
#     # Get original message
#     original_msg = await db.direct_messages.find_one({"id": message_id}, {"_id": 0})
#     if not original_msg:
#         raise HTTPException(status_code=404, detail="Message not found")
#
#     # Create forwarded message
#     forwarded_dm = DirectMessage(
#         sender_id=current_user.id,
#         receiver_id=target_user_id,
#         message_text=original_msg['message_text'],
#         attachments=original_msg.get('attachments', []),
#         forwarded_from=message_id,
#         is_forwarded=True
#     )
#
#     doc = forwarded_dm.model_dump()
#     doc['timestamp'] = doc['timestamp'].isoformat()
#     await db.direct_messages.insert_one(doc)
#
#     # Send WebSocket update
#     dm_for_ws = clean_for_websocket(doc)
#     await manager.send_personal_message({
#         "type": "dm_message",
#         "message": dm_for_ws
#     }, target_user_id)
#     await manager.send_personal_message({
#         "type": "dm_message",
#         "message": dm_for_ws
#     }, current_user.id)
#
#     return forwarded_dm
#
# @api_router.put("/chat/dm/{message_id}/react")
# async def react_to_dm(message_id: str, reaction: dict, current_user: User = Depends(get_current_user)):
#     """Toggle emoji reaction to a direct message (add if not exists, remove if exists)"""
#     message = await db.direct_messages.find_one({"id": message_id}, {"_id": 0})
#     if not message:
#         raise HTTPException(status_code=404, detail="Message not found")
#
#     reactions = message.get('reactions', [])
#     emoji = reaction.get('emoji')
#
#     # Check if user already reacted with this emoji
#     existing_reaction_index = None
#     for idx, r in enumerate(reactions):
#         if r.get('user_id') == current_user.id and r.get('emoji') == emoji:
#             existing_reaction_index = idx
#             break
#
#     if existing_reaction_index is not None:
#         # Remove reaction (unreact)
#         reactions.pop(existing_reaction_index)
#         action = "removed"
#     else:
#         # Add reaction
#         reactions.append({
#             "emoji": emoji,
#             "user_id": current_user.id,
#             "user_name": current_user.name
#         })
#         action = "added"
#
#     await db.direct_messages.update_one(
#         {"id": message_id}, 
#         {"$set": {"reactions": reactions}}
#     )
#
#     logger.info(f"✅ Reaction {emoji} {action} on DM {message_id} by {current_user.name}")
#
#     return {"message": f"Reaction {action}", "action": action, "reactions": reactions}
#
# @api_router.get("/chat/dm/conversations")
# async def get_dm_conversations(current_user: User = Depends(get_current_user)):
#     # Get unique users the current user has chatted with
#     pipeline = [
#         {"$match": {"$or": [{"sender_id": current_user.id}, {"receiver_id": current_user.id}], "is_deleted": False}},
#         {"$sort": {"timestamp": -1}},
#         {"$group": {
#             "_id": {"$cond": [{"$eq": ["$sender_id", current_user.id]}, "$receiver_id", "$sender_id"]},
#             "last_message_time": {"$first": "$timestamp"},
#             "last_message_text": {"$first": "$message_text"},
#             "last_message_sender_id": {"$first": "$sender_id"},
#             "last_message_has_attachment": {"$first": {"$cond": [{"$gt": [{"$size": {"$ifNull": ["$attachments", []]}}, 0]}, True, False]}}
#         }}
#     ]
#     conversations = await db.direct_messages.aggregate(pipeline).to_list(100)
#
#     # Get user details, unread count, and last message sender name
#     result = []
#     for conv in conversations:
#         user_doc = await db.users.find_one({"id": conv['_id']}, {"_id": 0, "password": 0})
#         if user_doc:
#             # Count unread messages from this user
#             unread_count = await db.direct_messages.count_documents({
#                 "sender_id": conv['_id'],
#                 "receiver_id": current_user.id,
#                 "is_read": False,
#                 "is_deleted": False
#             })
#
#             # Get last message sender name
#             last_message_sender_name = None
#             if conv.get('last_message_sender_id'):
#                 if conv['last_message_sender_id'] == current_user.id:
#                     last_message_sender_name = "You"
#                 else:
#                     sender_doc = await db.users.find_one({"id": conv['last_message_sender_id']}, {"_id": 0, "name": 1})
#                     if sender_doc:
#                         last_message_sender_name = sender_doc['name']
#
#             # Format last message text
#             last_msg_text = conv.get('last_message_text', '')
#             if not last_msg_text or not last_msg_text.strip():
#                 # If no text but has attachment
#                 if conv.get('last_message_has_attachment'):
#                     last_msg_text = "📎 File attachment"
#                 else:
#                     last_msg_text = ""
#
#             result.append({
#                 "user_id": user_doc['id'],
#                 "user_name": user_doc['name'],
#                 "last_message_time": conv['last_message_time'],
#                 "last_message_text": last_msg_text,
#                 "last_message_sender": last_message_sender_name,
#                 "unread_count": unread_count
#             })
#
#     # Sort conversations: unread first (by unread count descending), then by last message time (most recent first)
#     def get_sort_key(conv):
#         unread_count = conv.get('unread_count', 0) or 0
#         unread = -unread_count  # Negative for descending (more unread = higher priority)
#
#         # Handle last_message_time (can be string or datetime)
#         last_time = conv.get('last_message_time')
#         time_val = 0
#         if last_time:
#             try:
#                 if isinstance(last_time, str):
#                     # Handle ISO format strings
#                     if 'Z' in last_time:
#                         dt = datetime.fromisoformat(last_time.replace('Z', '+00:00'))
#                     else:
#                         dt = datetime.fromisoformat(last_time)
#                     time_val = -dt.timestamp()
#                 elif isinstance(last_time, datetime):
#                     time_val = -last_time.timestamp()
#             except Exception as e:
#                 logger.warning(f"Error parsing last_message_time for conversation: {e}")
#                 time_val = 0
#
#         return (unread, time_val)
#
#     # Sort conversations: unread first (by unread count descending), then by last message time (most recent first)
#     result.sort(key=get_sort_key)
#
#     # Log sorted order for debugging
#     logger.info(f"📋 Returning {len(result)} conversations sorted by unread count and last message time")
#     for i, conv in enumerate(result[:5]):  # Log first 5
#         logger.info(f"  {i+1}. {conv.get('user_name', 'Unknown')}: unread={conv.get('unread_count', 0)}, time={conv.get('last_message_time')}")
#
#     return result
#
# # ============== FILE MANAGEMENT ==============
#
# @api_router.delete("/chat/dm/delete")
# async def delete_direct_messages(
#     request: DeleteMessagesRequest, # Use Pydantic model here
#     current_user: User = Depends(get_current_user)
# ):
#     # Ab data access aise karein: request.message_ids
#     message_ids = request.message_ids
#
#     if current_user.role != UserRole.CEO:
#         raise HTTPException(status_code=403, detail="Only CEO can delete")
#
#     result = await db.direct_messages.delete_many({"id": {"$in": message_ids}})
#     return {"message": f"Deleted {result.deleted_count} messages"}
#
# @api_router.get("/admin/chat-files/stats")
# async def get_chat_files_stats(current_user: User = Depends(get_current_user)):
#     """Get statistics about chat file storage (CEO and Manager only)"""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO and Manager can access file management")
#
#     upload_dir = Path(__file__).parent / "uploads" / "chat_files"
#
#     if not upload_dir.exists():
#         return {
#             "total_files": 0,
#             "total_size_bytes": 0,
#             "total_size_mb": 0,
#             "oldest_file_date": None,
#             "newest_file_date": None
#         }
#
#     files = list(upload_dir.glob("*"))
#     file_stats = []
#     total_size = 0
#
#     for file in files:
#         if file.is_file():
#             stat = file.stat()
#             total_size += stat.st_size
#             file_stats.append({
#                 "name": file.name,
#                 "size_bytes": stat.st_size,
#                 "modified_date": datetime.fromtimestamp(stat.st_mtime).isoformat(),
#                 "age_days": (datetime.now() - datetime.fromtimestamp(stat.st_mtime)).days
#             })
#
#     # Sort by date
#     file_stats.sort(key=lambda x: x['modified_date'], reverse=True)
#
#     oldest_date = min(file_stats, key=lambda x: x['modified_date'])['modified_date'] if file_stats else None
#     newest_date = max(file_stats, key=lambda x: x['modified_date'])['modified_date'] if file_stats else None
#
#     return {
#         "total_files": len(file_stats),
#         "total_size_bytes": total_size,
#         "total_size_mb": round(total_size / (1024 * 1024), 2),
#         "oldest_file_date": oldest_date,
#         "newest_file_date": newest_date,
#         "files": file_stats[:100]  # Return first 100 files
#     }
#
# @api_router.delete("/admin/chat-files/cleanup")
# async def cleanup_old_chat_files(days: int = 30, current_user: User = Depends(get_current_user)):
#     """Delete chat files older than specified days (CEO and Manager only)"""
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO and Manager can delete files")
#
#     if days < 7:
#         raise HTTPException(status_code=400, detail="Cannot delete files newer than 7 days")
#
#     upload_dir = Path(__file__).parent / "uploads" / "chat_files"
#
#     if not upload_dir.exists():
#         return {"deleted_count": 0, "freed_space_mb": 0}
#
#     cutoff_date = datetime.now() - timedelta(days=days)
#     deleted_files = []
#     freed_space = 0
#
#     for file in upload_dir.glob("*"):
#         if file.is_file():
#             modified_time = datetime.fromtimestamp(file.stat().st_mtime)
#             if modified_time < cutoff_date:
#                 try:
#                     size = file.stat().st_size
#                     file.unlink()
#                     deleted_files.append(file.name)
#                     freed_space += size
#                 except Exception as e:
#                     print(f"Error deleting {file.name}: {e}")
#
#     return {
#         "deleted_count": len(deleted_files),
#         "freed_space_mb": round(freed_space / (1024 * 1024), 2),
#         "cutoff_days": days,
#         "deleted_files": deleted_files[:20]  # Return first 20 deleted files
#     }
#
# # ============== CHAT GROUPS ==============
#
# @api_router.post("/chat/groups")
# async def create_group(name: str, description: str, member_ids: List[str], current_user: User = Depends(get_current_user)):
#     group = ChatGroup(
#         name=name,
#         description=description,
#         created_by=current_user.id,
#         admins=[current_user.id],
#         members=list(set(member_ids + [current_user.id]))
#     )
#     doc = group.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.chat_groups.insert_one(doc)
#     return group
#
# @api_router.get("/chat/groups")
# async def get_user_groups(current_user: User = Depends(get_current_user)):
#     groups = await db.chat_groups.find({"members": current_user.id}, {"_id": 0}).to_list(1000)
#     return groups
#
# @api_router.post("/chat/groups/{group_id}/messages")
# async def send_group_message(
#     group_id: str,
#     message_text: str = Form(...),
#     file: Optional[UploadFile] = File(None),
#     current_user: User = Depends(get_current_user)
# ):
#     # Check if user is member
#     group = await db.chat_groups.find_one({"id": group_id}, {"_id": 0})
#     if not group or current_user.id not in group['members']:
#         raise HTTPException(status_code=403, detail="Not a member of this group")
#
#     attachments = []
#     if file:
#         file_ext = file.filename.split('.')[-1]
#         filename = f"{uuid.uuid4()}.{file_ext}"
#         file_path = f"/app/backend/uploads/chat_files/{filename}"
#         async with aiofiles.open(file_path, 'wb') as f:
#             content = await file.read()
#             await f.write(content)
#         attachments.append(filename)
#
#     message = GroupMessage(
#         group_id=group_id,
#         sender_id=current_user.id,
#         sender_name=current_user.name,
#         message_text=message_text,
#         attachments=attachments
#     )
#     doc = message.model_dump()
#     doc['timestamp'] = doc['timestamp'].isoformat()
#     await db.group_messages.insert_one(doc)
#
#     # Send notifications to all group members except sender
#     for member_id in group['members']:
#         if member_id != current_user.id:
#             notification = Notification(
#                 user_id=member_id,
#                 sender_id=current_user.id,
#                 sender_name=current_user.name,
#                 notification_type="group_message",
#                 message=f"{current_user.name} in {group['name']}: {message_text[:50]}",
#                 reference_id=group_id
#             )
#             notif_doc = notification.model_dump()
#             notif_doc['created_at'] = notif_doc['created_at'].isoformat()
#             await db.notifications.insert_one(notif_doc)
#
#             # Send WebSocket notification (clean ObjectId)
#             notif_clean = clean_for_websocket(notification.model_dump(mode='json'))
#             await manager.send_personal_message({
#                 "type": "notification",
#                 "data": notif_clean
#             }, member_id)
#
#     return message
#
# @api_router.get("/chat/groups/{group_id}/messages")
# async def get_group_messages(group_id: str, current_user: User = Depends(get_current_user)):
#     # Check membership
#     group = await db.chat_groups.find_one({"id": group_id}, {"_id": 0})
#     if not group or current_user.id not in group['members']:
#         raise HTTPException(status_code=403, detail="Not a member of this group")
#
#     messages = await db.group_messages.find({"group_id": group_id, "is_deleted": False}, {"_id": 0}).sort("timestamp", 1).to_list(1000)
#     return messages
#
# @api_router.post("/chat/groups/{group_id}/add-member")
# async def add_group_member(group_id: str, user_id: str, current_user: User = Depends(get_current_user)):
#     group = await db.chat_groups.find_one({"id": group_id}, {"_id": 0})
#     if not group:
#         raise HTTPException(status_code=404, detail="Group not found")
#
#     if current_user.id not in group['admins']:
#         raise HTTPException(status_code=403, detail="Only admins can add members")
#
#     if user_id not in group['members']:
#         await db.chat_groups.update_one({"id": group_id}, {"$push": {"members": user_id}})
#
#     return {"message": "Member added"}
#
# @api_router.post("/chat/groups/{group_id}/remove-member")
# async def remove_group_member(group_id: str, user_id: str, current_user: User = Depends(get_current_user)):
#     group = await db.chat_groups.find_one({"id": group_id}, {"_id": 0})
#     if not group:
#         raise HTTPException(status_code=404, detail="Group not found")
#
#     if current_user.id not in group['admins']:
#         raise HTTPException(status_code=403, detail="Only admins can remove members")
#
#     await db.chat_groups.update_one({"id": group_id}, {"$pull": {"members": user_id}})
#     return {"message": "Member removed"}
#
# # ============== STREAM PERMISSIONS ==============
#
# @api_router.post("/chat/streams/{stream_id}/add-user")
# async def add_stream_user(stream_id: str, user_id: str, current_user: User = Depends(get_current_user)):
#     stream = await db.chat_streams.find_one({"id": stream_id}, {"_id": 0})
#     if not stream:
#         raise HTTPException(status_code=404, detail="Stream/Group not found")
#
#     # Allow CEO/Manager OR group creator (admin) to add users
#     is_admin = stream.get('created_by') == current_user.id
#     is_authorized = current_user.role in [UserRole.CEO, UserRole.MANAGER] or is_admin
#
#     if not is_authorized:
#         raise HTTPException(status_code=403, detail="Only group admin or CEO/Manager can add members")
#
#     # Verify user exists
#     user = await db.users.find_one({"id": user_id}, {"_id": 0})
#     if not user:
#         raise HTTPException(status_code=404, detail="User not found")
#
#     if user_id not in stream['members']:
#         await db.chat_streams.update_one({"id": stream_id}, {"$push": {"members": user_id}})
#         return {"message": "User added to group"}
#     else:
#         return {"message": "User already in group"}
#
# @api_router.post("/chat/streams/{stream_id}/remove-user")
# async def remove_stream_user(stream_id: str, user_id: str, current_user: User = Depends(get_current_user)):
#     stream = await db.chat_streams.find_one({"id": stream_id}, {"_id": 0})
#     if not stream:
#         raise HTTPException(status_code=404, detail="Stream/Group not found")
#
#     # Allow CEO/Manager OR group creator (admin) to remove users
#     is_admin = stream.get('created_by') == current_user.id
#     is_authorized = current_user.role in [UserRole.CEO, UserRole.MANAGER] or is_admin
#
#     if not is_authorized:
#         raise HTTPException(status_code=403, detail="Only group admin or CEO/Manager can remove members")
#
#     # Don't allow removing the group creator
#     if user_id == stream.get('created_by'):
#         raise HTTPException(status_code=400, detail="Cannot remove group creator")
#
#     await db.chat_streams.update_one({"id": stream_id}, {"$pull": {"members": user_id}})
#     return {"message": "User removed from group"}
#
# @api_router.delete("/chat/streams/{stream_id}")
# async def delete_stream(stream_id: str, current_user: User = Depends(get_current_user)):
#     """Delete a chat stream/group. Only group creator (admin) or CEO/Manager can delete."""
#     stream = await db.chat_streams.find_one({"id": stream_id}, {"_id": 0})
#     if not stream:
#         raise HTTPException(status_code=404, detail="Stream/Group not found")
#
#     # Allow CEO/Manager OR group creator (admin) to delete
#     is_admin = stream.get('created_by') == current_user.id
#     is_authorized = current_user.role in [UserRole.CEO, UserRole.MANAGER] or is_admin
#
#     if not is_authorized:
#         raise HTTPException(status_code=403, detail="Only group admin or CEO/Manager can delete groups")
#
#     # Delete all messages in this stream
#     await db.chat_messages.delete_many({"stream_id": stream_id})
#
#     # Delete the stream
#     await db.chat_streams.delete_one({"id": stream_id})
#
#     return {"message": "Group deleted successfully"}
#
# # ============== NOTIFICATIONS ==============
#
# @api_router.get("/notifications")
# async def get_notifications(current_user: User = Depends(get_current_user)):
#     notifications = await db.notifications.find({
#         "user_id": current_user.id
#     }, {"_id": 0}).sort("created_at", -1).limit(50).to_list(50)
#
#     for notif in notifications:
#         if isinstance(notif.get('created_at'), str):
#             notif['created_at'] = datetime.fromisoformat(notif['created_at'])
#
#     return notifications
#
# @api_router.get("/notifications/unread-count")
# async def get_unread_count(current_user: User = Depends(get_current_user)):
#     count = await db.notifications.count_documents({
#         "user_id": current_user.id,
#         "is_read": False
#     })
#     return {"count": count}
#
# @api_router.put("/notifications/{notification_id}/read")
# async def mark_notification_read(notification_id: str, current_user: User = Depends(get_current_user)):
#     await db.notifications.update_one(
#         {"id": notification_id, "user_id": current_user.id},
#         {"$set": {"is_read": True}}
#     )
#     return {"message": "Notification marked as read"}
#
# @api_router.put("/notifications/mark-all-read")
# async def mark_all_read(current_user: User = Depends(get_current_user)):
#     await db.notifications.update_many(
#         {"user_id": current_user.id, "is_read": False},
#         {"$set": {"is_read": True}}
#     )
#     return {"message": "All notifications marked as read"}
#
# # ============== HOURS-FIRST PROJECT MODEL ==============
#
# @api_router.post("/projects/hours-first", response_model=Project)
# async def create_hours_first_project(name: str, description: str, current_user: User = Depends(get_current_user)):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can create projects")
#
#     project = Project(
#         name=name,
#         description=description,
#         created_by=current_user.id,
#         team_members=[],
#         budget=0
#     )
#     doc = project.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.projects.insert_one(doc)
#
#     return project
#
# @api_router.post("/modules/hours-first")
# async def create_hours_first_module(
#     project_id: str,
#     name: str,
#     description: str,
#     allocated_hours: float,
#     assigned_to: str,
#     current_user: User = Depends(get_current_user)
# ):
#     if current_user.role not in [UserRole.CEO, UserRole.MANAGER]:
#         raise HTTPException(status_code=403, detail="Only CEO or Manager can create modules")
#
#     module = Module(
#         project_id=project_id,
#         name=name,
#         description=description,
#         allocated_hours=allocated_hours,
#         assigned_to=assigned_to
#     )
#     doc = module.model_dump()
#     doc['created_at'] = doc['created_at'].isoformat()
#     await db.modules.insert_one(doc)
#
#     # Add user to project team if not already
#     await db.projects.update_one(
#         {"id": project_id},
#         {"$addToSet": {"team_members": assigned_to}}
#     )
#
#     # Send notification to assigned user
#     if assigned_to:
#         # Get project name
#         project = await db.projects.find_one({"id": project_id}, {"_id": 0})
#         project_name = project['name'] if project else 'a project'
#
#         notification = {
#             "id": str(uuid.uuid4()),
#             "user_id": assigned_to,
#             "sender_id": current_user.id,
#             "sender_name": current_user.name,
#             "notification_type": "project_assigned",
#             "message": f"You have been assigned to module '{name}' in project '{project_name}' ({allocated_hours}h allocated)",
#             "reference_id": module.id,
#             "is_read": False,
#             "created_at": datetime.now(timezone.utc).isoformat()
#         }
#         await db.notifications.insert_one(notification)
#
#         # Send via WebSocket (clean ObjectId)
#         notification_clean = clean_for_websocket(notification)
#         await manager.send_personal_message({
#             "type": "notification",
#             "data": notification_clean
#         }, assigned_to)
#
#         print(f"📤 Sent module assignment notification to {assigned_to}")
#
#     return module
#
# async def calculate_module_consumed_hours(module_id: str, user_id: str) -> float:
#     """
#     Calculate consumed hours for a module from actual timelogs.
#     This ensures accuracy by recalculating from source data instead of stored value.
#     Handles running timers with pause/resume cycles correctly.
#     """
#     consumed = 0.0
#
#     # Get all timelogs for this module (stopped, paused, and running)
#     all_timelogs = await db.timelogs.find({
#         "module_id": module_id,
#         "user_id": user_id,
#         "status": {"$in": ["stopped", "paused", "running"]}
#     }, {"_id": 0}).to_list(1000)
#
#     # Sum durations from all timelogs
#     for log in all_timelogs:
#         status = log.get('status', 'stopped')
#
#         if status == 'stopped' or status == 'paused':
#             # For stopped/paused timers, use stored duration
#             stored_duration = log.get('duration', 0)
#             if stored_duration:
#                 consumed += float(stored_duration)
#
#         elif status == 'running':
#             # For running timers, need stored duration (from pause/resume) + current running time
#             stored_duration = float(log.get('duration', 0) or 0)
#
#             # Calculate current running duration from start_time
#             if log.get('start_time'):
#                 start_time = log.get('start_time')
#                 if isinstance(start_time, str):
#                     start_time = datetime.fromisoformat(start_time.replace('Z', '+00:00'))
#                     if not start_time.tzinfo:
#                         start_time = start_time.replace(tzinfo=timezone.utc)
#                 elif not start_time.tzinfo:
#                     start_time = start_time.replace(tzinfo=timezone.utc)
#
#                 current_running = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
#                 consumed += stored_duration + current_running
#             else:
#                 # No start_time, only use stored duration
#                 consumed += stored_duration
#
#     return round(consumed, 2)  # Round to 2 decimal places for consistency
#
# @api_router.get("/modules/my-modules")
# async def get_my_modules(current_user: User = Depends(get_current_user)):
#     modules = await db.modules.find({"assigned_to": current_user.id}, {"_id": 0}).to_list(1000)
#
#     # Calculate consumed hours for each module from actual timelogs (ensures accuracy)
#     for module in modules:
#         # Recalculate consumed hours from timelogs to ensure accuracy
#         consumed_hours = await calculate_module_consumed_hours(module['id'], current_user.id)
#
#         # Calculate remaining hours: allocated - consumed
#         remaining = module['allocated_hours'] - consumed_hours
#         module['remaining_hours'] = max(0, round(remaining, 2))
#
#         # Update consumed_hours in response (from actual calculation)
#         module['consumed_hours'] = consumed_hours
#
#         # Get project name
#         project = await db.projects.find_one({"id": module['project_id']}, {"_id": 0})
#         module['project_name'] = project['name'] if project else "Unknown"
#
#     return modules
#
# @api_router.get("/modules/{module_id}/can-start-timer")
# async def can_start_timer_on_module(module_id: str, current_user: User = Depends(get_current_user)):
#     module = await db.modules.find_one({"id": module_id}, {"_id": 0})
#     if not module:
#         raise HTTPException(status_code=404, detail="Module not found")
#
#     if module['assigned_to'] != current_user.id:
#         raise HTTPException(status_code=403, detail="Module not assigned to you")
#
#     # Calculate remaining hours (no pending hours - all hours are automatically counted)
#     remaining = module['allocated_hours'] - module.get('consumed_hours', 0)
#
#     # Check for pending estimation request
#     pending_request = await db.estimation_requests.find_one({
#         "module_id": module_id,
#         "user_id": current_user.id,
#         "status": "pending"
#     }, {"_id": 0})
#
#     # Can start if has remaining hours, even with pending request
#     # Only block if no remaining hours AND has pending request
#     can_start = remaining > 0
#     reason = None
#
#     if remaining <= 0:
#         if pending_request:
#             reason = "Cannot start timer. You have a pending estimation request for this module and no remaining hours available"
#         else:
#             reason = "No hours remaining"
#
#     return {
#         "can_start": can_start,
#         "remaining_hours": max(0, remaining),
#         "reason": reason
#     }
#
# # ============== WEBSOCKET ==============
#
# @app.websocket("/ws/{user_id}")
# async def websocket_endpoint(websocket: WebSocket, user_id: str):
#     await manager.connect(websocket, user_id)
#     try:
#         while True:
#             data = await websocket.receive_json()
#
#             if data['type'] == 'typing':
#                 await manager.broadcast({
#                     "type": "typing",
#                     "user_id": user_id,
#                     "stream_id": data.get('stream_id'),
#                     "topic": data.get('topic')
#                 }, exclude_user=user_id)
#
#             elif data['type'] == 'presence':
#                 manager.user_presence[user_id] = data['status']
#                 await manager.broadcast_presence(user_id, data['status'])
#
#     except WebSocketDisconnect:
#         manager.disconnect(user_id)
#         await manager.broadcast_presence(user_id, "offline")
#
# # ============== STARTUP EVENT ==============
#
# @app.on_event("startup")
# async def startup_event():
#     await init_ceo_user()
#
#     # Ensure unique compound index on attendance (user_id, date) to prevent duplicates
#     try:
#         await db.attendance.create_index([("user_id", 1), ("date", 1)], unique=True)
#         logger.info("✅ Verified unique compound index on attendance (user_id, date)")
#     except Exception as e:
#         logger.warning(f"Could not create unique index on attendance: {e}")
#
#     # Clean up old pending_hours data from database (one-time migration)
#     try:
#         # Set all pending_hours to 0 in modules collection
#         result = await db.modules.update_many(
#             {},
#             {"$set": {"pending_hours": 0}}
#         )
#         if result.modified_count > 0:
#             logger.info(f"Cleaned up pending_hours from {result.modified_count} modules")
#
#         # Clean up old approved_duration/pending_duration fields from timelogs
#         # These are from the old approval system - remove them
#         result2 = await db.timelogs.update_many(
#             {"$or": [{"approved_duration": {"$exists": True}}, {"pending_duration": {"$exists": True}}]},
#             {"$unset": {"approved_duration": "", "pending_duration": "", "approval_status": ""}}
#         )
#         if result2.modified_count > 0:
#             logger.info(f"Cleaned up old approval fields from {result2.modified_count} timelogs")
#     except Exception as e:
#         logger.warning(f"Could not clean up old data: {e}")
#
#     # Start the scheduler
#     scheduler.start()
#
#     # Auto-logout removed - users will only logout manually
#
#     # Schedule auto-lunch break at 2:00 PM IST (14:00 IST = 8:30 UTC)
#     # IST is UTC+5:30, so 2:00 PM IST is 8:30 UTC
#     scheduler.add_job(
#         auto_lunch_break,
#         CronTrigger(hour=8, minute=30, timezone=pytz.UTC),
#         id='auto_lunch_break',
#         replace_existing=True
#     )
#
#     # Schedule module hours check every 5 minutes
#     # This checks running timers and stops them when module hours are exhausted
#     from apscheduler.triggers.interval import IntervalTrigger
#     scheduler.add_job(
#         check_and_stop_exhausted_timers,
#         IntervalTrigger(minutes=5),
#         id='check_module_hours',
#         replace_existing=True
#     )
#
#     logger.info("Scheduler started. Auto-logout disabled - users logout manually only")
#     logger.info("Lunch break auto-stop scheduled for 2:00 PM IST (8:30 UTC)")
#     logger.info("Module hours check scheduled every 5 minutes")
#
# # Include router
# app.include_router(api_router)
#
# @app.on_event("shutdown")
# async def shutdown_db_client():
#     scheduler.shutdown()
#     client.close()
