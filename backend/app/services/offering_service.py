from app.core.errors import ValidationError
from app.core.i18n import t
from app.core.roles import Role
from app.models.offering import Offering
from app.models.offering_type import OfferingType
from app.repositories.offering_repository import OfferingRepository
from app.schemas.offering import OfferingCreate, OfferingUpdate
from app.services.audit_logger import AuditAction
from app.services.church_record_service import ChurchRecordService

RENAMED_FIELDS = {"church": "church_id", "offering_type": "offering_type_id"}


class OfferingService(ChurchRecordService):
    """Matoleo: mgawanyo wa Kanisa/Jimbo unahesabiwa kiotomatiki kutoka asilimia za aina ya toleo."""

    resource = "offering"
    not_found_key = "offering.not_found"

    def __init__(self, db, context):
        super().__init__(db, context)
        self.repository = OfferingRepository(db)

    def create(self, data: OfferingCreate) -> Offering:
        self.scope.require(Role.CHURCH_LEADER)
        self._ensure_church_allowed(data.church)

        values = data.model_dump()
        offering = Offering(recorded_by_id=self.current_user.id)
        self._apply(offering, values, RENAMED_FIELDS)
        offering.offering_type = self._get_offering_type(data.offering_type)
        offering.apply_split()
        self._stamp_location(offering, values)
        self.repository.add(offering)
        self._commit(AuditAction.CREATE, offering)
        return self.get(offering.id)

    def update(self, offering_id: int, data: OfferingUpdate) -> Offering:
        self.scope.require(Role.CHURCH_LEADER)
        offering = self.get(offering_id)
        changes = data.model_dump(exclude_unset=True)
        if "church" in changes:
            self._ensure_church_allowed(changes["church"])

        self._apply(offering, changes, RENAMED_FIELDS)
        if "offering_type" in changes:
            offering.offering_type = self._get_offering_type(changes["offering_type"])
        offering.apply_split()
        self._stamp_location(offering, changes)
        self._commit(AuditAction.UPDATE, offering)
        return self.get(offering.id)

    def _get_offering_type(self, offering_type_id: int) -> OfferingType:
        offering_type = self.db.get(OfferingType, offering_type_id)
        if offering_type is None or not offering_type.is_active:
            raise ValidationError({"offering_type": [t("offering_type.not_found")]})
        return offering_type
