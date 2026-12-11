"""Majukumu (roles) ya watumiaji na ngazi zake."""

from enum import StrEnum


class Role(StrEnum):
    VIEWER = "viewer"
    CHURCH_LEADER = "church_leader"
    MTAA_LEADER = "mtaa_leader"
    JIMBO_ADMIN = "jimbo_admin"
    SUPER_ADMIN = "super_admin"

    @property
    def level(self) -> int:
        return ROLE_LEVELS[self]

    def is_at_least(self, other: "Role") -> bool:
        return self.level >= other.level


ROLE_LEVELS: dict[Role, int] = {
    Role.VIEWER: 0,
    Role.CHURCH_LEADER: 1,
    Role.MTAA_LEADER: 2,
    Role.JIMBO_ADMIN: 3,
    Role.SUPER_ADMIN: 4,
}
