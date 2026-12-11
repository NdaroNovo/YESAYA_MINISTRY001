from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Integer, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import TimestampMixin

if TYPE_CHECKING:
    from app.models.church import Church
    from app.models.jimbo import Jimbo


class Mtaa(TimestampMixin, Base):
    """Ngazi ya kati: Mtaa uko chini ya Jimbo na una Makanisa mengi."""

    __tablename__ = "mitaa"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    jimbo_id: Mapped[int] = mapped_column(ForeignKey("jimbos.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(255))
    leader_name: Mapped[str] = mapped_column(String(255), default="")
    phone: Mapped[str] = mapped_column(String(50), default="")
    location: Mapped[str] = mapped_column(String(255), default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, index=True)

    jimbo: Mapped["Jimbo"] = relationship(back_populates="mitaa")
    churches: Mapped[list["Church"]] = relationship(back_populates="mtaa")
