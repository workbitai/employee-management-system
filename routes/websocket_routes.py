from fastapi import APIRouter, WebSocket, WebSocketDisconnect
from utils.websocket_manager import manager

router = APIRouter(tags=["WebSocket"])

@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: str):
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_json()
            if not isinstance(data, dict):
                continue

            msg_type = data.get('type')
            if msg_type == 'typing':
                await manager.broadcast({
                    "type": "typing",
                    "user_id": user_id,
                    "stream_id": data.get('stream_id'),
                    "topic": data.get('topic')
                }, exclude_user=user_id)

            elif msg_type == 'presence':
                status = data.get('status', 'online')
                manager.user_presence[user_id] = status
                await manager.broadcast_presence(user_id, status)

    except WebSocketDisconnect:
        manager.disconnect(user_id)
        await manager.broadcast_presence(user_id, "offline")
