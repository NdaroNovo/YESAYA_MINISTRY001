from enum import StrEnum

from sqlalchemy.orm import Session

from app.core.i18n import Language, t
from app.models.audit_log import AuditLog
from app.models.user import User
from app.services.request_context import RequestContext


class AuditAction(StrEnum):
    LOGIN = "LOGIN"
    CREATE = "CREATE"
    UPDATE = "UPDATE"
    DELETE = "DELETE"


class AuditLogger:
    """Huandika kumbukumbu (audit log) ya kitendo pamoja na IP na location ya mtumiaji."""

    def __init__(self, db: Session, context: RequestContext):
        self.db = db
        self.context = context

    def record(
        self,
        action: AuditAction,
        description: str,
        user: User | None = None,
        resource: str | None = None,
        entity_id: int | None = None,
    ) -> None:
        """`description` inahifadhiwa kwa Kiswahili; `resource`/`entity_id` zinaruhusu kuitafsiri baadaye."""
        actor = user or self.context.user
        self.db.add(
            AuditLog(
                user_id=actor.id if actor else None,
                action=action.value,
                path=self.context.path[:500],
                ip_address=self.context.ip_address,
                latitude=self.context.latitude,
                longitude=self.context.longitude,
                description=description,
                resource=resource,
                entity_id=entity_id,
            )
        )

    def record_change(self, action: AuditAction, resource: str, entity_id: int) -> None:
        """Mf. record_change(CREATE, "church", 5) -> "Ameongeza Kanisa #5"."""
        description = t(
            f"audit.{action.value.lower()}",
            Language.SWAHILI,
            resource=t(f"resource.{resource}", Language.SWAHILI),
            entity_id=entity_id,
        )
        self.record(action, description, resource=resource, entity_id=entity_id)
