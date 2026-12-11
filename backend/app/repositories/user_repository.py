from sqlalchemy import Select, func, select
from sqlalchemy.orm import selectinload

from app.models.church import Church
from app.models.user import User
from app.models.user_photo import UserPhoto
from app.repositories.base_repository import BaseRepository


class UserRepository(BaseRepository[User]):
    model = User

    def base_query(self) -> Select:
        return (
            select(User)
            .options(
                selectinload(User.assigned_jimbo),
                selectinload(User.assigned_mtaa),
                selectinload(User.churches).selectinload(Church.mtaa),
            )
            .order_by(User.username)
        )

    def get_by_username(self, username: str) -> User | None:
        """Jina la mtumiaji halitofautishi herufi kubwa/ndogo ('Yesaya' == 'yesaya')."""
        return self.db.scalars(self.base_query().where(func.lower(User.username) == username.lower())).first()

    def username_taken(self, username: str, exclude_id: int | None = None) -> bool:
        query = select(User.id).where(func.lower(User.username) == username.lower())
        if exclude_id is not None:
            query = query.where(User.id != exclude_id)
        return self.db.scalar(query) is not None

    def has_active_super_admin(self) -> bool:
        query = select(User.id).where(User.role == "super_admin", User.is_active.is_(True)).limit(1)
        return self.db.scalar(query) is not None

    def get_photo(self, user_id: int) -> UserPhoto | None:
        return self.db.get(UserPhoto, user_id)
