from sqlalchemy import Select, select
from sqlalchemy.orm import selectinload

from app.models.church import Church
from app.models.mtaa import Mtaa
from app.repositories.base_repository import BaseRepository


class ChurchRepository(BaseRepository[Church]):
    model = Church

    def base_query(self) -> Select:
        """Makanisa hai ambayo mtaa wake pia uko hai."""
        return (
            select(Church)
            .join(Church.mtaa)
            .where(Church.is_active.is_(True), Mtaa.is_active.is_(True))
            .options(selectinload(Church.mtaa).selectinload(Mtaa.jimbo))
            .order_by(Church.name)
        )

    def active_by_ids(self, church_ids: list[int]) -> list[Church]:
        if not church_ids:
            return []
        return self.find_all(self.base_query().where(Church.id.in_(church_ids)))
