from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field, field_validator

from app.core.i18n import t
from app.models.offering import Offering
from app.schemas.common import LocationInput, OptionalRecordPeriodInput, RecordPeriodInput


def _positive_amount(value: Decimal | None) -> Decimal | None:
    if value is not None and value <= 0:
        raise ValueError(t("offering.amount_positive"))
    return value


class OfferingCreate(LocationInput, RecordPeriodInput):
    church: int
    offering_type: int
    amount: Decimal = Field(max_digits=15, decimal_places=2)
    notes: str = ""

    _check_amount = field_validator("amount")(_positive_amount)


class OfferingUpdate(LocationInput, OptionalRecordPeriodInput):
    church: int | None = None
    offering_type: int | None = None
    amount: Decimal | None = Field(default=None, max_digits=15, decimal_places=2)
    notes: str | None = None

    _check_amount = field_validator("amount")(_positive_amount)


class OfferingOut(BaseModel):
    id: int
    church: int
    church_name: str
    mtaa: int
    mtaa_name: str
    jimbo: int
    jimbo_name: str
    offering_type: int
    offering_type_name: str
    amount: Decimal
    church_share: Decimal
    field_share: Decimal
    record_date: date | None
    month: int
    year: int
    notes: str
    recorded_by: int | None
    latitude: Decimal | None
    longitude: Decimal | None
    location_accuracy: Decimal | None
    location_captured_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, offering: Offering) -> "OfferingOut":
        return cls(
            id=offering.id,
            church=offering.church_id,
            church_name=offering.church.name,
            mtaa=offering.church.mtaa_id,
            mtaa_name=offering.church.mtaa.name,
            jimbo=offering.church.mtaa.jimbo_id,
            jimbo_name=offering.church.mtaa.jimbo.name,
            offering_type=offering.offering_type_id,
            offering_type_name=offering.offering_type.name,
            amount=offering.amount,
            church_share=offering.church_share,
            field_share=offering.field_share,
            record_date=offering.record_date,
            month=offering.month,
            year=offering.year,
            notes=offering.notes,
            recorded_by=offering.recorded_by_id,
            latitude=offering.latitude,
            longitude=offering.longitude,
            location_accuracy=offering.location_accuracy,
            location_captured_at=offering.location_captured_at,
            created_at=offering.created_at,
            updated_at=offering.updated_at,
        )
