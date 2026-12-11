from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel

from app.models.audit_log import AuditLog


class AuditLogOut(BaseModel):
    id: int
    user: int | None
    user_name: str
    action: str
    path: str
    ip_address: str | None
    latitude: Decimal | None
    longitude: Decimal | None
    description: str
    created_at: datetime

    @classmethod
    def from_model(cls, log: AuditLog) -> "AuditLogOut":
        return cls(
            id=log.id,
            user=log.user_id,
            user_name=log.user.display_name if log.user else "",
            action=log.action,
            path=log.path,
            ip_address=log.ip_address,
            latitude=log.latitude,
            longitude=log.longitude,
            description=log.describe(),
            created_at=log.created_at,
        )
