from pydantic import BaseModel

from app.schemas.user import UserOut


class LoginRequest(BaseModel):
    username: str
    password: str


class RefreshRequest(BaseModel):
    refresh: str


class ChangePasswordRequest(BaseModel):
    current_password: str = ""
    new_password: str = ""


# Taarifa za mtumiaji anayeingia ni zilezile za /users/me/
SessionUser = UserOut


class LoginResponse(BaseModel):
    access: str
    refresh: str
    user: SessionUser


class RefreshResponse(BaseModel):
    access: str
    refresh: str
