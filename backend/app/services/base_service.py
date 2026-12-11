"""Service ya msingi: vitu ambavyo kila service ya rasilimali (resource) inahitaji."""

from typing import Any

from sqlalchemy.orm import Session

from app.core.database import Base
from app.models.base import utc_now
from app.models.user import User
from app.services.access_scope import AccessScope
from app.services.audit_logger import AuditAction, AuditLogger
from app.services.request_context import RequestContext


class BaseService:
    #: Jina la rasilimali kwenye kumbukumbu, mf. "Kanisa"
    resource: str = ""  # ufunguo wa kumbukumbu, mf. "church" (tazama app/core/i18n.py)

    def __init__(self, db: Session, context: RequestContext):
        self.db = db
        self.context = context
        self.audit = AuditLogger(db, context)

    @property
    def current_user(self) -> User:
        assert self.context.user is not None, "Service hii inahitaji mtumiaji aliyeingia"
        return self.context.user

    @property
    def scope(self) -> AccessScope:
        return AccessScope(self.current_user)

    def _commit(self, action: AuditAction, entity: Base) -> None:
        """Hifadhi mabadiliko na kumbukumbu yake kwa pamoja (transaction moja)."""
        self.db.flush()
        self.audit.record_change(action, self.resource, entity.id)
        self.db.commit()
        self.db.refresh(entity)

    @staticmethod
    def _apply(entity: Base, changes: dict[str, Any], renamed: dict[str, str] | None = None) -> None:
        """Weka thamani mpya kwenye entity; `renamed` hubadilisha majina ya API kuwa ya model (mf. church -> church_id)."""
        renamed = renamed or {}
        for field, value in changes.items():
            setattr(entity, renamed.get(field, field), value)

    @staticmethod
    def _stamp_location(entity: Base, changes: dict[str, Any]) -> None:
        if changes.get("latitude") is not None and changes.get("longitude") is not None:
            entity.location_captured_at = utc_now()
