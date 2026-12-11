from dataclasses import dataclass

from sqlalchemy import Select, func, select, update
from sqlalchemy.orm import selectinload

from app.models.church import Church
from app.models.mtaa import Mtaa
from app.repositories.base_repository import BaseRepository


@dataclass(frozen=True)
class MtaaStats:
    churches: int = 0
    members: int = 0


class MtaaRepository(BaseRepository[Mtaa]):
    model = Mtaa

    def base_query(self) -> Select:
        return (
            select(Mtaa)
            .where(Mtaa.is_active.is_(True))
            .options(selectinload(Mtaa.jimbo))
            .order_by(Mtaa.name)
        )

    def stats(self, mtaa_ids: list[int]) -> dict[int, MtaaStats]:
        if not mtaa_ids:
            return {}
        query = (
            select(Church.mtaa_id, func.count(Church.id), func.coalesce(func.sum(Church.member_count), 0))
            .where(Church.mtaa_id.in_(mtaa_ids), Church.is_active.is_(True))
            .group_by(Church.mtaa_id)
        )
        return {mtaa_id: MtaaStats(churches=count, members=int(members)) for mtaa_id, count, members in self.db.execute(query)}

    def deactivate_churches(self, mtaa_id: int) -> None:
        self.db.execute(update(Church).where(Church.mtaa_id == mtaa_id).values(is_active=False))
