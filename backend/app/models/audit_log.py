from datetime import datetime
from decimal import Decimal

from sqlalchemy import ForeignKey, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.core.i18n import MESSAGES, t
from app.models.base import UtcDateTime, utc_now
from app.models.user import User


class AuditLog(Base):
    """Kumbukumbu ya nani alifanya nini, lini na wapi."""

    __tablename__ = "audit_logs"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    user_id: Mapped[int | None] = mapped_column(ForeignKey("users.id", ondelete="SET NULL"), index=True)
    action: Mapped[str] = mapped_column(String(20), index=True)
    path: Mapped[str] = mapped_column(String(500), default="")
    ip_address: Mapped[str | None] = mapped_column(String(45))
    latitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))
    longitude: Mapped[Decimal | None] = mapped_column(Numeric(9, 6))
    description: Mapped[str] = mapped_column(Text, default="")
    # Kitu kilichoguswa (mf. "church" #5): maelezo yanatengenezwa kwa lugha ya anayesoma.
    resource: Mapped[str | None] = mapped_column(String(30))
    entity_id: Mapped[int | None] = mapped_column(Integer)
    created_at: Mapped[datetime] = mapped_column(UtcDateTime(), default=utc_now, index=True)

    user: Mapped[User | None] = relationship()

    def describe(self) -> str:
        """Maelezo ya kitendo kwa lugha ya ombi la sasa (kumbukumbu za zamani zinabaki kama zilivyo)."""
        if self.action == "LOGIN":
            return t("audit.login")
        if self.resource == "password":
            return t("audit.password_changed")
        action_key = f"audit.{self.action.lower()}"
        resource_key = f"resource.{self.resource}"
        if action_key in MESSAGES and resource_key in MESSAGES:
            return t(action_key, resource=t(resource_key), entity_id=self.entity_id)
        return self.description
