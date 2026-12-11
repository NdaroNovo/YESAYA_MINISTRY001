"""Kuingia (login), kufanya upya token (refresh) na kubadilisha nenosiri."""

from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.errors import AppError, AuthenticationError, ValidationError
from app.core.i18n import Language, t
from app.core.security import PasswordHasher, PasswordPolicy, TokenService
from app.models.base import utc_now
from app.models.user import User
from app.repositories.revoked_token_repository import RevokedTokenRepository
from app.repositories.user_repository import UserRepository
from app.schemas.auth import LoginResponse, RefreshResponse, SessionUser
from app.services.audit_logger import AuditAction, AuditLogger
from app.services.request_context import RequestContext



class AuthService:
    def __init__(self, db: Session, context: RequestContext, settings: Settings):
        self.db = db
        self.context = context
        self.users = UserRepository(db)
        self.revoked_tokens = RevokedTokenRepository(db)
        self.tokens = TokenService(settings)
        self.hasher = PasswordHasher()
        self.policy = PasswordPolicy()
        self.audit = AuditLogger(db, context)

    def login(self, username: str, password: str) -> LoginResponse:
        user = self.users.get_by_username(username.strip())
        if user is None or not user.is_active or not self.hasher.verify(password, user.password_hash):
            raise AuthenticationError(t("auth.invalid_login"))

        if self.hasher.needs_rehash(user.password_hash):
            user.password_hash = self.hasher.hash(password)
        user.last_login = utc_now()
        user.last_login_ip = self.context.ip_address
        user.last_login_latitude = self.context.latitude
        user.last_login_longitude = self.context.longitude
        self.audit.record(AuditAction.LOGIN, t("audit.login", Language.SWAHILI), user=user)
        self.db.commit()

        return LoginResponse(
            access=self.tokens.create(user.id, TokenService.ACCESS),
            refresh=self.tokens.create(user.id, TokenService.REFRESH),
            user=SessionUser.from_model(user),
        )

    def refresh(self, refresh_token: str) -> RefreshResponse:
        """Toa access token mpya; refresh token ya zamani inafutwa (rotation) ili isitumike tena."""
        payload = self.tokens.decode(refresh_token, TokenService.REFRESH)
        if self.revoked_tokens.is_revoked(payload.jti):
            raise AuthenticationError(t("auth.token_used"))
        user = self.users.get(payload.user_id)
        if user is None or not user.is_active:
            raise AuthenticationError(t("auth.account_unavailable"))

        self.revoked_tokens.purge_expired()
        self.revoked_tokens.revoke(payload.jti, payload.expires_at)
        self.db.commit()
        return RefreshResponse(
            access=self.tokens.create(user.id, TokenService.ACCESS),
            refresh=self.tokens.create(user.id, TokenService.REFRESH),
        )

    def authenticate(self, access_token: str) -> User:
        payload = self.tokens.decode(access_token, TokenService.ACCESS)
        user = self.users.get(payload.user_id)  # base_query: eneo (jimbo/mtaa/makanisa) linapakiwa pamoja
        if user is None or not user.is_active:
            raise AuthenticationError(t("auth.account_unavailable"))
        return user

    def change_password(self, user: User, current_password: str, new_password: str) -> None:
        if not self.hasher.verify(current_password, user.password_hash):
            raise AppError(t("auth.wrong_current_password"))
        if self.hasher.verify(new_password, user.password_hash):
            raise ValidationError({"new_password": [t("password.same_as_current")]})
        problems = self.policy.problems(new_password, user.username)
        if problems:
            raise AppError(" ".join(problems))
        user.password_hash = self.hasher.hash(new_password)
        user.must_change_password = False
        self.audit.record(
            AuditAction.UPDATE, t("audit.password_changed", Language.SWAHILI), user=user, resource="password"
        )
        self.db.commit()
