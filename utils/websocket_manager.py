import logging
from datetime import datetime, timezone
from typing import Dict, Optional, Any
from fastapi import WebSocket

logger = logging.getLogger("bitai.websocket")

class ConnectionManager:
    def __init__(self):
        self.active_connections: Dict[str, WebSocket] = {}
        self.user_presence: Dict[str, str] = {}  # user_id -> status (online/away/offline)

    async def connect(self, websocket: WebSocket, user_id: str):
        await websocket.accept()
        self.active_connections[user_id] = websocket
        self.user_presence[user_id] = "online"
        await self.broadcast_presence(user_id, "online")
        logger.info(f"WebSocket connected for user: {user_id}")

    def disconnect(self, user_id: str):
        if user_id in self.active_connections:
            del self.active_connections[user_id]
        self.user_presence[user_id] = "offline"
        logger.info(f"WebSocket disconnected for user: {user_id}")

    async def send_personal_message(self, message: dict, user_id: str):
        if user_id in self.active_connections:
            try:
                await self.active_connections[user_id].send_json(clean_for_websocket(message))
            except Exception as e:
                logger.error(f"WebSocket send to {user_id} failed: {e}")
                self.disconnect(user_id)

    async def broadcast(self, message: dict, exclude_user: Optional[str] = None):
        cleaned = clean_for_websocket(message)
        for user_id, connection in list(self.active_connections.items()):
            if user_id != exclude_user:
                try:
                    await connection.send_json(cleaned)
                except Exception:
                    self.disconnect(user_id)

    async def broadcast_presence(self, user_id: str, status: str):
        message = {
            "type": "presence_update",
            "user_id": user_id,
            "status": status,
            "timestamp": datetime.now(timezone.utc).isoformat()
        }
        await self.broadcast(message)

manager = ConnectionManager()

def clean_for_websocket(data: Any) -> Any:
    """Recursively convert datetime and non-JSON-serializable objects to strings/primitives"""
    if isinstance(data, dict):
        cleaned = {}
        for k, v in data.items():
            if k == '_id':
                continue
            cleaned[k] = clean_for_websocket(v)
        return cleaned
    elif isinstance(data, list):
        return [clean_for_websocket(item) for item in data]
    elif isinstance(data, datetime):
        return data.isoformat()
    return data
