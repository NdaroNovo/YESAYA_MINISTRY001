"""Repository ya msingi: shughuli za kawaida za database kwa model yoyote."""

from dataclasses import dataclass
from typing import Generic, TypeVar

from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session

from app.core.database import Base

ModelT = TypeVar("ModelT", bound=Base)


@dataclass(frozen=True)
class PageRequest:
    page: int = 1
    page_size: int = 1000

    @property
    def offset(self) -> int:
        return (self.page - 1) * self.page_size


class BaseRepository(Generic[ModelT]):
    model: type[ModelT]

    def __init__(self, db: Session):
        self.db = db

    def base_query(self) -> Select:
        """Query ya msingi (repositories zinaweza kuongeza eager loading au vichujio)."""
        return select(self.model)

    def get(self, entity_id: int, query: Select | None = None) -> ModelT | None:
        query = query if query is not None else self.base_query()
        return self.db.scalars(query.where(self.model.id == entity_id)).first()

    def find_all(self, query: Select) -> list[ModelT]:
        return list(self.db.scalars(query).unique().all())

    def paginate(self, query: Select, page: PageRequest) -> tuple[list[ModelT], int]:
        total = self.db.scalar(select(func.count()).select_from(query.order_by(None).subquery())) or 0
        items = self.db.scalars(query.offset(page.offset).limit(page.page_size)).unique().all()
        return list(items), total

    @staticmethod
    def search(query: Select, text: str | None, *columns) -> Select:
        """Tafuta neno (bila kujali herufi kubwa/ndogo) kwenye safu yoyote kati ya `columns`."""
        text = (text or "").strip().lower()
        if not text:
            return query
        pattern = f"%{text}%"
        return query.where(or_(*(func.lower(column).like(pattern) for column in columns)))

    def add(self, entity: ModelT) -> ModelT:
        self.db.add(entity)
        self.db.flush()
        return entity

    def delete(self, entity: ModelT) -> None:
        self.db.delete(entity)
        self.db.flush()
