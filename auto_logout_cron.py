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
            
            # Stop timer and mark as pending
            await db.timelogs.update_one(
                {"id": timer['id']},
                {"$set": {
                    "status": "stopped",
                    "duration": duration,
                    "end_time": datetime.now(timezone.utc).isoformat(),
                    "stop_reason": "auto-midnight-logout",
                    "approval_status": "pending"
                }}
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
                    "timestamp": datetime.now(timezone.utc).isoformat()
                },
                "timestamp": datetime.now(timezone.utc).isoformat()
            }
            await db.audit_logs.insert_one(audit)
            
            print(f"  - Stopped timer for user {timer['user_id']}, duration: {duration:.2f}h")
        
        print(f"[{datetime.now()}] Auto-logout completed successfully.")
        
    except Exception as e:
        print(f"[{datetime.now()}] ERROR: {str(e)}", file=sys.stderr)
        raise
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(auto_logout_midnight())
