from __future__ import annotations

from dataclasses import dataclass

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.errors import NotFoundError, PermissionDeniedError, ValidationError
from app.core.i18n import t
from app.core.images import InvalidImageError, decode_data_url
from app.core.roles import Role
from app.core.security import PasswordHasher, PasswordPolicy
from app.models.base import utc_now
from app.models.jimbo import Jimbo
from app.models.mtaa import Mtaa
from app.models.user import User
from app.models.user_photo import UserPhoto
from app.repositories.base_repository import PageRequest
from app.repositories.church_repository import ChurchRepository
from app.repositories.user_repository import UserRepository
from app.schemas.user import ProfileUpdate, UserCreate, UserUpdate
from app.services.audit_logger import AuditAction
from app.services.base_service import BaseService

# Eneo linalotumika kwa kila role; mengine yanafutwa ili ruhusa zisichanganyike.
ROLE_ASSIGNMENT = {
    Role.SUPER_ADMIN: None,
    Role.JIMBO_ADMIN: "assigned_jimbo",
    Role.MTAA_LEADER: "assigned_mtaa",
    Role.CHURCH_LEADER: "assigned_churches",
    Role.VIEWER: "assigned_jimbo",
}
REQUIRED_ASSIGNMENT = {Role.JIMBO_ADMIN, Role.MTAA_LEADER, Role.CHURCH_LEADER}


@dataclass(frozen=True)
class UserFilters:
    search: str | None = None
    role: str | None = None


@dataclass(frozen=True)
class Assignment:
    jimbo_id: int | None = None
    mtaa_id: int | None = None
    church_ids: tuple[int, ...] = ()


