#!/usr/bin/env python3
"""
Auto-logout cron job - runs at midnight IST (00:00 Asia/Kolkata)
Automatically logs out users with running timers and marks them as pending
"""

import os
import sys
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path
import asyncio

# Load environment
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

async def auto_logout_midnight():
    """Auto-logout all users with running timers at midnight"""
    
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    try:
        # Find all running timers
        running_timers = await db.timelogs.find({"status": "running"}, {"_id": 0}).to_list(1000)
        
        if not running_timers:
            print(f"[{datetime.now()}] No running timers found.")
            return
        
        print(f"[{datetime.now()}] Found {len(running_timers)} running timers. Auto-stopping...")
        
        for timer in running_timers:
            # Calculate duration
            start_time_str = timer['start_time']
            if isinstance(start_time_str, str):
                start_time = datetime.fromisoformat(start_time_str)
            else:
                start_time = start_time_str
            
            duration = (datetime.now(timezone.utc) - start_time).total_seconds() / 3600
            
            # Get user to check role
            user = await db.users.find_one({"id": timer['user_id']}, {"_id": 0})
            
            # Determine approval status and split duration
            approval_status = "pending"
            approved_by = None
            approved_at = None
            approved_duration = 0.0
            pending_duration = 0.0
            
            # Auto-approve for roles without project/module
            if not timer.get('module_id') and user and user.get('role') in ['manager', 'ceo', 'qa_tester']:
                approval_status = "approved"
                approved_by = timer['user_id']
                approved_at = datetime.now(timezone.utc).isoformat()
                approved_duration = duration
            elif timer.get('module_id'):
                # Get module to check remaining hours
                module = await db.modules.find_one({"id": timer['module_id']}, {"_id": 0})
                if module:
                    allocated = module.get('allocated_hours', 0)
                    consumed = module.get('consumed_hours', 0)
                    pending = module.get('pending_hours', 0)
                    remaining_hours = allocated - consumed - pending
                    
                    if remaining_hours > 0:
                        # Auto-approve time within budget
                        approved_duration = min(duration, remaining_hours)
                        pending_duration = max(0, duration - remaining_hours)
                        
                        if approved_duration > 0:
                            approval_status = "approved"
                            approved_by = timer['user_id']
                            approved_at = datetime.now(timezone.utc).isoformat()
                    else:
                        # No remaining hours - all goes to pending
                        pending_duration = duration
                        approval_status = "pending"
            else:
                # No module, regular user - goes to pending
                pending_duration = duration
            
            # Stop timer with appropriate approval status
            update_data = {
                "status": "stopped",
                "duration": duration,
                "end_time": datetime.now(timezone.utc).isoformat(),
                "stop_reason": "auto-midnight-logout",
                "approval_status": approval_status,
                "approved_duration": approved_duration,
                "pending_duration": pending_duration
            }
            
            if approved_by:
                update_data["approved_by"] = approved_by
                update_data["approved_at"] = approved_at
            
            await db.timelogs.update_one(
                {"id": timer['id']},
                {"$set": update_data}
            )
            
            # Update module hours
            if timer.get('module_id'):
                module_updates = {}
                if approved_duration > 0:
                    module_updates["consumed_hours"] = approved_duration
                if pending_duration > 0:
                    module_updates["pending_hours"] = pending_duration
                    
                if module_updates:
                    await db.modules.update_one(
                        {"id": timer['module_id']},
                        {"$inc": module_updates}
                    )
            
            # Log audit trail
            audit = {
                "id": str(os.urandom(16).hex()),
                "event_type": "auto-midnight-logout",
                "user_id": timer['user_id'],
                "performed_by": None,
                "details": {
                    "timelog_id": timer['id'],
                    "duration": duration,
                    "approval_status": approval_status,
                    "timestamp": datetime.now(timezone.utc).isoformat()
                },
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            await db.audit_logs.insert_one(audit)
            
            status_text = "auto-approved" if approval_status == "approved" else "pending approval"
            print(f"  - Stopped timer for user {timer['user_id']}, duration: {duration:.2f}h ({status_text})")
        
        print(f"[{datetime.now()}] Auto-logout completed successfully.")
        
    except Exception as e:
        print(f"[{datetime.now()}] ERROR: {str(e)}", file=sys.stderr)
        raise
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(auto_logout_midnight())
