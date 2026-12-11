from datetime import UTC, datetime

from sqlalchemy import delete, select

from app.models.revoked_token import RevokedToken
from app.repositories.base_repository import BaseRepository


class RevokedTokenRepository(BaseRepository[RevokedToken]):
    model = RevokedToken

    def is_revoked(self, jti: str) -> bool:
        return self.db.scalar(select(RevokedToken.id).where(RevokedToken.jti == jti)) is not None

    def revoke(self, jti: str, expires_at: datetime) -> None:
        self.add(RevokedToken(jti=jti, expires_at=expires_at))

    def purge_expired(self) -> None:
        self.db.execute(delete(RevokedToken).where(RevokedToken.expires_at < datetime.now(UTC)))
