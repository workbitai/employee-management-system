from fastapi import APIRouter, Depends, UploadFile, File
from sqlalchemy.orm import Session
from config.database import get_db
from models.user import User, UserCreate, UserLogin, ChangePasswordRequest, Token
from controllers.auth_controller import AuthController
from controllers.user_controller import UserController
from utils.security import get_current_user

router = APIRouter(tags=["Authentication"])

@router.post("/auth/register", response_model=User)
def register(data: UserCreate, db: Session = Depends(get_db)):
    return UserController.create_user(data, db)

@router.post("/auth/login", response_model=Token)
def login(credentials: UserLogin, db: Session = Depends(get_db)):
    return AuthController.login(credentials, db)

@router.get("/auth/me", response_model=User)
def get_me(current_user: User = Depends(get_current_user)):
    return current_user

@router.put("/users/me", response_model=User)
def update_profile(updates: dict, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AuthController.update_profile(current_user.id, updates, db)

@router.put("/users/me/password")
def change_password(data: ChangePasswordRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return AuthController.change_password(current_user.id, data, db)

@router.post("/users/me/profile-photo", response_model=User)
async def upload_photo(file: UploadFile = File(...), current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return await AuthController.upload_profile_photo(current_user.id, file, db)
