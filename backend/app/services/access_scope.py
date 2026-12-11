"""Sheria za nani anaona nini (ulinzi wa taarifa).

Kila mtumiaji ana eneo moja analoruhusiwa, kulingana na role yake na alichopewa:

  Role               | Eneo
  -------------------|------------------------------------------------
  Super Admin        | kila kitu
  Jimbo Admin        | jimbo alilopewa tu (mitaa, makanisa na taarifa zake)
  Kiongozi wa Mtaa   | mtaa alioupewa tu
  Kiongozi wa Kanisa | kanisa moja au zaidi alilopewa
  Viewer             | jimbo alilopewa; bila jimbo anaona yote (kusoma tu)

Asiyepewa eneo linalohitajika na role yake haoni chochote, ili taarifa zisichanganyike.
"""

from enum import Enum

from sqlalchemy import Select, false, or_, select

from app.core.errors import PermissionDeniedError
from app.core.i18n import t
from app.core.roles import Role
from app.models.church import Church
from app.models.jimbo import Jimbo
from app.models.mtaa import Mtaa
from app.models.user import User
from app.models.user_church import user_churches


class ScopeLevel(Enum):
    ALL = "all"
    JIMBO = "jimbo"
    MTAA = "mtaa"
    CHURCHES = "churches"
    NONE = "none"


class AccessScope:
    def __init__(self, user: User):
        self.user = user
        self.level = self._resolve_level()

    # ---------- Role na eneo ----------

    @property
    def role(self) -> Role:
        return self.user.role_enum

    @property
    def sees_everything(self) -> bool:
        return self.level == ScopeLevel.ALL

    def is_at_least(self, role: Role) -> bool:
        return self.user.has_role_at_least(role)

    def require(self, role: Role, message: str | None = None) -> None:
        if not self.is_at_least(role):
            raise PermissionDeniedError(message or t("common.no_permission"))

    def _resolve_level(self) -> ScopeLevel:
        user = self.user
        match self.role:
            case Role.SUPER_ADMIN:
                return ScopeLevel.ALL
            case Role.JIMBO_ADMIN:
                return ScopeLevel.JIMBO if user.assigned_jimbo_id else ScopeLevel.NONE
            case Role.MTAA_LEADER:
                return ScopeLevel.MTAA if user.assigned_mtaa_id else ScopeLevel.NONE
            case Role.CHURCH_LEADER:
                return ScopeLevel.CHURCHES
            case _:
                return ScopeLevel.JIMBO if user.assigned_jimbo_id else ScopeLevel.ALL

    # ---------- Subqueries za vitambulisho vinavyoonekana ----------

    def _own_church_ids(self) -> Select:
        return select(user_churches.c.church_id).where(user_churches.c.user_id == self.user.id)

    def _jimbo_mtaa_ids(self) -> Select:
        return select(Mtaa.id).where(Mtaa.jimbo_id == self.user.assigned_jimbo_id)

    def visible_church_ids(self) -> Select | None:
        """`None` maana yake ni makanisa yote."""
        match self.level:
            case ScopeLevel.ALL:
                return None
            case ScopeLevel.JIMBO:
                return select(Church.id).where(Church.mtaa_id.in_(self._jimbo_mtaa_ids()))
            case ScopeLevel.MTAA:
                return select(Church.id).where(Church.mtaa_id == self.user.assigned_mtaa_id)
            case ScopeLevel.CHURCHES:
                return self._own_church_ids()
        return select(Church.id).where(false())

    # ---------- Kupunguza queries ----------

    def restrict_churches(self, query: Select) -> Select:
        """Punguza query yenye `Church` (au iliyounganishwa na Church) kulingana na eneo."""
        match self.level:
            case ScopeLevel.ALL:
                return query
            case ScopeLevel.JIMBO:
                return query.where(Church.mtaa_id.in_(self._jimbo_mtaa_ids()))
            case ScopeLevel.MTAA:
                return query.where(Church.mtaa_id == self.user.assigned_mtaa_id)
            case ScopeLevel.CHURCHES:
                return query.where(Church.id.in_(self._own_church_ids()))
        return query.where(false())

    def restrict_mitaa(self, query: Select) -> Select:
        match self.level:
            case ScopeLevel.ALL:
                return query
            case ScopeLevel.JIMBO:
                return query.where(Mtaa.jimbo_id == self.user.assigned_jimbo_id)
            case ScopeLevel.MTAA:
                return query.where(Mtaa.id == self.user.assigned_mtaa_id)
            case ScopeLevel.CHURCHES:
                own_mitaa = select(Church.mtaa_id).where(Church.id.in_(self._own_church_ids()))
                return query.where(Mtaa.id.in_(own_mitaa))
        return query.where(false())

    def restrict_jimbos(self, query: Select) -> Select:
        match self.level:
            case ScopeLevel.ALL:
                return query
            case ScopeLevel.JIMBO:
                return query.where(Jimbo.id == self.user.assigned_jimbo_id)
            case ScopeLevel.MTAA:
                return query.where(Jimbo.id.in_(select(Mtaa.jimbo_id).where(Mtaa.id == self.user.assigned_mtaa_id)))
            case ScopeLevel.CHURCHES:
                own_jimbos = (
                    select(Mtaa.jimbo_id).join(Church, Church.mtaa_id == Mtaa.id).where(Church.id.in_(self._own_church_ids()))
                )
                return query.where(Jimbo.id.in_(own_jimbos))
        return query.where(false())

    def restrict_users(self, query: Select) -> Select:
        """Watumiaji walio ndani ya eneo hili (pamoja na mtumiaji mwenyewe)."""
        if self.level == ScopeLevel.ALL:
            return query
        if self.level != ScopeLevel.JIMBO:
            return query.where(User.id == self.user.id)
        mitaa = self._jimbo_mtaa_ids()
        churches_in_jimbo = select(Church.id).where(Church.mtaa_id.in_(mitaa))
        users_with_church = select(user_churches.c.user_id).where(user_churches.c.church_id.in_(churches_in_jimbo))
        return query.where(
            or_(
                User.id == self.user.id,
                User.assigned_jimbo_id == self.user.assigned_jimbo_id,
                User.assigned_mtaa_id.in_(mitaa),
                User.id.in_(users_with_church),
            )
        )

    # ---------- Ruhusa za kuandika ----------

    def ensure_can_manage_jimbo(self, jimbo_id: int) -> None:
        """Jimbo Admin anasimamia jimbo lake tu."""
        if self.level != ScopeLevel.ALL and jimbo_id != self.user.assigned_jimbo_id:
            raise PermissionDeniedError(t("permission.own_jimbo_only"))

    def ensure_can_manage_mtaa(self, mtaa: Mtaa) -> None:
        """Jimbo Admin -> mitaa ya jimbo lake; Kiongozi wa Mtaa -> mtaa wake tu."""
        if self.level == ScopeLevel.ALL:
            return
        if self.level == ScopeLevel.JIMBO and mtaa.jimbo_id == self.user.assigned_jimbo_id:
            return
        if self.level == ScopeLevel.MTAA and mtaa.id == self.user.assigned_mtaa_id:
            return
        raise PermissionDeniedError(t("permission.own_mtaa_only"))
