from fastapi import APIRouter, Depends

from app.api.dependencies import get_auth_service, get_session_context
from app.core.i18n import t
from app.schemas.auth import ChangePasswordRequest, LoginRequest, LoginResponse, RefreshRequest, RefreshResponse
from app.schemas.common import MessageOut
from app.services.auth_service import AuthService
from app.services.request_context import RequestContext

router = APIRouter(tags=["Auth"])


@router.post("/auth/login/", response_model=LoginResponse)
def login(body: LoginRequest, auth: AuthService = Depends(get_auth_service)):
    return auth.login(body.username, body.password)


@router.post("/auth/refresh/", response_model=RefreshResponse)
def refresh_token(body: RefreshRequest, auth: AuthService = Depends(get_auth_service)):
    return auth.refresh(body.refresh)


@router.post("/change-password/", response_model=MessageOut)
def change_password(
    body: ChangePasswordRequest,
    context: RequestContext = Depends(get_session_context),
    auth: AuthService = Depends(get_auth_service),
):
    auth.change_password(context.user, body.current_password, body.new_password)
    return MessageOut(detail=t("password.changed"))
