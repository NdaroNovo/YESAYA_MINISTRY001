from decimal import Decimal

from sqlalchemy import Boolean, Integer, Numeric, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base


class OfferingType(Base):
    """Aina ya toleo (Zaka, Shukrani, ...) pamoja na asilimia za mgawanyo kati ya Kanisa na Jimbo."""

    __tablename__ = "offering_types"

    id: Mapped[int] = mapped_column(Integer, primary_key=True)
    name: Mapped[str] = mapped_column(String(255))
    slug: Mapped[str] = mapped_column(String(50), unique=True)
    kind: Mapped[str] = mapped_column(String(20), default="custom")
    church_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal(0))
    field_percentage: Mapped[Decimal] = mapped_column(Numeric(5, 2), default=Decimal(0))
    description: Mapped[str] = mapped_column(Text, default="")
    is_active: Mapped[bool] = mapped_column(Boolean, default=True)

    def split(self, amount: Decimal) -> tuple[Decimal, Decimal]:
        """Gawa kiasi: (sehemu ya kanisa, sehemu ya jimbo)."""
        church_share = (amount * Decimal(self.church_percentage) / 100).quantize(Decimal("0.01"))
        field_share = (amount * Decimal(self.field_percentage) / 100).quantize(Decimal("0.01"))
        return church_share, field_share
