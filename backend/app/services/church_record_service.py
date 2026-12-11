"""Msingi wa taarifa zinazoingizwa kwa kila kanisa kwa mwezi (Uinjilisti na Matoleo)."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date

from sqlalchemy import Select, select

from app.core.errors import NotFoundError, PermissionDeniedError
from app.core.i18n import t
from app.core.roles import Role
from app.models.church import Church
from app.models.mtaa import Mtaa
from app.repositories.base_repository import BaseRepository, PageRequest
from app.repositories.church_repository import ChurchRepository
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService


@dataclass(frozen=True)
class RecordFilters:
    """Vichujio vya taarifa: kwa kanisa, mtaa, jimbo, mwaka/mwezi, na kipindi cha tarehe (siku, wiki, maalum...)."""

    church: int | None = None
    mtaa: int | None = None
    jimbo: int | None = None
    year: int | None = None
    month: int | None = None
    date_from: date | None = None
    date_to: date | None = None

    def apply(self, query: Select, model) -> Select:
        if self.church:
            query = query.where(model.church_id == self.church)
        if self.mtaa:
            query = query.where(Church.mtaa_id == self.mtaa)
        if self.jimbo:
            query = query.where(Church.mtaa_id.in_(select(Mtaa.id).where(Mtaa.jimbo_id == self.jimbo)))
        if self.year:
            query = query.where(model.year == self.year)
        if self.month:
            query = query.where(model.month == self.month)
        if self.date_from:
            query = query.where(model.record_date >= self.date_from)
        if self.date_to:
            query = query.where(model.record_date <= self.date_to)
        return query


class ChurchRecordService(BaseService):
    """Kila mtu anasoma taarifa za makanisa anayoyaona; Kiongozi wa Kanisa+ anaandika (makanisa yake tu)."""

    not_found_key = "record.not_found"
    repository: BaseRepository

    def __init__(self, db, context):
        super().__init__(db, context)
        self.churches = ChurchRepository(db)

    @property
    def model(self):
        return self.repository.model

    def scoped_query(self) -> Select:
        return self.scope.restrict_churches(self.repository.base_query())

    def list(self, filters: RecordFilters, page: PageRequest):
        return self.repository.paginate(filters.apply(self.scoped_query(), self.model), page)

    def get(self, record_id: int):
        record = self.repository.get(record_id, self.scoped_query())
        if record is None:
            raise NotFoundError(t(self.not_found_key))
        return record

    def delete(self, record_id: int) -> None:
        self.scope.require(Role.CHURCH_LEADER)
        record = self.get(record_id)
        self.audit.record_change(AuditAction.DELETE, self.resource, record.id)
        self.repository.delete(record)
        self.db.commit()

    def _ensure_church_allowed(self, church_id: int) -> None:
        church = self.churches.get(church_id, self.scope.restrict_churches(self.churches.base_query()))
        if church is None:
            raise PermissionDeniedError(t("permission.church_records"))
