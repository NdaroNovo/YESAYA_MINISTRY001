from __future__ import annotations

from datetime import date, datetime, time, timedelta

from app.core.errors import NotFoundError
from app.core.i18n import t
from app.core.roles import Role
from sqlalchemy import select

from app.models.audit_log import AuditLog
from app.models.user import User
from app.repositories.audit_log_repository import AuditLogRepository
from app.repositories.base_repository import PageRequest
from app.services.base_service import BaseService


class AuditLogService(BaseService):
    """Kusoma kumbukumbu za mfumo (Jimbo Admin+); Jimbo Admin anaona kumbukumbu za watumiaji wa jimbo lake tu."""

    def __init__(self, db, context):
        super().__init__(db, context)
        self.logs = AuditLogRepository(db)

    def list(
        self,
        page: PageRequest,
        action: str | None = None,
        user_id: int | None = None,
        date_from: date | None = None,
        date_to: date | None = None,
    ):
        self.scope.require(Role.JIMBO_ADMIN)
        query = self._scoped(self.logs.base_query())
        if action:
            query = query.where(AuditLog.action == action)
        if user_id:
            query = query.where(AuditLog.user_id == user_id)
        if date_from:
            query = query.where(AuditLog.created_at >= datetime.combine(date_from, time.min))
        if date_to:
            query = query.where(AuditLog.created_at < datetime.combine(date_to + timedelta(days=1), time.min))
        return self.logs.paginate(query, page)

    def get(self, log_id: int) -> AuditLog:
        self.scope.require(Role.JIMBO_ADMIN)
        log = self.logs.get(log_id, self._scoped(self.logs.base_query()))
        if log is None:
            raise NotFoundError(t("audit_log.not_found"))
        return log

    def _scoped(self, query):
        if self.scope.sees_everything:
            return query
        return query.where(AuditLog.user_id.in_(self.scope.restrict_users(select(User.id))))
