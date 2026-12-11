from sqlalchemy import Select, select
from sqlalchemy.orm import selectinload

from app.models.church import Church
from app.models.mtaa import Mtaa
from app.models.offering import Offering
from app.repositories.base_repository import BaseRepository


class OfferingRepository(BaseRepository[Offering]):
    model = Offering

    def base_query(self) -> Select:
        return (
            select(Offering)
            .join(Offering.church)
            .where(Church.is_active.is_(True))
            .options(
                selectinload(Offering.church).selectinload(Church.mtaa).selectinload(Mtaa.jimbo),
                selectinload(Offering.offering_type),
            )
            .order_by(Offering.year.desc(), Offering.month.desc(), Church.name)
        )
