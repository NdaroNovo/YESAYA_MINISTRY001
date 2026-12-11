from __future__ import annotations

from decimal import Decimal

from app.core.errors import NotFoundError, ValidationError
from app.core.i18n import t
from app.core.roles import Role
from app.models.offering_type import OfferingType
from app.repositories.base_repository import PageRequest
from app.repositories.offering_type_repository import OfferingTypeRepository
from app.schemas.offering_type import OfferingTypeCreate, OfferingTypeUpdate
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService



class OfferingTypeService(BaseService):
    """Aina za matoleo na asilimia za mgawanyo: kila mtu anasoma; Jimbo Admin+ anaandika."""

    resource = "offering_type"

    def __init__(self, db, context):
        super().__init__(db, context)
        self.offering_types = OfferingTypeRepository(db)

    def list(self, page: PageRequest) -> tuple[list[OfferingType], int]:
        return self.offering_types.paginate(self.offering_types.base_query(), page)

    def get(self, offering_type_id: int) -> OfferingType:
        offering_type = self.offering_types.get(offering_type_id)
        if offering_type is None:
            raise NotFoundError(t("offering_type.not_found"))
        return offering_type

    def create(self, data: OfferingTypeCreate) -> OfferingType:
        self.scope.require(Role.SUPER_ADMIN)
        self._ensure_total_is_100(data.church_percentage, data.field_percentage)
        if self.offering_types.get_by_slug(data.slug):
            raise ValidationError({"slug": [t("offering_type.slug_taken")]})
        offering_type = self.offering_types.add(OfferingType(**data.model_dump()))
        self._commit(AuditAction.CREATE, offering_type)
        return offering_type

    def update(self, offering_type_id: int, data: OfferingTypeUpdate) -> OfferingType:
        """Kubadilisha asilimia hakubadilishi matoleo yaliyokwisha ingizwa."""
        self.scope.require(Role.SUPER_ADMIN)
        offering_type = self.get(offering_type_id)
        changes = data.model_dump(exclude_unset=True)
        self._ensure_total_is_100(
            changes.get("church_percentage", offering_type.church_percentage),
            changes.get("field_percentage", offering_type.field_percentage),
        )
        self._apply(offering_type, changes)
        self._commit(AuditAction.UPDATE, offering_type)
        return offering_type

    def delete(self, offering_type_id: int) -> None:
        self.scope.require(Role.SUPER_ADMIN)
        offering_type = self.get(offering_type_id)
        offering_type.is_active = False
        self._commit(AuditAction.DELETE, offering_type)

    @staticmethod
    def _ensure_total_is_100(church_percentage: Decimal, field_percentage: Decimal) -> None:
        if Decimal(church_percentage) + Decimal(field_percentage) != 100:
            raise ValidationError(t("offering_type.percentage_total"))
