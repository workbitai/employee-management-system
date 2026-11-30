from typing import List, Optional
from fastapi import APIRouter, Depends, Query, Request, UploadFile, File, Form, HTTPException, status
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User
from models.chat import ChatStream, DeleteMessagesRequest
from controllers.chat_controller import ChatController
from utils.security import get_current_user

router = APIRouter(prefix="/chat", tags=["Chat & Messaging"])

# ==================== DIRECT MESSAGES (DM) ====================

@router.get("/dm/conversations")
def get_conversations(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ChatController.get_conversations(current_user, db)

@router.get("/dm/{other_user_id}")
def get_direct_messages(
    other_user_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return ChatController.get_direct_messages(other_user_id, current_user, db)

@router.post("/dm")
async def send_direct_message(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    """Handles sending DM via either multipart/form-data (with attachments) or JSON"""
    content_type = request.headers.get("content-type", "")
    
    receiver_id = None
    message_text = ""
    reply_to = None
    forwarded_from = None
    files: List[UploadFile] = []

    if "multipart/form-data" in content_type:
        form = await request.form()
        receiver_id = form.get("receiver_id")
        message_text = form.get("message_text", "")
        reply_to = form.get("reply_to")
        forwarded_from = form.get("forwarded_from")
        # Extract files
        for v in form.getlist("files"):
            if isinstance(v, UploadFile) and v.filename:
                files.append(v)
    else:
        try:
            body = await request.json()
            receiver_id = body.get("receiver_id")
            message_text = body.get("message_text", "")
            reply_to = body.get("reply_to")
            forwarded_from = body.get("forwarded_from")
        except Exception:
            pass

    return await ChatController.send_direct_message(
        current_user=current_user,
        db=db,
        receiver_id=receiver_id,
        message_text=message_text,
        reply_to=reply_to,
        forwarded_from=forwarded_from,
        files=files
    )

@router.post("/dm/{message_id}/forward")
async def forward_dm(
    message_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    content_type = request.headers.get("content-type", "")
    target_user_id = None
    if "multipart/form-data" in content_type:
        form = await request.form()
        target_user_id = form.get("target_user_id")
    else:
        body = await request.json()
        target_user_id = body.get("target_user_id")

    if not target_user_id:
        raise HTTPException(status_code=422, detail="target_user_id required")
    return await ChatController.forward_dm(message_id, target_user_id, current_user, db)

@router.put("/dm/{message_id}/react")
async def react_to_dm(
    message_id: str,
    reaction: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    emoji = reaction.get("emoji")
    if not emoji:
        raise HTTPException(status_code=400, detail="emoji is required")
    return await ChatController.react_to_dm(message_id, emoji, current_user, db)

@router.delete("/dm/delete")
def delete_direct_messages(
    request: DeleteMessagesRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    return ChatController.delete_direct_messages(request.message_ids, current_user, db)

# ==================== CHAT FILES ====================

@router.get("/files/{filename}")
def get_chat_file(filename: str):
    return ChatController.get_chat_file(filename)

# ==================== STREAMS / CHANNELS ====================

@router.get("/streams")
def list_streams(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ChatController.list_streams(current_user, db)

@router.post("/streams")
def create_stream(data: ChatStream, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ChatController.create_stream(data, current_user, db)

@router.post("/streams/{stream_id}/add-user")
def add_user_to_stream(
    stream_id: str,
    user_id: str = Query(None),
    request: Request = None,
    db: Session = Depends(get_db)
):
    return ChatController.add_user_to_stream(stream_id, user_id, db)

@router.post("/streams/{stream_id}/remove-user")
def remove_user_from_stream(
    stream_id: str,
    user_id: str = Query(None),
    db: Session = Depends(get_db)
):
    return ChatController.remove_user_from_stream(stream_id, user_id, db)

@router.delete("/streams/{stream_id}")
def delete_stream(stream_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ChatController.delete_stream(stream_id, current_user, db)

# ==================== STREAM MESSAGES ====================

@router.get("/messages/{stream_id}/topics")
def get_stream_topics(stream_id: str, db: Session = Depends(get_db)):
    return ChatController.get_stream_topics(stream_id, db)

@router.get("/messages")
def get_stream_messages(
    stream_id: str = Query(...),
    topic: Optional[str] = Query(None),
    db: Session = Depends(get_db)
):
    return ChatController.get_stream_messages(stream_id, topic, db)

@router.post("/messages")
async def send_stream_message(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    content_type = request.headers.get("content-type", "")
    stream_id = None
    topic = "general"
    message_text = ""
    reply_to = None
    files: List[UploadFile] = []

    if "multipart/form-data" in content_type:
        form = await request.form()
        stream_id = form.get("stream_id")
        topic = form.get("topic", "general")
        message_text = form.get("message_text", "")
        reply_to = form.get("reply_to")
        for v in form.getlist("files"):
            if isinstance(v, UploadFile) and v.filename:
                files.append(v)
    else:
        body = await request.json()
        stream_id = body.get("stream_id")
        topic = body.get("topic", "general")
        message_text = body.get("message_text", "")
        reply_to = body.get("reply_to")

    if not stream_id:
        raise HTTPException(status_code=422, detail="stream_id is required")

    return await ChatController.send_stream_message(
        stream_id=stream_id,
        current_user=current_user,
        db=db,
        message_text=message_text,
        topic=topic,
        reply_to=reply_to,
        files=files
    )

@router.post("/messages/{message_id}/mark-read")
def mark_message_read(message_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return ChatController.mark_message_read(message_id, current_user, db)

@router.put("/messages/{message_id}/react")
async def react_to_stream_message(
    message_id: str,
    reaction: dict,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    emoji = reaction.get("emoji")
    if not emoji:
        raise HTTPException(status_code=400, detail="emoji is required")
    return await ChatController.react_to_stream_message(message_id, emoji, current_user, db)

@router.post("/messages/{message_id}/forward")
async def forward_stream_message(
    message_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    content_type = request.headers.get("content-type", "")
    target_stream_id = None
    topic = "general"
    if "multipart/form-data" in content_type:
        form = await request.form()
        target_stream_id = form.get("target_stream_id")
        topic = form.get("topic", "general")
    else:
        body = await request.json()
        target_stream_id = body.get("target_stream_id")
        topic = body.get("topic", "general")

    if not target_stream_id:
        raise HTTPException(status_code=422, detail="target_stream_id required")
    return await ChatController.forward_stream_message(message_id, target_stream_id, topic, current_user, db)

@router.post("/messages/{message_id}/forward-to-dm")
async def forward_stream_message_to_dm(
    message_id: str,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    content_type = request.headers.get("content-type", "")
    target_user_id = None
    if "multipart/form-data" in content_type:
        form = await request.form()
        target_user_id = form.get("target_user_id")
    else:
        body = await request.json()
        target_user_id = body.get("target_user_id")

    if not target_user_id:
        raise HTTPException(status_code=422, detail="target_user_id required")
    return await ChatController.forward_stream_message_to_dm(message_id, target_user_id, current_user, db)
