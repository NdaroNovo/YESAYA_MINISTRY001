"""Takwimu za dashboard, zikihesabiwa ndani ya database (SQL aggregation)."""

from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Select, func, select

from app.core.roles import Role
from app.models.audit_log import AuditLog
from app.models.church import Church
from app.models.evangelism_record import EvangelismRecord
from app.models.jimbo import Jimbo
from app.models.user import User
from app.models.mtaa import Mtaa
from app.models.offering import Offering
from app.models.offering_type import OfferingType
from app.repositories.audit_log_repository import AuditLogRepository
from app.schemas.audit_log import AuditLogOut
from app.schemas.dashboard import DashboardStats, MonthlyTotals, OfferingTypeTotal, TrendPoint
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService

RECENT_ACTIVITY_LIMIT = 8
#: Kipindi cha siku hizi au chache kinaonyeshwa siku kwa siku kwenye grafu; kirefu zaidi, mwezi kwa mwezi
DAILY_TREND_MAX_DAYS = 62


class DashboardService(BaseService):
    def stats(self, year: int | None = None, date_from: date | None = None, date_to: date | None = None) -> DashboardStats:
        """Takwimu za muda wote, au za kipindi `date_from`..`date_to` (siku, wiki, mwezi, mwaka au maalum)."""
        now = datetime.now()
        year = year or (date_to or date_from or now).year
        self.date_from, self.date_to = date_from, date_to

        church_totals = self._one(
            self._churches(func.count(Church.id), func.coalesce(func.sum(Church.member_count), 0))
        )
        evangelism_totals = self._one(
            self._records(
                EvangelismRecord,
                *(func.coalesce(func.sum(column), 0) for column in (
                    EvangelismRecord.baptized,
                    EvangelismRecord.converted,
                    EvangelismRecord.visited,
                    EvangelismRecord.supported,
                )),
            )
        )
        offering_totals = self._one(
            self._records(
                Offering,
                func.coalesce(func.sum(Offering.amount), 0),
                func.coalesce(func.sum(Offering.church_share), 0),
                func.coalesce(func.sum(Offering.field_share), 0),
            )
        )
        amount_sum = func.coalesce(func.sum(Offering.amount), 0)
        year_total = self.db.scalar(self._records(Offering, amount_sum, in_period=False).where(Offering.year == year))
        month_total = self.db.scalar(
            self._records(Offering, amount_sum, in_period=False).where(Offering.year == now.year, Offering.month == now.month)
        )

        return DashboardStats(
            year=year,
            current_month=now.month,
            total_jimbo=self.db.scalar(self.scope.restrict_jimbos(select(func.count(Jimbo.id)))) or 0,
            total_mitaa=self._count_mitaa(),
            total_churches=church_totals[0],
            total_members=church_totals[1],
            total_baptized=evangelism_totals[0],
            total_converted=evangelism_totals[1],
            total_visited=evangelism_totals[2],
            total_supported=evangelism_totals[3],
            total_offerings=Decimal(offering_totals[0]),
            church_share=Decimal(offering_totals[1]),
            field_share=Decimal(offering_totals[2]),
            month_offerings=Decimal(month_total or 0),
            year_offerings=Decimal(year_total or 0),
            monthly=self._monthly_totals(year),
            offerings_by_type=self._offerings_by_type(year),
            recent_activity=self._recent_activity(),
            date_from=date_from,
            date_to=date_to,
            **self._trend(year),
        )

    # ---------- Queries zilizopunguzwa kwa eneo la mtumiaji ----------

    def _churches(self, *columns) -> Select:
        query = select(*columns).select_from(Church).join(Church.mtaa)
        query = query.where(Church.is_active.is_(True), Mtaa.is_active.is_(True))
        return self.scope.restrict_churches(query)

    def _records(self, model, *columns, in_period: bool = True) -> Select:
        query = select(*columns).select_from(model).join(Church, Church.id == model.church_id)
        query = self.scope.restrict_churches(query.where(Church.is_active.is_(True)))
        return self._in_period(query, model) if in_period else query

    def _in_period(self, query: Select, model) -> Select:
        if self.date_from:
            query = query.where(model.record_date >= self.date_from)
        if self.date_to:
            query = query.where(model.record_date <= self.date_to)
        return query

    def _one(self, query: Select) -> tuple:
        return tuple(self.db.execute(query).one())

    # ---------- Sehemu za takwimu ----------

    def _count_mitaa(self) -> int:
        active_mitaa = select(func.count(Mtaa.id)).where(Mtaa.is_active.is_(True))
        if self.scope.sees_everything:
            return self.db.scalar(active_mitaa) or 0
        visible_mitaa = self._churches(Church.mtaa_id).distinct()
        return self.db.scalar(active_mitaa.where(Mtaa.id.in_(visible_mitaa))) or 0

    def _monthly_totals(self, year: int) -> list[MonthlyTotals]:
        months = {m: MonthlyTotals(month=m, offerings=0, baptized=0, converted=0) for m in range(1, 13)}
        offerings_query = (
            self._records(Offering, Offering.month, func.sum(Offering.amount), in_period=False)
            .where(Offering.year == year)
            .group_by(Offering.month)
        )
        for month, total in self.db.execute(offerings_query):
            months[month].offerings = float(total or 0)

        evangelism_query = (
            self._records(
                EvangelismRecord,
                EvangelismRecord.month,
                func.sum(EvangelismRecord.baptized),
                func.sum(EvangelismRecord.converted),
                in_period=False,
            )
            .where(EvangelismRecord.year == year)
            .group_by(EvangelismRecord.month)
        )
        for month, baptized, converted in self.db.execute(evangelism_query):
            months[month].baptized = int(baptized or 0)
            months[month].converted = int(converted or 0)
        return list(months.values())

    def _offerings_by_type(self, year: int) -> list[OfferingTypeTotal]:
        total = func.sum(Offering.amount)
        query = (
            self._records(Offering, OfferingType.name, total)
            .join(OfferingType, OfferingType.id == Offering.offering_type_id)
            .group_by(OfferingType.name)
            .order_by(total.desc())
        )
        if not (self.date_from or self.date_to):
            query = query.where(Offering.year == year)  # bila kipindi: aina za matoleo za mwaka husika
        return [OfferingTypeTotal(name=name, total=float(amount or 0)) for name, amount in self.db.execute(query)]

    def _trend(self, year: int) -> dict:
        """Grafu ya kipindi: siku kwa siku kwa kipindi kifupi, vinginevyo mwezi kwa mwezi (mwaka uliochaguliwa kama hakuna kipindi)."""
        start = self.date_from or date(year, 1, 1)
        end = self.date_to or (date(year, 12, 31) if not self.date_from else date.today())
        daily = (end - start).days <= DAILY_TREND_MAX_DAYS
        points: dict[str, TrendPoint] = {}

        def point(key: str) -> TrendPoint:
            return points.setdefault(key, TrendPoint(key=key, offerings=0, baptized=0, converted=0))

        def key_of(row) -> str:
            return row[0].isoformat() if daily else f"{row[0]}-{row[1]:02d}"

        def period_query(model, *columns):
            query = select(*columns).select_from(model).join(Church, Church.id == model.church_id)
            query = self.scope.restrict_churches(query.where(Church.is_active.is_(True)))
            return query.where(model.record_date >= start, model.record_date <= end)

        offering_keys = (Offering.record_date,) if daily else (Offering.year, Offering.month)
        for row in self.db.execute(period_query(Offering, *offering_keys, func.sum(Offering.amount)).group_by(*offering_keys)):
            point(key_of(row)).offerings += float(row[-1] or 0)

        evangelism_keys = (EvangelismRecord.record_date,) if daily else (EvangelismRecord.year, EvangelismRecord.month)
        sums = (func.sum(EvangelismRecord.baptized), func.sum(EvangelismRecord.converted))
        for row in self.db.execute(period_query(EvangelismRecord, *evangelism_keys, *sums).group_by(*evangelism_keys)):
            target = point(key_of(row[: len(evangelism_keys)]))
            target.baptized += int(row[-2] or 0)
            target.converted += int(row[-1] or 0)

        return {"trend_unit": "day" if daily else "month", "trend": [points[key] for key in sorted(points)]}

    def _recent_activity(self) -> list[AuditLogOut]:
        repository = AuditLogRepository(self.db)
        query = repository.base_query().where(AuditLog.action != AuditAction.LOGIN.value)
        if not self.scope.is_at_least(Role.JIMBO_ADMIN):
            query = query.where(AuditLog.user_id == self.current_user.id)
        elif not self.scope.sees_everything:
            query = query.where(AuditLog.user_id.in_(self.scope.restrict_users(select(User.id))))
        logs = repository.find_all(query.limit(RECENT_ACTIVITY_LIMIT))
        return [AuditLogOut.from_model(log) for log in logs]
