from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.roles import Role
from app.core.security import PasswordHasher
from app.models.user import User
from app.repositories.user_repository import UserRepository


class InitialAdminSeeder:
    """Inaunda Super Admin wa kwanza kutoka INITIAL_ADMIN_USERNAME / INITIAL_ADMIN_PASSWORD.

    Inafanya kazi mara moja tu: kama tayari kuna Super Admin, haigusi chochote. Hivyo nenosiri
    alilobadilisha mtumiaji halirudishwi kuwa la mwanzo hata `seed-defaults` ikiendeshwa kila deploy.
    """

    def __init__(self, db: Session, settings: Settings | None = None):
        self.db = db
        self.settings = settings or get_settings()
        self.users = UserRepository(db)

    def run(self) -> list[str]:
        username = self.settings.initial_admin_username.strip()
        password = self.settings.initial_admin_password
        if not username or not password:
            return ["Super Admin wa kwanza hajawekwa (INITIAL_ADMIN_USERNAME / INITIAL_ADMIN_PASSWORD)."]
        if self._super_admin_exists():
            return ["Super Admin yupo tayari; akaunti ya kwanza haihitajiki."]
        if self.users.get_by_username(username):
            return [f"Jina '{username}' limeshatumika na mtumiaji mwingine."]

        self.users.add(
            User(
                username=username,
                full_name=self.settings.initial_admin_full_name,
                role=Role.SUPER_ADMIN.value,
                password_hash=PasswordHasher().hash(password),
                must_change_password=self.settings.initial_admin_must_change_password,
            )
        )
        self.db.commit()
        return [f"Super Admin '{username}' ameundwa. Ataombwa kubadilisha nenosiri akiingia mara ya kwanza."]

    def _super_admin_exists(self) -> bool:
        query = select(User.id).where(User.role == Role.SUPER_ADMIN.value, User.is_active.is_(True))
        return self.db.scalars(query).first() is not None
