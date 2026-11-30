import os
import uuid
from datetime import datetime, timezone
from fastapi import HTTPException, status, UploadFile
import logging
from sqlalchemy import func
from sqlalchemy.orm import Session
from models.user import UserModel, User, UserLogin, ChangePasswordRequest, Token
from utils.security import verify_password, get_password_hash, create_access_token
from config.settings import settings

logger = logging.getLogger("bitai.auth")

class AuthController:
    @staticmethod
    def login(credentials: UserLogin, db: Session) -> Token:
        clean_email = credentials.email.strip().lower() if credentials.email else ""
        clean_password = credentials.password.strip() if credentials.password else ""

        user_record = db.query(UserModel).filter(func.lower(UserModel.email) == clean_email).first()
        if not user_record:
            logger.warning(f"[AUTH] Login failed: No account found with email '{credentials.email}'")
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
        
        # Verify password (handles both bcrypt hash and plain text)
        if not verify_password(clean_password, user_record.password) and not verify_password(credentials.password, user_record.password):
            logger.warning(f"[AUTH] Login failed: Incorrect password for email '{user_record.email}'")
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Incorrect email or password")
        
        # Auto-upgrade plain text to secure bcrypt hash
        if user_record.password and not user_record.password.startswith("$2"):
            user_record.password = get_password_hash(clean_password)
            db.commit()

        if not user_record.is_active:
            logger.warning(f"[AUTH] Login failed: Account '{user_record.email}' is disabled")
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="User account is disabled")

        user_data = User(**user_record.to_dict())
        token = create_access_token(data={"sub": user_record.id})
        logger.info(f"[AUTH] Login successful: '{user_record.email}' (Role: {user_record.role})")
        return Token(access_token=token, token_type="bearer", user=user_data)

    @staticmethod
    def update_profile(user_id: str, updates: dict, db: Session) -> User:
        user_record = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user_record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        if "nickname" in updates:
            nick = str(updates["nickname"]).strip() if updates["nickname"] else None
            user_record.nickname = nick if nick != "" else None

        db.commit()
        db.refresh(user_record)
        return User(**user_record.to_dict())

    @staticmethod
    def change_password(user_id: str, data: ChangePasswordRequest, db: Session) -> dict:
        if not data.new_password or len(data.new_password.strip()) < 6:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="New password must be at least 6 characters long")

        user_record = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user_record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        if data.current_password:
            if not verify_password(data.current_password, user_record.password) and data.current_password != user_record.password:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password incorrect")

        user_record.password = get_password_hash(data.new_password.strip())
        db.commit()
        return {"message": "Password changed successfully"}

    @staticmethod
    async def upload_profile_photo(user_id: str, file: UploadFile, db: Session) -> User:
        user_record = db.query(UserModel).filter(UserModel.id == user_id).first()
        if not user_record:
            raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

        ext = file.filename.split('.')[-1].lower() if '.' in file.filename else 'jpg'
        filename = f"profile_{user_id}_{uuid.uuid4().hex[:8]}.{ext}"
        filepath = settings.UPLOAD_DIR / filename

        contents = await file.read()
        with open(filepath, "wb") as f:
            f.write(contents)

        photo_url = f"/uploads/{filename}"
        user_record.profile_photo = photo_url
        db.commit()
        db.refresh(user_record)
        return User(**user_record.to_dict())
