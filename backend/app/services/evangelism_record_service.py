from app.core.errors import ValidationError
from app.core.i18n import t
from app.core.roles import Role
from app.models.evangelism_record import EvangelismRecord
from app.repositories.evangelism_record_repository import EvangelismRecordRepository
from app.schemas.evangelism_record import EvangelismRecordCreate, EvangelismRecordUpdate
from app.services.audit_logger import AuditAction
from app.services.church_record_service import ChurchRecordService

RENAMED_FIELDS = {"church": "church_id"}


class EvangelismRecordService(ChurchRecordService):
    """Taarifa za uinjilisti: moja tu kwa kila kanisa kwa kila mwezi."""

    resource = "evangelism"
    not_found_key = "evangelism.not_found"

    def __init__(self, db, context):
        super().__init__(db, context)
        self.repository = EvangelismRecordRepository(db)

    def create(self, data: EvangelismRecordCreate) -> EvangelismRecord:
        self.scope.require(Role.CHURCH_LEADER)
        self._ensure_church_allowed(data.church)
        self._ensure_period_free(data.church, data.month, data.year)

        values = data.model_dump()
        record = EvangelismRecord(recorded_by_id=self.current_user.id)
        self._apply(record, values, RENAMED_FIELDS)
        self._stamp_location(record, values)
        self.repository.add(record)
        self._commit(AuditAction.CREATE, record)
        return self.get(record.id)

    def update(self, record_id: int, data: EvangelismRecordUpdate) -> EvangelismRecord:
        self.scope.require(Role.CHURCH_LEADER)
        record = self.get(record_id)
        changes = data.model_dump(exclude_unset=True)
        church_id = changes.get("church", record.church_id)
        if "church" in changes:
            self._ensure_church_allowed(church_id)
        self._ensure_period_free(
            church_id, changes.get("month", record.month), changes.get("year", record.year), exclude_id=record.id
        )

        self._apply(record, changes, RENAMED_FIELDS)
        self._stamp_location(record, changes)
        self._commit(AuditAction.UPDATE, record)
        return self.get(record.id)

    def _ensure_period_free(self, church_id: int, month: int, year: int, exclude_id: int | None = None) -> None:
        if self.repository.period_taken(church_id, month, year, exclude_id):
            raise ValidationError(
                t("evangelism.duplicate", month=month, year=year)
            )
