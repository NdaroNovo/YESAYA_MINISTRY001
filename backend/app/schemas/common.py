"""Schemas zinazoshirikiwa: pagination na location."""

from datetime import date
from decimal import Decimal
from typing import ClassVar, Generic, TypeVar

from pydantic import BaseModel, Field, field_validator, model_validator

from app.core.i18n import t

T = TypeVar("T")


class Page(BaseModel, Generic[T]):
    """Majibu ya orodha (muundo uleule wa zamani: count, next, previous, results)."""

    count: int
    next: str | None = None
    previous: str | None = None
    results: list[T]


class MessageOut(BaseModel):
    detail: str


class LocationInput(BaseModel):
    """GPS kutoka kwa simu huwa na desimali nyingi; tunazizungusha kabla ya kuhifadhi."""

    latitude: Decimal | None = Field(default=None, ge=-90, le=90)
    longitude: Decimal | None = Field(default=None, ge=-180, le=180)
    location_accuracy: Decimal | None = Field(default=None, ge=0)

    @field_validator("latitude", "longitude", mode="before")
    @classmethod
    def round_coordinate(cls, value):
        return _rounded(value, 6)

    @field_validator("location_accuracy", mode="before")
    @classmethod
    def round_accuracy(cls, value):
        return _rounded(value, 2)


class RecordPeriodInput(BaseModel):
    """Tarehe ya taarifa (Uinjilisti/Matoleo).

    Web na simu mpya zinatuma `record_date` (tarehe kamili); mwezi na mwaka vinatokana nayo.
    Wateja wa zamani wanaotuma `month` na `year` pekee wanaendelea kufanya kazi.
    """

    record_date: date | None = None
    month: int | None = Field(default=None, ge=1, le=12)
    year: int | None = Field(default=None, ge=2000, le=2100)

    #: Je, kipindi (tarehe au mwezi+mwaka) ni lazima? (ndiyo kwa kuunda, hapana kwa kuhariri)
    _period_required: ClassVar[bool] = True

    @model_validator(mode="after")
    def sync_period(self):
        if self.record_date is not None:
            if not 2000 <= self.record_date.year <= 2100:
                raise ValueError(t("record.date_invalid"))
            self.month, self.year = self.record_date.month, self.record_date.year
        elif self.month is not None and self.year is not None:
            # Wateja wa zamani (mwezi + mwaka tu): tarehe inakuwa siku ya kwanza ya mwezi, ili vichujio vya tarehe viipate.
            self.record_date = date(self.year, self.month, 1)
        elif self._period_required:
            raise ValueError(t("record.date_required"))
        return self


class OptionalRecordPeriodInput(RecordPeriodInput):
    _period_required: ClassVar[bool] = False


def _rounded(value, places: int):
    if value in (None, ""):
        return None
    try:
        return round(Decimal(str(value)), places)
    except ArithmeticError:
        return value
