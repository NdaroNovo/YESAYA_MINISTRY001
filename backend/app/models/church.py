from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Integer, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin

if TYPE_CHECKING:
    from app.models.mtaa import Mtaa


class Church(TimestampMixin, Base):
    """Kanisa liko chini ya Mtaa; taarifa za uinjilisti na matoleo huingizwa kwa kila kanisa."""

    __tablename__ = "churches"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    mtaa_id: Mapped[int] = mapped_column(ForeignKey("mitaa.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(255))
    pastor_name: Mapped[str] = mapped_column(String(255), default="")
    phone: Mapped[str] = mapped_column(String(50), default="")
    address: Mapped[str] = mapped_column(Text, default="")
    member_count: Mapped[int] = mapped_column(Integer, default=0)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)

    mtaa: Mapped["Mtaa"] = relationship(back_populates="churches")
