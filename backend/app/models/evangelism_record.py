from datetime import date

from sqlalchemy import Date, ForeignKey, Integer, SmallInteger, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import LocationMixin, TimestampMixin
from app.models.church import Church
from app.models.user import User


class EvangelismRecord(TimestampMixin, LocationMixin, Base):
    """Taarifa ya uinjilisti ya kanisa moja kwa mwezi mmoja (moja tu kwa kila mwezi)."""

    __tablename__ = "evangelism_records"
    __table_args__ = (UniqueConstraint("church_id", "month", "year", name="uq_evangelism_church_period"),)

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    church_id: Mapped[int] = mapped_column(ForeignKey("churches.id", ondelete="CASCADE"), index=True)
    recorded_by_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"))
    # Tarehe kamili aliyochagua mtumiaji (mwezi na mwaka vinatokana nayo); tupu kwa taarifa za zamani.
    record_date: Mapped[date | None] = mapped_column(Date, index=True)
    month: Mapped[int] = mapped_column(SmallInteger)
    year: Mapped[int] = mapped_column(Integer, index=True)
    baptized: Mapped[int] = mapped_column(Integer, default=0)
    converted: Mapped[int] = mapped_column(Integer, default=0)
    visited: Mapped[int] = mapped_column(Integer, default=0)
    supported: Mapped[int] = mapped_column(Integer, default=0)
    comments: Mapped[str] = mapped_column(Text, default="")

    church: Mapped[Church] = relationship()
    recorded_by: Mapped[User | None] = relationship()
