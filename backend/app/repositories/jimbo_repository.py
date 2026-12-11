from dataclasses import dataclass

from sqlalchemy import Select, func, select

from app.models.church import Church
from app.models.jimbo import Jimbo
from app.models.mtaa import Mtaa
from app.repositories.base_repository import BaseRepository


@dataclass(frozen=True)
class JimboStats:
    mitaa: int = 0
    churches: int = 0
    members: int = 0


class JimboRepository(BaseRepository[Jimbo]):
    model = Jimbo

    def base_query(self) -> Select:
        return select(Jimbo).order_by(Jimbo.region, Jimbo.district, Jimbo.name)

    def has_active_mitaa(self, jimbo_id: int) -> bool:
        query = select(Mtaa.id).where(Mtaa.jimbo_id == jimbo_id, Mtaa.is_active.is_(True)).limit(1)
        return self.db.scalar(query) is not None

    def stats(self, jimbo_ids: list[int]) -> dict[int, JimboStats]:
        """Idadi ya mitaa, makanisa na waumini hai kwa kila jimbo (query mbili tu, bila kujali idadi ya majimbo)."""
        if not jimbo_ids:
            return {}
        mitaa_query = (
            select(Mtaa.jimbo_id, func.count(Mtaa.id))
            .where(Mtaa.jimbo_id.in_(jimbo_ids), Mtaa.is_active.is_(True))
            .group_by(Mtaa.jimbo_id)
        )
        church_query = (
            select(Mtaa.jimbo_id, func.count(Church.id), func.coalesce(func.sum(Church.member_count), 0))
            .join(Church, Church.mtaa_id == Mtaa.id)
            .where(Mtaa.jimbo_id.in_(jimbo_ids), Mtaa.is_active.is_(True), Church.is_active.is_(True))
            .group_by(Mtaa.jimbo_id)
        )
        mitaa = dict(self.db.execute(mitaa_query).all())
        churches = {jimbo_id: (count, members) for jimbo_id, count, members in self.db.execute(church_query)}
        return {
            jimbo_id: JimboStats(
                mitaa=mitaa.get(jimbo_id, 0),
                churches=churches.get(jimbo_id, (0, 0))[0],
                members=int(churches.get(jimbo_id, (0, 0))[1]),
            )
            for jimbo_id in jimbo_ids
        }
