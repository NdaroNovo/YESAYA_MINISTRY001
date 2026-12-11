"""Takwimu za dashboard, zikihesabiwa ndani ya database (SQL aggregation)."""

from datetime import datetime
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
from app.schemas.dashboard import DashboardStats, MonthlyTotals, OfferingTypeTotal
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService

RECENT_ACTIVITY_LIMIT = 8


class DashboardService(BaseService):
    def stats(self, year: int | None = None) -> DashboardStats:
        now = datetime.now()
        year = year or now.year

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
        year_total = self.db.scalar(self._records(Offering, amount_sum).where(Offering.year == year))
        month_total = self.db.scalar(
            self._records(Offering, amount_sum).where(Offering.year == now.year, Offering.month == now.month)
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
        )

    # ---------- Queries zilizopunguzwa kwa eneo la mtumiaji ----------

    def _churches(self, *columns) -> Select:
        query = select(*columns).select_from(Church).join(Church.mtaa)
        query = query.where(Church.is_active.is_(True), Mtaa.is_active.is_(True))
        return self.scope.restrict_churches(query)

    def _records(self, model, *columns) -> Select:
        query = select(*columns).select_from(model).join(Church, Church.id == model.church_id)
        return self.scope.restrict_churches(query.where(Church.is_active.is_(True)))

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
            self._records(Offering, Offering.month, func.sum(Offering.amount))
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
            .where(Offering.year == year)
            .group_by(OfferingType.name)
            .order_by(total.desc())
        )
        return [OfferingTypeTotal(name=name, total=float(amount or 0)) for name, amount in self.db.execute(query)]

    def _recent_activity(self) -> list[AuditLogOut]:
        repository = AuditLogRepository(self.db)
        query = repository.base_query().where(AuditLog.action != AuditAction.LOGIN.value)
        if not self.scope.is_at_least(Role.JIMBO_ADMIN):
            query = query.where(AuditLog.user_id == self.current_user.id)
        elif not self.scope.sees_everything:
            query = query.where(AuditLog.user_id.in_(self.scope.restrict_users(select(User.id))))
        logs = repository.find_all(query.limit(RECENT_ACTIVITY_LIMIT))
        return [AuditLogOut.from_model(log) for log in logs]
