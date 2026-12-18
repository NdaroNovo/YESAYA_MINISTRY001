from datetime import datetime
from decimal import Decimal
from typing import TYPE_CHECKING

from sqlalchemy import Boolean, ForeignKey, Integer, Numeric, String
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.core.roles import Role
from app.models.base import TimestampMixin, UtcDateTime
from app.models.user_church import user_churches

if TYPE_CHECKING:
    from app.models.church import Church
    from app.models.jimbo import Jimbo
    from app.models.mtaa import Mtaa


class User(TimestampMixin, Base):
    """Mtumiaji wa mfumo.

    Eneo analoruhusiwa linategemea role yake:
      - Jimbo Admin      -> `assigned_jimbo`
      - Kiongozi wa Mtaa -> `assigned_mtaa`
      - Kiongozi wa Kanisa -> `churches` (kanisa moja au zaidi)
      - Viewer           -> `assigned_jimbo` (si lazima; bila hilo anaona yote)
    """

    __tablename__ = "users"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    username: Mapped[str] = mapped_column(String(150), unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255))
    must_change_password: Mapped[bool] = mapped_column(Boolean, default=False)
    #: Ameshaona (au ameruka) mwongozo wa hatua za kuanza unaoonyeshwa mara ya kwanza anapoingia
    tour_completed: Mapped[bool] = mapped_column(Boolean, default=False)
    full_name: Mapped[str] = mapped_column(String(255), default="")
    email: Mapped[str] = mapped_column(String(254), default="")
    phone: Mapped[str] = mapped_column(String(20), default="")
    role: Mapped[str] = mapped_column(String(20), default=Role.VIEWER.value)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)
    use_location: Mapped[bool] = mapped_column(Boolean, default=True)
    photo_updated_at: Mapped[datetime | None] = mapped_column(UtcDateTime())

    assigned_jimbo_id: Mapped[int | None] = mapped_column(ForeignKey("jimbos.id", ondelete="SET NULL"))
    assigned_mtaa_id: Mapped[int | None] = mapped_column(ForeignKey("mitaa.id", ondelete="SET NULL"))

    last_login: Mapped[datetime | None] = mapped_column(UtcDateTime())
    last_login_ip: Mapped[str | None] = mapped_column(String(45))
    last_login_latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))
    last_login_longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))

    assigned_jimbo: Mapped["Jimbo | None"] = relationship(foreign_keys=[assigned_jimbo_id])
    assigned_mtaa: Mapped["Mtaa | None"] = relationship(foreign_keys=[assigned_mtaa_id])
    churches: Mapped[list["Church"]] = relationship(secondary=user_churches, order_by="Church.name")

    @property
    def role_enum(self) -> Role:
        return Role(self.role)

    @property
    def display_name(self) -> str:
        return self.full_name or self.username

    @property
    def church_ids(self) -> list[int]:
        return [church.id for church in self.churches]

    def has_role_at_least(self, role: Role) -> bool:
        return self.role_enum.is_at_least(role)
