from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.evangelism_record import EvangelismRecord
from app.schemas.common import LocationInput, OptionalRecordPeriodInput, RecordPeriodInput


class EvangelismRecordCreate(LocationInput, RecordPeriodInput):
    church: int
    baptized: int = Field(default=0, ge=0)
    converted: int = Field(default=0, ge=0)
    visited: int = Field(default=0, ge=0)
    supported: int = Field(default=0, ge=0)
    comments: str = ""


class EvangelismRecordUpdate(LocationInput, OptionalRecordPeriodInput):
    church: int | None = None
    baptized: int | None = Field(default=None, ge=0)
    converted: int | None = Field(default=None, ge=0)
    visited: int | None = Field(default=None, ge=0)
    supported: int | None = Field(default=None, ge=0)
    comments: str | None = None


class EvangelismRecordOut(BaseModel):
    id: int
    church: int
    church_name: str
    mtaa: int
    mtaa_name: str
    jimbo: int
    jimbo_name: str
    recorded_by: int | None
    recorded_by_name: str
    record_date: date | None
    month: int
    year: int
    baptized: int
    converted: int
    visited: int
    supported: int
    comments: str
    latitude: Decimal | None
    longitude: Decimal | None
    location_accuracy: Decimal | None
    location_captured_at: datetime | None
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, record: EvangelismRecord) -> "EvangelismRecordOut":
        return cls(
            id=record.id,
            church=record.church_id,
            church_name=record.church.name,
            mtaa=record.church.mtaa_id,
            mtaa_name=record.church.mtaa.name,
            jimbo=record.church.mtaa.jimbo_id,
            jimbo_name=record.church.mtaa.jimbo.name,
            recorded_by=record.recorded_by_id,
            recorded_by_name=record.recorded_by.display_name if record.recorded_by else "",
            record_date=record.record_date,
            month=record.month,
            year=record.year,
            baptized=record.baptized,
            converted=record.converted,
            visited=record.visited,
            supported=record.supported,
            comments=record.comments,
            latitude=record.latitude,
            longitude=record.longitude,
            location_accuracy=record.location_accuracy,
            location_captured_at=record.location_captured_at,
            created_at=record.created_at,
            updated_at=record.updated_at,
        )
