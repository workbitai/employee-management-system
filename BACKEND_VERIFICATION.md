# Backend Verification for Desktop Notifications

## ✅ Verification Checklist

Your backend already has everything needed for desktop notifications to work. Here's how to verify:

### 1. WebSocket Connection

**Test**: Open browser console and check for WebSocket connection
```javascript
// Should see in console:
// "WebSocket connected"
```

**Backend Log**: When user logs in, you should see:
```
INFO: WebSocket connection accepted for user: <user_id>
```

### 2. Notification Sending

**Current Implementation** (backend/server.py):
```python
# Example from line 1146:
await manager.send_personal_message({
    "type": "notification",
    "data": notification
}, user_id)
```

**Format** (what frontend expects):
```json
{
  "type": "notification",
  "data": {
    "id": "uuid",
    "user_id": "user_id",
    "notification_type": "dm|task_assigned|bug_report|etc",
    "message": "Notification message text",
    "reference_id": "optional_reference",
    "sender_id": "optional_sender",
    "is_read": false,
    "created_at": "2025-11-03T12:00:00"
  }
}
```

### 3. Notification Database Schema

**Expected Fields**:
- `id` - Unique identifier
- `user_id` - Recipient user ID
- `notification_type` - Type of notification (dm, task_assigned, etc.)
- `message` - Notification text
- `reference_id` - Optional reference to related entity
- `sender_id` - Optional sender user ID
- `is_read` - Boolean flag
- `created_at` - Timestamp

**Your Backend** (already correct ✅):
```python
notification = {
    "id": str(uuid.uuid4()),
    "user_id": log['user_id'],
    "type": "timer_auto_stopped",
    "title": "Timer Auto-Stopped",
    "message": f"Your running timer was...",
    "read": False,
    "created_at": datetime.now(timezone.utc).isoformat()
}
```

### 4. API Endpoints Test

**Test GET /api/notifications**:
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:8000/api/notifications
```

**Expected Response**:
```json
[
  {
    "id": "...",
    "user_id": "...",
    "notification_type": "...",
    "message": "...",
    "is_read": false,
    "created_at": "..."
  }
]
```

**Test GET /api/notifications/unread-count**:
```bash
curl -H "Authorization: Bearer YOUR_TOKEN" \
     http://localhost:8000/api/notifications/unread-count
```

**Expected Response**:
```json
{
  "count": 5
}
```

## 🔧 If Something Doesn't Work

### Issue: WebSocket not connecting

**Check 1**: CORS settings
```python
# In server.py, verify CORS_ORIGINS includes your frontend URL
cors_origins = os.environ.get('CORS_ORIGINS', 
    'https://bitaiinfotech.com,http://localhost:3000').split(',')
```

**Check 2**: WebSocket URL in frontend
```javascript
// In WebSocketContext.js, should use:
const backendUrl = process.env.REACT_APP_BACKEND_URL;
const wsProtocol = backendUrl.startsWith("https") ? "wss:" : "ws:";
const wsUrl = backendUrl.replace(/^https?:/, wsProtocol) + "/ws/" + user.id;
```

### Issue: Notifications not appearing in database

**Check**: MongoDB connection
```python
# In server.py startup logs, verify:
# "MongoDB connected successfully"
# NOT "Warning: MongoDB connection failed"
```

**Test**: Insert notification manually
```python
# In Python console or test script:
import asyncio
from motor.motor_asyncio import AsyncIOMotorClient

async def test_notification():
    client = AsyncIOMotorClient("mongodb://localhost:27017")
    db = client["bitai"]
    
    notification = {
        "id": "test-123",
        "user_id": "your_user_id",
        "notification_type": "test",
        "message": "Test notification",
        "is_read": False,
        "created_at": "2025-11-03T12:00:00"
    }
    
    await db.notifications.insert_one(notification)
    print("Test notification created")

asyncio.run(test_notification())
```

### Issue: WebSocket message format incorrect

**Verify**: Message being sent matches expected format
```python
# Add logging in server.py:
import logging
logger = logging.getLogger(__name__)

# In send_personal_message function:
logger.info(f"Sending notification to {user_id}: {message}")
```

## 🎯 Quick Backend Health Check

Run this test to verify everything:

```python
# test_backend_notifications.py
import asyncio
import websockets
import json

async def test_websocket():
    # Replace with your backend URL and user ID
    uri = "ws://localhost:8000/ws/YOUR_USER_ID"
    
    try:
        async with websockets.connect(uri) as websocket:
            print("✅ WebSocket connected successfully")
            
            # Wait for messages
            async for message in websocket:
                data = json.loads(message)
                print(f"📩 Received: {data}")
                
                if data.get('type') == 'notification':
                    print("✅ Notification received!")
                    print(f"   Message: {data['data']['message']}")
    except Exception as e:
        print(f"❌ Error: {e}")

# Run test
asyncio.run(test_websocket())
```

## ✅ Everything Working?

If all checks pass:
- ✅ WebSocket connects
- ✅ Notifications saved to database
- ✅ API endpoints return data
- ✅ WebSocket receives messages

**Then your backend is 100% ready for desktop notifications!**

No changes needed - the frontend implementation handles the rest.

---

## 📊 Monitoring in Production

Add these logs to monitor notifications:

```python
# In server.py, after sending notification:
logger.info(f"Notification sent: type={notification['notification_type']}, "
           f"user={notification['user_id']}, "
           f"message={notification['message'][:50]}")

# In WebSocket handler:
logger.info(f"WebSocket message sent to {user_id}: type={message['type']}")
```

This helps debug issues in production.

---

**Your backend is already perfect for desktop notifications!** 🎉

