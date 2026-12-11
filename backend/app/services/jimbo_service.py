from __future__ import annotations

from dataclasses import dataclass

from app.core.errors import NotFoundError, PermissionDeniedError
from app.core.i18n import t
from app.core.roles import Role
from app.models.jimbo import Jimbo
from app.repositories.base_repository import PageRequest
from app.repositories.jimbo_repository import JimboRepository, JimboStats
from app.schemas.jimbo import JimboCreate, JimboUpdate
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService


@dataclass(frozen=True)
class JimboFilters:
    search: str | None = None
    region: str | None = None
    district: str | None = None


class JimboService(BaseService):
    """Majimbo: kila mtu anasoma majimbo ya eneo lake.
    Super Admin anaunda na kufuta; Jimbo Admin anahariri jimbo lake tu."""

    resource = "jimbo"

    def __init__(self, db, context):
        super().__init__(db, context)
        self.jimbos = JimboRepository(db)

    def _visible(self):
        return self.scope.restrict_jimbos(self.jimbos.base_query())

    def list(self, page: PageRequest, filters: JimboFilters | None = None) -> tuple[list[Jimbo], int]:
        filters = filters or JimboFilters()
        query = self.jimbos.search(self._visible(), filters.search, Jimbo.name, Jimbo.region, Jimbo.district)
        if filters.region:
            query = query.where(Jimbo.region == filters.region)
        if filters.district:
            query = query.where(Jimbo.district == filters.district)
        return self.jimbos.paginate(query, page)

    def get(self, jimbo_id: int) -> Jimbo:
        jimbo = self.jimbos.get(jimbo_id, self._visible())
        if jimbo is None:
            raise NotFoundError(t("jimbo.not_found"))
        return jimbo

    def stats(self, jimbos: list[Jimbo]) -> dict[int, JimboStats]:
        return self.jimbos.stats([jimbo.id for jimbo in jimbos])

    def create(self, data: JimboCreate) -> Jimbo:
        self.scope.require(Role.SUPER_ADMIN)
        jimbo = self.jimbos.add(Jimbo(**data.model_dump()))
        self._commit(AuditAction.CREATE, jimbo)
        return jimbo

    def update(self, jimbo_id: int, data: JimboUpdate) -> Jimbo:
        self.scope.require(Role.JIMBO_ADMIN)
        jimbo = self.get(jimbo_id)
        self.scope.ensure_can_manage_jimbo(jimbo.id)
        self._apply(jimbo, data.model_dump(exclude_unset=True))
        self._commit(AuditAction.UPDATE, jimbo)
        return jimbo

    def delete(self, jimbo_id: int) -> None:
        self.scope.require(Role.SUPER_ADMIN)
        jimbo = self.get(jimbo_id)
        if self.jimbos.has_active_mitaa(jimbo.id):
            raise PermissionDeniedError(t("jimbo.has_mitaa"))
        self.audit.record_change(AuditAction.DELETE, self.resource, jimbo.id)
        self.jimbos.delete(jimbo)
        self.db.commit()
