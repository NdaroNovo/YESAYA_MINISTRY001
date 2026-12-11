from __future__ import annotations

from dataclasses import dataclass

from app.core.errors import NotFoundError, ValidationError
from app.core.i18n import t
from app.core.roles import Role
from app.models.jimbo import Jimbo
from app.models.mtaa import Mtaa
from app.repositories.base_repository import PageRequest
from app.repositories.mtaa_repository import MtaaRepository, MtaaStats
from app.schemas.mtaa import MtaaCreate, MtaaUpdate
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService

RENAMED_FIELDS = {"jimbo": "jimbo_id"}


@dataclass(frozen=True)
class MtaaFilters:
    jimbo: int | None = None
    search: str | None = None


class MtaaService(BaseService):
    """Mitaa: kila mtu anasoma mitaa ya eneo lake; Jimbo Admin anaandika mitaa ya jimbo lake tu."""

    resource = "mtaa"

    def __init__(self, db, context):
        super().__init__(db, context)
        self.mitaa = MtaaRepository(db)

    def _visible(self):
        return self.scope.restrict_mitaa(self.mitaa.base_query())

    def list(self, page: PageRequest, filters: MtaaFilters | None = None) -> tuple[list[Mtaa], int]:
        filters = filters or MtaaFilters()
        query = self.mitaa.search(self._visible(), filters.search, Mtaa.name, Mtaa.leader_name, Mtaa.location)
        if filters.jimbo:
            query = query.where(Mtaa.jimbo_id == filters.jimbo)
        return self.mitaa.paginate(query, page)

    def get(self, mtaa_id: int) -> Mtaa:
        mtaa = self.mitaa.get(mtaa_id, self._visible())
        if mtaa is None:
            raise NotFoundError(t("mtaa.not_found"))
        return mtaa

    def stats(self, mitaa: list[Mtaa]) -> dict[int, MtaaStats]:
        return self.mitaa.stats([mtaa.id for mtaa in mitaa])

    def create(self, data: MtaaCreate) -> Mtaa:
        self.scope.require(Role.JIMBO_ADMIN)
        self._ensure_jimbo_allowed(data.jimbo)
        mtaa = Mtaa()
        self._apply(mtaa, data.model_dump(), RENAMED_FIELDS)
        self.mitaa.add(mtaa)
        self._commit(AuditAction.CREATE, mtaa)
        return self.get(mtaa.id)

    def update(self, mtaa_id: int, data: MtaaUpdate) -> Mtaa:
        self.scope.require(Role.JIMBO_ADMIN)
        mtaa = self.get(mtaa_id)
        self.scope.ensure_can_manage_mtaa(mtaa)
        changes = data.model_dump(exclude_unset=True)
        if "jimbo" in changes:
            self._ensure_jimbo_allowed(changes["jimbo"])
        self._apply(mtaa, changes, RENAMED_FIELDS)
        self._commit(AuditAction.UPDATE, mtaa)
        return self.get(mtaa.id)

    def delete(self, mtaa_id: int) -> None:
        """Soft delete: mtaa na makanisa yake vinaondolewa kwenye orodha lakini data inabaki."""
        self.scope.require(Role.JIMBO_ADMIN)
        mtaa = self.get(mtaa_id)
        self.scope.ensure_can_manage_mtaa(mtaa)
        mtaa.is_active = False
        self.mitaa.deactivate_churches(mtaa.id)
        self._commit(AuditAction.DELETE, mtaa)

    def _ensure_jimbo_allowed(self, jimbo_id: int) -> None:
        if self.db.get(Jimbo, jimbo_id) is None:
            raise ValidationError({"jimbo": [t("jimbo.not_found")]})
        self.scope.ensure_can_manage_jimbo(jimbo_id)
