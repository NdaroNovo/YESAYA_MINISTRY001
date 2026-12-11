from sqlalchemy import ForeignKey, Integer, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.database import Base
from app.models.base import TimestampMixin

# MEDIUMBLOB kwenye MySQL (hadi 16 MB); BLOB kwenye SQLite.
PHOTO_COLUMN_LENGTH = 16 * 1024 * 1024 - 1


class UserPhoto(TimestampMixin, Base):
    """Picha ya mtumiaji; iko kwenye jedwali lake ili orodha za watumiaji zisipakie picha zote."""

    __tablename__ = "user_photos"

    user_id: Mapped[int] = mapped_column(Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True)
    content_type: Mapped[str] = mapped_column(String(50))
    data: Mapped[bytes] = mapped_column(LargeBinary(length=PHOTO_COLUMN_LENGTH))
