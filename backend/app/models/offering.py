from datetime import date
from decimal import Decimal

from sqlalchemy import Date, ForeignKey, Integer, Numeric, SmallInteger, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import LocationMixin, TimestampMixin
from app.models.church import Church
from app.models.offering_type import OfferingType
from app.models.user import User


class Offering(TimestampMixin, LocationMixin, Base):
    """Toleo la kanisa kwa mwezi; mgawanyo (church_share/field_share) unahesabiwa na `apply_split`."""

    __tablename__ = "offerings"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    church_id: Mapped[int] = mapped_column(ForeignKey("churches.id", ondelete="CASCADE"), index=True)
    offering_type_id: Mapped[int] = mapped_column(ForeignKey("offering_types.id", ondelete="RESTRICT"))
    recorded_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    amount: Mapped[Decimal] = mapped_column(Numeric(15, 2))
    church_share: Mapped[Decimal] = mapped_column(Numeric(15, 2), default=Decimal(0))
    field_share: Mapped[Decimal] = mapped_column(Numeric(15, 2), default=Decimal(0))
    # Tarehe kamili aliyochagua mtumiaji (mwezi na mwaka vinatokana nayo); tupu kwa taarifa za zamani.
    record_date: Mapped[date | None] = mapped_column(Date, index=True)
    month: Mapped[int] = mapped_column(SmallInteger)
    year: Mapped[int] = mapped_column(Integer, index=True)
    notes: Mapped[str] = mapped_column(Text, default="")

    church: Mapped[Church] = relationship()
    offering_type: Mapped[OfferingType] = relationship()
    recorded_by: Mapped[User | None] = relationship()

    def apply_split(self) -> None:
        self.church_share, self.field_share = self.offering_type.split(Decimal(self.amount))
