from sqlalchemy import Select, select
from sqlalchemy.orm import selectinload

from app.models.church import Church
from app.models.mtaa import Mtaa
from app.models.evangelism_record import EvangelismRecord
from app.repositories.base_repository import BaseRepository


class EvangelismRecordRepository(BaseRepository[EvangelismRecord]):
    model = EvangelismRecord

    def base_query(self) -> Select:
        return (
            select(EvangelismRecord)
            .join(EvangelismRecord.church)
            .where(Church.is_active.is_(True))
            .options(
                selectinload(EvangelismRecord.church).selectinload(Church.mtaa).selectinload(Mtaa.jimbo),
                selectinload(EvangelismRecord.recorded_by),
            )
            .order_by(EvangelismRecord.year.desc(), EvangelismRecord.month.desc(), Church.name)
        )

    def period_taken(self, church_id: int, month: int, year: int, exclude_id: int | None = None) -> bool:
        query = select(EvangelismRecord.id).where(
            EvangelismRecord.church_id == church_id,
            EvangelismRecord.month == month,
            EvangelismRecord.year == year,
        )
        if exclude_id is not None:
            query = query.where(EvangelismRecord.id != exclude_id)
        return self.db.scalar(query) is not None
