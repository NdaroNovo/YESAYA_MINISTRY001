from sqlalchemy import Select, select

from app.models.offering_type import OfferingType
from app.repositories.base_repository import BaseRepository


class OfferingTypeRepository(BaseRepository[OfferingType]):
    model = OfferingType

    def base_query(self) -> Select:
        return select(OfferingType).where(OfferingType.is_active.is_(True)).order_by(OfferingType.id)

    def get_by_slug(self, slug: str) -> OfferingType | None:
        return self.db.scalars(select(OfferingType).where(OfferingType.slug == slug)).first()
