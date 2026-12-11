"""Usalama: kuhifadhi nenosiri (hashing), sera ya nenosiri na JWT tokens."""

import base64
import hashlib
import hmac
import uuid
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta

import bcrypt
import jwt

from app.core.config import Settings, get_settings
from app.core.errors import AuthenticationError
from app.core.i18n import t

BCRYPT_MAX_BYTES = 72


class PasswordHasher:
    """Inahifadhi nenosiri kwa bcrypt.

    Pia inatambua hashes za mfumo wa zamani (Django `pbkdf2_sha256$...`) ili watumiaji waliohamishwa
    waweze kuingia; `needs_rehash` inaonyesha hash ibadilishwe kuwa bcrypt baada ya kuingia.
    """

    LEGACY_PREFIX = "pbkdf2_sha256$"

    def hash(self, password: str) -> str:
        return bcrypt.hashpw(self._encode(password), bcrypt.gensalt()).decode()

    def verify(self, password: str, hashed: str) -> bool:
        if not hashed:
            return False
        if hashed.startswith(self.LEGACY_PREFIX):
            return self._verify_legacy(password, hashed)
        try:
            return bcrypt.checkpw(self._encode(password), hashed.encode())
        except ValueError:
            return False

    def needs_rehash(self, hashed: str) -> bool:
        return hashed.startswith(self.LEGACY_PREFIX)

    @staticmethod
    def _encode(password: str) -> bytes:
        return password.encode()[:BCRYPT_MAX_BYTES]

    @staticmethod
    def _verify_legacy(password: str, hashed: str) -> bool:
        try:
            _, iterations, salt, expected = hashed.split("$", 3)
            digest = hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), int(iterations))
            return hmac.compare_digest(base64.b64encode(digest).decode().strip(), expected)
        except ValueError:
            return False


class PasswordPolicy:
    """Sera ya nenosiri kutoka kwenye mipangilio (PASSWORD_MIN_LENGTH, PASSWORD_REQUIRE_COMPLEXITY).

    Pia: lisiwe namba tupu, lisiwe la kawaida mno, na lisifanane na jina la mtumiaji.
    """

    COMMON_PASSWORDS = {
        "password", "password1", "password123", "12345678", "123456789", "1234567890", "qwerty123",
        "11111111", "00000000", "abcd1234", "iloveyou", "admin123", "welcome1", "letmein1",
    }

    def __init__(self, settings: Settings | None = None):
        settings = settings or get_settings()
        self.min_length = settings.password_min_length
        self.require_complexity = settings.password_require_complexity

    def problems(self, password: str, username: str = "") -> list[str]:
        problems: list[str] = []
        if len(password) < self.min_length:
            problems.append(t("password.too_short", min_length=self.min_length))
        if self.require_complexity:
            if not (any(c.isupper() for c in password) and any(c.islower() for c in password)):
                problems.append(t("password.needs_case"))
            if not any(c.isdigit() for c in password):
                problems.append(t("password.needs_digit"))
            if all(c.isalnum() for c in password):
                problems.append(t("password.needs_symbol"))
        if password.isdigit():
            problems.append(t("password.only_digits"))
        if password.lower() in self.COMMON_PASSWORDS:
            problems.append(t("password.too_common"))
        if username and username.lower() in password.lower():
            problems.append(t("password.too_similar"))
        return problems


@dataclass(frozen=True)
class TokenPayload:
    user_id: int
    token_type: str
    jti: str
    expires_at: datetime


class TokenService:
    """Inaunda na kuthibitisha JWT za `access` na `refresh`."""

    ACCESS = "access"
    REFRESH = "refresh"

    def __init__(self, settings: Settings):
        self._secret = settings.secret_key
        self._algorithm = settings.jwt_algorithm
        self._lifetimes = {
            self.ACCESS: timedelta(minutes=settings.access_token_minutes),
            self.REFRESH: timedelta(days=settings.refresh_token_days),
        }

    def create(self, user_id: int, token_type: str) -> str:
        now = datetime.now(UTC)
        claims = {
            "sub": str(user_id),
            "type": token_type,
            "jti": uuid.uuid4().hex,
            "iat": now,
            "exp": now + self._lifetimes[token_type],
        }
        return jwt.encode(claims, self._secret, algorithm=self._algorithm)

    def decode(self, token: str, expected_type: str) -> TokenPayload:
        try:
            claims = jwt.decode(token, self._secret, algorithms=[self._algorithm])
        except jwt.ExpiredSignatureError as exc:
            raise AuthenticationError(t("auth.token_expired")) from exc
        except jwt.InvalidTokenError as exc:
            raise AuthenticationError(t("auth.token_invalid")) from exc
        if claims.get("type") != expected_type:
            raise AuthenticationError(t("auth.token_wrong_type"))
        return TokenPayload(
            user_id=int(claims["sub"]),
            token_type=claims["type"],
            jti=claims["jti"],
            expires_at=datetime.fromtimestamp(claims["exp"], UTC),
        )
