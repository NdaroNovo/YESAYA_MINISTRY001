from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy import select

from app.core.errors import NotFoundError, ValidationError
from app.core.i18n import t
from app.core.roles import Role
from app.models.church import Church
from app.models.mtaa import Mtaa
from app.repositories.base_repository import PageRequest
from app.repositories.church_repository import ChurchRepository
from app.schemas.church import ChurchCreate, ChurchUpdate
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService

RENAMED_FIELDS = {"mtaa": "mtaa_id"}


@dataclass(frozen=True)
class ChurchFilters:
    jimbo: int | None = None
    mtaa: int | None = None
    search: str | None = None


class ChurchService(BaseService):
    """Makanisa: kila mtu anasoma makanisa ya eneo lake; Kiongozi wa Mtaa+ anaandika ndani ya eneo lake."""

    resource = "church"

    def __init__(self, db, context):
        super().__init__(db, context)
        self.churches = ChurchRepository(db)

    def visible_churches_query(self):
        return self.scope.restrict_churches(self.churches.base_query())

    def list(self, page: PageRequest, filters: ChurchFilters | None = None) -> tuple[list[Church], int]:
        filters = filters or ChurchFilters()
        query = self.churches.search(
            self.visible_churches_query(), filters.search, Church.name, Church.pastor_name, Church.phone, Mtaa.name
        )
        if filters.mtaa:
            query = query.where(Church.mtaa_id == filters.mtaa)
        if filters.jimbo:
            query = query.where(Church.mtaa_id.in_(select(Mtaa.id).where(Mtaa.jimbo_id == filters.jimbo)))
        return self.churches.paginate(query, page)

    def get(self, church_id: int) -> Church:
        church = self.churches.get(church_id, self.visible_churches_query())
        if church is None:
            raise NotFoundError(t("church.not_found"))
        return church

    def create(self, data: ChurchCreate) -> Church:
        self.scope.require(Role.MTAA_LEADER)
        self._ensure_mtaa_allowed(data.mtaa)
        church = Church()
        self._apply(church, data.model_dump(), RENAMED_FIELDS)
        self.churches.add(church)
        self._commit(AuditAction.CREATE, church)
        return self.get(church.id)

    def update(self, church_id: int, data: ChurchUpdate) -> Church:
        self.scope.require(Role.MTAA_LEADER)
        church = self.get(church_id)
        changes = data.model_dump(exclude_unset=True)
        self._ensure_mtaa_allowed(changes.get("mtaa", church.mtaa_id))
        self._apply(church, changes, RENAMED_FIELDS)
        self._commit(AuditAction.UPDATE, church)
        return self.get(church.id)

    def delete(self, church_id: int) -> None:
        self.scope.require(Role.MTAA_LEADER)
        church = self.get(church_id)
        self._ensure_mtaa_allowed(church.mtaa_id)
        church.is_active = False
        self._commit(AuditAction.DELETE, church)

    def _ensure_mtaa_allowed(self, mtaa_id: int) -> None:
        mtaa = self.db.get(Mtaa, mtaa_id)
        if mtaa is None or not mtaa.is_active:
            raise ValidationError({"mtaa": [t("mtaa.not_found")]})
        self.scope.ensure_can_manage_mtaa(mtaa)