class UserService(BaseService):
    """Watumiaji.

    - Super Admin: anaunda, kuhariri na kuzima akaunti zote.
    - Jimbo Admin: anasoma watumiaji wa jimbo lake tu.
    - Kila mtumiaji: anahariri wasifu wake (isipokuwa role na eneo) na picha yake.
    """

    resource = "user"

    def __init__(self, db: Session, context):
        super().__init__(db, context)
        self.users = UserRepository(db)
        self.churches = ChurchRepository(db)
        self.hasher = PasswordHasher()
        self.policy = PasswordPolicy()

    # ---------- Kusoma ----------

    def _visible(self):
        return self.scope.restrict_users(self.users.base_query())

    def list(self, page: PageRequest, filters: UserFilters | None = None) -> tuple[list[User], int]:
        self.scope.require(Role.JIMBO_ADMIN)
        filters = filters or UserFilters()
        query = self.users.search(self._visible(), filters.search, User.username, User.full_name, User.email, User.phone)
        if filters.role:
            query = query.where(User.role == filters.role)
        return self.users.paginate(query, page)

    def get(self, user_id: int) -> User:
        self.scope.require(Role.JIMBO_ADMIN)
        return self._get_or_404(user_id)

    def me(self) -> User:
        return self._get_or_404(self.current_user.id, scoped=False)

    # ---------- Super Admin ----------

    def create(self, data: UserCreate) -> User:
        self.scope.require(Role.SUPER_ADMIN)
        if not data.password:
            raise ValidationError({"password": [t("user.password_required")]})
        assignment = self._validate(data.username, data.password, data.role, data.model_dump())

        user = User(password_hash=self.hasher.hash(data.password), must_change_password=True)
        self._apply(user, data.model_dump(exclude={"password", *self._assignment_fields()}))
        self._assign(user, assignment)
        self.users.add(user)
        self._commit(AuditAction.CREATE, user)
        return self._get_or_404(user.id, scoped=False)

    def update(self, user_id: int, data: UserUpdate) -> User:
        self.scope.require(Role.SUPER_ADMIN)
        user = self._get_or_404(user_id)
        changes = data.model_dump(exclude_unset=True)
        password = changes.pop("password", None)
        role = changes.get("role", user.role_enum)
        current = {
            "assigned_jimbo": user.assigned_jimbo_id,
            "assigned_mtaa": user.assigned_mtaa_id,
            "assigned_churches": user.church_ids,
        }
        assignment = self._validate(changes.get("username", user.username), password, role, {**current, **changes}, user.id)

        self._apply(user, {k: v for k, v in changes.items() if k not in self._assignment_fields()})
        self._assign(user, assignment)
        if password:
            # Nenosiri lililowekwa na msimamizi linabadilishwa na mwenye akaunti akiingia.
            user.password_hash = self.hasher.hash(password)
            user.must_change_password = True
        self._commit(AuditAction.UPDATE, user)
        return self._get_or_404(user.id, scoped=False)

    def deactivate(self, user_id: int) -> None:
        """Akaunti haifutwi kabisa; inazimwa ili kumbukumbu zake zibaki."""
        self.scope.require(Role.SUPER_ADMIN)
        user = self._get_or_404(user_id)
        if user.id == self.current_user.id:
            raise PermissionDeniedError(t("permission.cannot_delete_self"))
        user.is_active = False
        self._commit(AuditAction.DELETE, user)

    # ---------- Mtumiaji mwenyewe ----------

    def complete_tour(self) -> User:
        """Mwongozo wa mara ya kwanza umeonekana (au umerukwa): usionyeshwe tena, hata kwenye kifaa kingine."""
        user = self.me()
        if not user.tour_completed:
            user.tour_completed = True
            self.db.commit()
        return user

    def update_profile(self, data: ProfileUpdate) -> User:
        user = self.me()
        changes = data.model_dump(exclude_unset=True)
        if "username" in changes:
            changes["username"] = changes["username"].strip()
            if self.users.username_taken(changes["username"], exclude_id=user.id):
                raise ValidationError({"username": [t("user.username_taken")]})
        self._apply(user, changes)
        self._commit(AuditAction.UPDATE, user)
        return self.me()

    def set_photo(self, user_id: int, image: str) -> User:
        user = self._photo_owner(user_id)
        max_bytes = get_settings().photo_max_kb * 1024
        try:
            decoded = decode_data_url(image, max_bytes)
        except InvalidImageError as error:
            key = "photo.too_large" if str(error) == "size" else "photo.invalid"
            raise ValidationError({"image": [t(key, max_kb=get_settings().photo_max_kb)]}) from error

        photo = self.users.get_photo(user.id) or UserPhoto(user_id=user.id)
        photo.content_type = decoded.content_type
        photo.data = decoded.data
        self.db.add(photo)
        user.photo_updated_at = utc_now()
        self._commit(AuditAction.UPDATE, user)
        return self._get_or_404(user.id, scoped=False)

    def remove_photo(self, user_id: int) -> User:
        user = self._photo_owner(user_id)
        photo = self.users.get_photo(user.id)
        if photo is not None:
            self.db.delete(photo)
        user.photo_updated_at = None
        self._commit(AuditAction.UPDATE, user)
        return self._get_or_404(user.id, scoped=False)

    def get_photo(self, user_id: int) -> UserPhoto:
        if user_id != self.current_user.id:
            self.get(user_id)  # ruhusa ileile ya kumwona mtumiaji
        photo = self.users.get_photo(user_id)
        if photo is None:
            raise NotFoundError(t("photo.not_found"))
        return photo

    # ---------- Wasaidizi ----------

    def _photo_owner(self, user_id: int) -> User:
        """Mtumiaji anabadilisha picha yake; Super Admin anaweza kubadilisha ya yeyote."""
        if user_id != self.current_user.id:
            self.scope.require(Role.SUPER_ADMIN)
        return self._get_or_404(user_id, scoped=False)

    def _get_or_404(self, user_id: int, scoped: bool = True) -> User:
        query = self._visible() if scoped else self.users.base_query()
        user = self.users.get(user_id, query)
        if user is None:
            raise NotFoundError(t("user.not_found"))
        return user

    @staticmethod
    def _assignment_fields() -> set[str]:
        return {"assigned_jimbo", "assigned_mtaa", "assigned_churches"}

    def _assign(self, user: User, assignment: Assignment) -> None:
        user.assigned_jimbo_id = assignment.jimbo_id
        user.assigned_mtaa_id = assignment.mtaa_id
        user.churches = self.churches.active_by_ids(list(assignment.church_ids))

    def _validate(
        self,
        username: str,
        password: str | None,
        role: Role,
        values: dict,
        user_id: int | None = None,
    ) -> Assignment:
        """Hakikisha jina, nenosiri na eneo la role; rudisha eneo pekee linalohusika na role hiyo."""
        errors: dict[str, list[str]] = {}
        if self.users.username_taken(username, exclude_id=user_id):
            errors["username"] = [t("user.username_taken")]
        if password:
            problems = self.policy.problems(password, username)
            if problems:
                errors["password"] = problems

        field = ROLE_ASSIGNMENT[role]
        assignment = Assignment()
        if field == "assigned_jimbo":
            jimbo_id = values.get("assigned_jimbo")
            if jimbo_id and self.db.get(Jimbo, jimbo_id):
                assignment = Assignment(jimbo_id=jimbo_id)
            elif role in REQUIRED_ASSIGNMENT or jimbo_id:
                errors[field] = [t("user.choose_jimbo")]
        elif field == "assigned_mtaa":
            mtaa = self.db.get(Mtaa, values.get("assigned_mtaa") or 0)
            if mtaa and mtaa.is_active:
                assignment = Assignment(mtaa_id=mtaa.id)
            else:
                errors[field] = [t("user.choose_mtaa")]
        elif field == "assigned_churches":
            requested = list(dict.fromkeys(values.get("assigned_churches") or []))
            found = [church.id for church in self.churches.active_by_ids(requested)]
            if not requested or len(found) != len(requested):
                errors[field] = [t("user.choose_church")]
            else:
                assignment = Assignment(church_ids=tuple(found))
        if errors:
            raise ValidationError(errors)
        return assignment
