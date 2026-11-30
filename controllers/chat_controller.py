import os
import re
import uuid
import logging
from pathlib import Path
from typing import List, Optional, Dict, Any
from datetime import datetime, timezone
from fastapi import HTTPException, status, UploadFile, Request
from fastapi.responses import FileResponse
from sqlalchemy.orm import Session
from models.chat import (
    ChatStreamModel, ChatMessageModel, DirectMessageModel, ChatGroupModel, GroupMessageModel,
    ChatStream, ChatMessage, DirectMessage, ChatGroup, GroupMessage, DeleteMessagesRequest
)
from models.notification import NotificationModel
from models.user import UserModel, UserRole, User
from utils.websocket_manager import manager

logger = logging.getLogger("bitai.chat")

UPLOAD_DIR = Path(__file__).resolve().parent.parent / "uploads" / "chat_files"
UPLOAD_DIR.mkdir(parents=True, exist_ok=True)

class ChatController:
    # --- DIRECT MESSAGES (DM) ---
    @staticmethod
    def get_conversations(current_user: User, db: Session) -> List[dict]:
        """Fetch list of all conversations for current_user with last message and unread count"""
        sent_to = db.query(DirectMessageModel.receiver_id).filter(
            DirectMessageModel.sender_id == current_user.id,
            DirectMessageModel.is_deleted == False
        ).distinct().all()
        received_from = db.query(DirectMessageModel.sender_id).filter(
            DirectMessageModel.receiver_id == current_user.id,
            DirectMessageModel.is_deleted == False
        ).distinct().all()

        user_ids = {r[0] for r in sent_to if r[0]}.union({r[0] for r in received_from if r[0]})
        conversations = []

        for uid in user_ids:
            if not uid or uid == current_user.id:
                continue

            user = db.query(UserModel).filter(UserModel.id == uid).first()
            if not user:
                continue

            # Fetch last message
            last_msg = db.query(DirectMessageModel).filter(
                DirectMessageModel.is_deleted == False,
                (
                    (DirectMessageModel.sender_id == current_user.id) & (DirectMessageModel.receiver_id == uid)
                ) | (
                    (DirectMessageModel.sender_id == uid) & (DirectMessageModel.receiver_id == current_user.id)
                )
            ).order_by(DirectMessageModel.timestamp.desc()).first()

            last_msg_time = last_msg.timestamp.isoformat() if last_msg and last_msg.timestamp else None
            last_msg_text = ""
            last_msg_sender = None

            if last_msg:
                if last_msg.message_text and last_msg.message_text.strip():
                    last_msg_text = last_msg.message_text
                elif last_msg.attachments and len(last_msg.attachments) > 0:
                    last_msg_text = "📎 File attachment"

                if last_msg.sender_id == current_user.id:
                    last_msg_sender = "You"
                else:
                    last_msg_sender = user.name

            # Unread count
            unread_count = db.query(DirectMessageModel).filter(
                DirectMessageModel.sender_id == uid,
                DirectMessageModel.receiver_id == current_user.id,
                DirectMessageModel.is_read == False,
                DirectMessageModel.is_deleted == False
            ).count()

            conversations.append({
                "user_id": user.id,
                "user_name": user.name,
                "user": user.to_dict(),
                "last_message_time": last_msg_time,
                "last_message_text": last_msg_text,
                "last_message_sender": last_msg_sender,
                "unread_count": unread_count
            })

        # Sort: unread first, then newest message first
        def sort_key(c):
            unread = -(c.get("unread_count") or 0)
            t_str = c.get("last_message_time")
            t_val = 0
            if t_str:
                try:
                    dt = datetime.fromisoformat(t_str.replace("Z", "+00:00"))
                    t_val = -dt.timestamp()
                except Exception:
                    t_val = 0
            return (unread, t_val)

        conversations.sort(key=sort_key)
        return conversations

    @staticmethod
    def get_direct_messages(other_user_id: str, current_user: User, db: Session) -> List[dict]:
        """Get all messages between current_user and other_user_id, mark unread as read"""
        messages = db.query(DirectMessageModel).filter(
            DirectMessageModel.is_deleted == False,
            (
                (DirectMessageModel.sender_id == current_user.id) & (DirectMessageModel.receiver_id == other_user_id)
            ) | (
                (DirectMessageModel.sender_id == other_user_id) & (DirectMessageModel.receiver_id == current_user.id)
            )
        ).order_by(DirectMessageModel.timestamp.asc()).all()

        now = datetime.now(timezone.utc)
        marked_read = False
        for m in messages:
            if m.receiver_id == current_user.id and not m.is_read:
                m.is_read = True
                m.read_at = now
                marked_read = True

        if marked_read:
            db.commit()

        return [m.to_dict() for m in messages]

    @staticmethod
    async def send_direct_message(
        current_user: User,
        db: Session,
        receiver_id: str,
        message_text: str = "",
        reply_to: Optional[str] = None,
        forwarded_from: Optional[str] = None,
        files: Optional[List[UploadFile]] = None
    ) -> dict:
        """Create and send a direct message, handle attachments and notifications"""
        if not receiver_id:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="receiver_id is required")

        attachments = []
        if files:
            for file in files:
                if file and file.filename:
                    orig_name = file.filename
                    safe_orig = re.sub(r'[^a-zA-Z0-9_.-]', '_', orig_name)
                    unique_name = f"{uuid.uuid4()}-{safe_orig}"
                    f_path = UPLOAD_DIR / unique_name
                    content = await file.read()
                    with open(f_path, "wb") as f_out:
                        f_out.write(content)
                    attachments.append({
                        "filename": unique_name,
                        "original_name": orig_name
                    })

        if not message_text and len(attachments) == 0:
            raise HTTPException(status_code=status.HTTP_422_UNPROCESSABLE_ENTITY, detail="message_text or files required")

        reply_to_text = None
        reply_to_sender = None
        if reply_to:
            orig = db.query(DirectMessageModel).filter(DirectMessageModel.id == reply_to).first()
            if orig:
                reply_to_text = (orig.message_text or "")[:100]
                if orig.sender_id == current_user.id:
                    reply_to_sender = "You"
                else:
                    u = db.query(UserModel).filter(UserModel.id == orig.sender_id).first()
                    reply_to_sender = u.name if u else "Them"

        new_dm = DirectMessageModel(
            sender_id=current_user.id,
            receiver_id=receiver_id,
            message_text=message_text or "",
            attachments=attachments,
            reply_to=reply_to,
            reply_to_text=reply_to_text,
            reply_to_sender=reply_to_sender,
            forwarded_from=forwarded_from,
            is_forwarded=bool(forwarded_from),
            reactions=[],
            timestamp=datetime.now(timezone.utc)
        )
        db.add(new_dm)
        db.commit()
        db.refresh(new_dm)

        dm_dict = new_dm.to_dict()

        # Create notification for receiver
        if receiver_id != current_user.id:
            notif = NotificationModel(
                user_id=receiver_id,
                sender_id=current_user.id,
                sender_name=current_user.name,
                notification_type="dm",
                message=f"New message from {current_user.name}",
                reference_id=new_dm.id
            )
            db.add(notif)
            db.commit()
            db.refresh(notif)

            await manager.send_personal_message({
                "type": "notification",
                "data": notif.to_dict()
            }, receiver_id)

        # Real-time WebSocket delivery
        await manager.send_personal_message({
            "type": "dm_message",
            "message": dm_dict
        }, receiver_id)

        if receiver_id != current_user.id:
            await manager.send_personal_message({
                "type": "dm_message",
                "message": dm_dict
            }, current_user.id)

        return dm_dict

    @staticmethod
    async def forward_dm(message_id: str, target_user_id: str, current_user: User, db: Session) -> dict:
        orig = db.query(DirectMessageModel).filter(DirectMessageModel.id == message_id).first()
        if not orig:
            raise HTTPException(status_code=404, detail="Message not found")

        forwarded = DirectMessageModel(
            sender_id=current_user.id,
            receiver_id=target_user_id,
            message_text=orig.message_text,
            attachments=orig.attachments or [],
            forwarded_from=message_id,
            is_forwarded=True,
            reactions=[],
            timestamp=datetime.now(timezone.utc)
        )
        db.add(forwarded)
        db.commit()
        db.refresh(forwarded)

        f_dict = forwarded.to_dict()
        await manager.send_personal_message({"type": "dm_message", "message": f_dict}, target_user_id)
        if target_user_id != current_user.id:
            await manager.send_personal_message({"type": "dm_message", "message": f_dict}, current_user.id)
        return f_dict

    @staticmethod
    async def react_to_dm(message_id: str, emoji: str, current_user: User, db: Session) -> dict:
        msg = db.query(DirectMessageModel).filter(DirectMessageModel.id == message_id).first()
        if not msg:
            raise HTTPException(status_code=404, detail="Message not found")

        reactions = list(msg.reactions or [])
        existing_idx = None
        for idx, r in enumerate(reactions):
            if r.get("user_id") == current_user.id and r.get("emoji") == emoji:
                existing_idx = idx
                break

        if existing_idx is not None:
            reactions.pop(existing_idx)
            action = "removed"
        else:
            reactions.append({
                "emoji": emoji,
                "user_id": current_user.id,
                "user_name": current_user.name
            })
            action = "added"

        msg.reactions = reactions
        db.commit()

        event = {
            "type": "dm_reaction",
            "data": {
                "message_id": message_id,
                "reactions": reactions
            }
        }
        await manager.send_personal_message(event, msg.receiver_id)
        await manager.send_personal_message(event, msg.sender_id)

        return {"message": f"Reaction {action}", "action": action, "reactions": reactions}

    @staticmethod
    def delete_direct_messages(message_ids: List[str], current_user: User, db: Session) -> dict:
        if not message_ids:
            return {"message": "No messages provided", "count": 0}

        msgs = db.query(DirectMessageModel).filter(DirectMessageModel.id.in_(message_ids)).all()
        count = 0
        for m in msgs:
            if current_user.role == UserRole.CEO or m.sender_id == current_user.id:
                m.is_deleted = True
                count += 1
        db.commit()
        return {"message": f"{count} message(s) deleted successfully", "count": count}

    # --- STREAMS / CHANNELS ---
    @staticmethod
    def list_streams(current_user: User, db: Session) -> List[dict]:
        streams = db.query(ChatStreamModel).all()
        user_streams = []
        for s in streams:
            members = s.members or []
            if s.type == "organization" or current_user.id in members or s.created_by == current_user.id:
                user_streams.append(s.to_dict())
        return user_streams

    @staticmethod
    def create_stream(data: ChatStream, current_user: User, db: Session) -> dict:
        members = list(data.members or [])
        if current_user.id not in members:
            members.append(current_user.id)

        stream = ChatStreamModel(
            name=data.name,
            type=data.type or "project",
            description=data.description,
            project_id=data.project_id,
            members=members,
            created_by=current_user.id
        )
        db.add(stream)
        db.commit()
        db.refresh(stream)
        return stream.to_dict()

    @staticmethod
    def add_user_to_stream(stream_id: str, user_id: str, db: Session) -> dict:
        stream = db.query(ChatStreamModel).filter(ChatStreamModel.id == stream_id).first()
        if not stream:
            raise HTTPException(status_code=404, detail="Stream not found")
        members = list(stream.members or [])
        if user_id not in members:
            members.append(user_id)
            stream.members = members
            db.commit()
        return stream.to_dict()

    @staticmethod
    def remove_user_from_stream(stream_id: str, user_id: str, db: Session) -> dict:
        stream = db.query(ChatStreamModel).filter(ChatStreamModel.id == stream_id).first()
        if not stream:
            raise HTTPException(status_code=404, detail="Stream not found")
        members = list(stream.members or [])
        if user_id in members:
            members.remove(user_id)
            stream.members = members
            db.commit()
        return stream.to_dict()

    @staticmethod
    def delete_stream(stream_id: str, current_user: User, db: Session) -> dict:
        stream = db.query(ChatStreamModel).filter(ChatStreamModel.id == stream_id).first()
        if not stream:
            raise HTTPException(status_code=404, detail="Stream not found")
        if current_user.role != UserRole.CEO and stream.created_by != current_user.id:
            raise HTTPException(status_code=403, detail="Not authorized to delete stream")
        db.delete(stream)
        db.commit()
        return {"message": "Stream deleted successfully"}

    @staticmethod
    def get_stream_topics(stream_id: str, db: Session) -> List[dict]:
        messages = db.query(ChatMessageModel).filter(
            ChatMessageModel.stream_id == stream_id,
            ChatMessageModel.is_deleted == False
        ).order_by(ChatMessageModel.timestamp.desc()).all()

        topic_map = {}
        for m in messages:
            t = m.topic or "general"
            if t not in topic_map:
                topic_map[t] = {
                    "topic": t,
                    "last_message": m.timestamp.isoformat() if m.timestamp else None,
                    "count": 0
                }
            topic_map[t]["count"] += 1

        return list(topic_map.values())

    @staticmethod
    def get_stream_messages(stream_id: str, topic: Optional[str], db: Session) -> List[dict]:
        query = db.query(ChatMessageModel).filter(
            ChatMessageModel.stream_id == stream_id,
            ChatMessageModel.is_deleted == False
        )
        if topic:
            query = query.filter(ChatMessageModel.topic == topic)
        messages = query.order_by(ChatMessageModel.timestamp.asc()).all()
        return [m.to_dict() for m in messages]

    @staticmethod
    async def send_stream_message(
        stream_id: str,
        current_user: User,
        db: Session,
        message_text: str = "",
        topic: str = "general",
        reply_to: Optional[str] = None,
        files: Optional[List[UploadFile]] = None
    ) -> dict:
        stream = db.query(ChatStreamModel).filter(ChatStreamModel.id == stream_id).first()
        if not stream:
            raise HTTPException(status_code=404, detail="Stream not found")

        attachments = []
        if files:
            for file in files:
                if file and file.filename:
                    orig_name = file.filename
                    safe_orig = re.sub(r'[^a-zA-Z0-9_.-]', '_', orig_name)
                    unique_name = f"{uuid.uuid4()}-{safe_orig}"
                    f_path = UPLOAD_DIR / unique_name
                    content = await file.read()
                    with open(f_path, "wb") as f_out:
                        f_out.write(content)
                    attachments.append({
                        "filename": unique_name,
                        "original_name": orig_name
                    })

        reply_to_text = None
        reply_to_sender = None
        if reply_to:
            orig = db.query(ChatMessageModel).filter(ChatMessageModel.id == reply_to).first()
            if orig:
                reply_to_text = (orig.message_text or "")[:100]
                reply_to_sender = orig.sender_name

        msg = ChatMessageModel(
            stream_id=stream_id,
            topic=topic or "general",
            sender_id=current_user.id,
            sender_name=current_user.name,
            message_text=message_text or "",
            attachments=attachments,
            mentions=[],
            reactions=[],
            read_by=[current_user.id],
            reply_to=reply_to,
            reply_to_text=reply_to_text,
            reply_to_sender=reply_to_sender,
            timestamp=datetime.now(timezone.utc)
        )
        db.add(msg)
        db.commit()
        db.refresh(msg)

        msg_dict = msg.to_dict()
        for member_id in (stream.members or []):
            if member_id != current_user.id:
                await manager.send_personal_message({
                    "type": "stream_message",
                    "data": msg_dict
                }, member_id)

        return msg_dict

    @staticmethod
    def mark_message_read(message_id: str, current_user: User, db: Session) -> dict:
        msg = db.query(ChatMessageModel).filter(ChatMessageModel.id == message_id).first()
        if msg:
            read_by = list(msg.read_by or [])
            if current_user.id not in read_by:
                read_by.append(current_user.id)
                msg.read_by = read_by
                db.commit()
        return {"message": "Marked as read"}

    @staticmethod
    async def react_to_stream_message(message_id: str, emoji: str, current_user: User, db: Session) -> dict:
        msg = db.query(ChatMessageModel).filter(ChatMessageModel.id == message_id).first()
        if not msg:
            raise HTTPException(status_code=404, detail="Message not found")

        reactions = list(msg.reactions or [])
        existing_idx = None
        for idx, r in enumerate(reactions):
            if r.get("user_id") == current_user.id and r.get("emoji") == emoji:
                existing_idx = idx
                break

        if existing_idx is not None:
            reactions.pop(existing_idx)
            action = "removed"
        else:
            reactions.append({
                "emoji": emoji,
                "user_id": current_user.id,
                "user_name": current_user.name
            })
            action = "added"

        msg.reactions = reactions
        db.commit()
        return {"message": f"Reaction {action}", "action": action, "reactions": reactions}

    @staticmethod
    async def forward_stream_message(message_id: str, target_stream_id: str, topic: str, current_user: User, db: Session) -> dict:
        orig = db.query(ChatMessageModel).filter(ChatMessageModel.id == message_id).first()
        if not orig:
            raise HTTPException(status_code=404, detail="Message not found")

        forwarded = ChatMessageModel(
            stream_id=target_stream_id,
            topic=topic or "general",
            sender_id=current_user.id,
            sender_name=current_user.name,
            message_text=orig.message_text,
            attachments=orig.attachments or [],
            forwarded_from=message_id,
            is_forwarded=True,
            read_by=[current_user.id],
            reactions=[],
            timestamp=datetime.now(timezone.utc)
        )
        db.add(forwarded)
        db.commit()
        db.refresh(forwarded)
        return forwarded.to_dict()

    @staticmethod
    async def forward_stream_message_to_dm(message_id: str, target_user_id: str, current_user: User, db: Session) -> dict:
        orig = db.query(ChatMessageModel).filter(ChatMessageModel.id == message_id).first()
        if not orig:
            raise HTTPException(status_code=404, detail="Message not found")

        dm = DirectMessageModel(
            sender_id=current_user.id,
            receiver_id=target_user_id,
            message_text=orig.message_text,
            attachments=orig.attachments or [],
            forwarded_from=message_id,
            is_forwarded=True,
            reactions=[],
            timestamp=datetime.now(timezone.utc)
        )
        db.add(dm)
        db.commit()
        db.refresh(dm)

        dm_dict = dm.to_dict()
        await manager.send_personal_message({"type": "dm_message", "message": dm_dict}, target_user_id)
        if target_user_id != current_user.id:
            await manager.send_personal_message({"type": "dm_message", "message": dm_dict}, current_user.id)
        return dm_dict

    # --- CHAT FILES ---
    @staticmethod
    def get_chat_file(filename: str):
        file_path = UPLOAD_DIR / filename
        if not file_path.exists():
            raise HTTPException(status_code=404, detail="File not found")

        original_name = filename
        uuid_pattern = r'^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}-(.+)$'
        match = re.match(uuid_pattern, filename, re.IGNORECASE)
        if match:
            original_name = match.group(1)

        return FileResponse(
            str(file_path),
            headers={"Content-Disposition": f'attachment; filename="{original_name}"'}
        )
