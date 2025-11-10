#!/usr/bin/env python3
"""
Quick script to test work hours data and verify calculations
Run this to see what data is in your database
"""

import os
import sys
import asyncio
from datetime import datetime, timezone
from motor.motor_asyncio import AsyncIOMotorClient
from dotenv import load_dotenv
from pathlib import Path

# Load environment
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

async def test_work_hours():
    """Test and display work hours data"""
    
    # Connect to MongoDB
    mongo_url = os.environ['MONGO_URL']
    client = AsyncIOMotorClient(mongo_url)
    db = client[os.environ['DB_NAME']]
    
    try:
        print("\n=== WORK HOURS DATA TEST ===\n")
        
        # Get current month
        now = datetime.now(timezone.utc)
        year = now.year
        month = now.month
        day = now.day
        
        print(f"Testing for: {year}-{month:02d} (Today is day {day})")
        print("-" * 60)
        
        # Get all timelogs for this month
        start_of_month = datetime(year, month, 1).replace(tzinfo=timezone.utc)
        end_of_month = datetime(year, month, 30, 23, 59, 59).replace(tzinfo=timezone.utc)
        
        timelogs = await db.timelogs.find({
            "start_time": {
                "$gte": start_of_month.isoformat(),
                "$lte": end_of_month.isoformat()
            }
        }, {"_id": 0}).to_list(1000)
        
        print(f"\nTotal timelogs found: {len(timelogs)}")
        
        # Group by day
        daily_data = {}
        for log in timelogs:
            start_time = datetime.fromisoformat(log['start_time'])
            log_day = start_time.day
            
            if log_day not in daily_data:
                daily_data[log_day] = {
                    'count': 0,
                    'duration': 0,
                    'status_counts': {}
                }
            
            daily_data[log_day]['count'] += 1
            
            if log['status'] == 'stopped':
                duration = log.get('duration', 0)
                daily_data[log_day]['duration'] += duration
            elif log['status'] == 'running':
                start = datetime.fromisoformat(log['start_time'])
                elapsed = (datetime.now(timezone.utc) - start).total_seconds() / 3600
                daily_data[log_day]['duration'] += elapsed
            
            status = log.get('status', 'unknown')
            daily_data[log_day]['status_counts'][status] = daily_data[log_day]['status_counts'].get(status, 0) + 1
        
        # Display by day
        print("\n" + "=" * 60)
        print(f"{'Day':<6} {'Count':<8} {'Duration':<12} {'Status Breakdown'}")
        print("=" * 60)
        
        for log_day in sorted(daily_data.keys()):
            data = daily_data[log_day]
            status_str = ", ".join([f"{k}:{v}" for k, v in data['status_counts'].items()])
            duration_str = f"{data['duration']:.2f}h"
            marker = " <- TODAY" if log_day == day else ""
            print(f"Day {log_day:<3} {data['count']:<8} {duration_str:<12} {status_str}{marker}")
        
        print("=" * 60)
        
        # Check for problematic fields
        print("\n=== CHECKING FOR OLD FIELDS ===")
        
        with_old_fields = await db.timelogs.count_documents({
            "$or": [
                {"approved_duration": {"$exists": True}},
                {"pending_duration": {"$exists": True}}
            ]
        })
        
        print(f"Timelogs with old approval fields: {with_old_fields}")
        
        if with_old_fields > 0:
            print("⚠️  WARNING: Found timelogs with old approval/pending fields!")
            print("   These should be cleaned up on server restart.")
        
        # Check modules
        modules_with_pending = await db.modules.count_documents({"pending_hours": {"$gt": 0}})
        print(f"Modules with pending_hours > 0: {modules_with_pending}")
        
        if modules_with_pending > 0:
            print("⚠️  WARNING: Found modules with pending hours!")
            print("   These should be cleaned up on server restart.")
        
        print("\n" + "=" * 60)
        print("✅ Test complete! Restart your server to apply cleanups.")
        print("=" * 60 + "\n")
        
    except Exception as e:
        print(f"ERROR: {str(e)}")
        import traceback
        traceback.print_exc()
    finally:
        client.close()

if __name__ == "__main__":
    asyncio.run(test_work_hours())

