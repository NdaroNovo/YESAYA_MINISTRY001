from datetime import date
from decimal import Decimal

from pydantic import BaseModel

from app.schemas.audit_log import AuditLogOut


class MonthlyTotals(BaseModel):
    month: int
    offerings: float
    baptized: int
    converted: int


class TrendPoint(BaseModel):
    """Jumla za kipindi kimoja kwenye grafu: siku ("2026-12-11") au mwezi ("2026-12")."""

    key: str
    offerings: float
    baptized: int
    converted: int


class OfferingTypeTotal(BaseModel):
    name: str
    total: float


class DashboardStats(BaseModel):
    year: int
    current_month: int
    #: Kipindi kilichochaguliwa (hakuna = muda wote)
    date_from: date | None = None
    date_to: date | None = None
    #: Grafu ya kipindi: "day" (kipindi kifupi) au "month"
    trend_unit: str = "month"
    trend: list[TrendPoint] = []
    total_jimbo: int
    total_mitaa: int
    total_churches: int
    total_members: int
    total_baptized: int
    total_converted: int
    total_visited: int
    total_supported: int
    total_offerings: Decimal
    church_share: Decimal
    field_share: Decimal
    month_offerings: Decimal
    year_offerings: Decimal
    monthly: list[MonthlyTotals]
    offerings_by_type: list[OfferingTypeTotal]
    recent_activity: list[AuditLogOut]


class HealthStatus(BaseModel):
    status: str
    service: str
    latest_app_version: str
    apk_download_url: str
