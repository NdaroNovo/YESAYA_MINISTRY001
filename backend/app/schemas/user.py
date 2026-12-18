from datetime import datetime
from decimal import Decimal

from pydantic import BaseModel, Field

from app.core.roles import Role
from app.models.user import User


class UserBase(BaseModel):
    email: str = Field(default="", max_length=254)
    full_name: str = Field(default="", max_length=255)
    phone: str = Field(default="", max_length=20)
    role: Role = Role.VIEWER
    assigned_jimbo: int | None = None
    assigned_mtaa: int | None = None
    assigned_churches: list[int] = Field(default_factory=list)
    is_active: bool = True
    use_location: bool = True


class UserCreate(UserBase):
    username: str = Field(min_length=1, max_length=150)
    password: str = ""


class UserUpdate(BaseModel):
    username: str | None = Field(default=None, min_length=1, max_length=150)
    password: str | None = None
    email: str | None = Field(default=None, max_length=254)
    full_name: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=20)
    role: Role | None = None
    assigned_jimbo: int | None = None
    assigned_mtaa: int | None = None
    assigned_churches: list[int] | None = None
    is_active: bool | None = None
    use_location: bool | None = None


class ProfileUpdate(BaseModel):
    """Mtumiaji anahariri taarifa zake mwenyewe; role, eneo na hali ya akaunti haviguswi hapa."""

    username: str | None = Field(default=None, min_length=1, max_length=150)
    full_name: str | None = Field(default=None, max_length=255)
    email: str | None = Field(default=None, max_length=254)
    phone: str | None = Field(default=None, max_length=20)
    use_location: bool | None = None


class PhotoUpload(BaseModel):
    """Picha kama data URL, mf. `data:image/jpeg;base64,...` (web na simu huipunguza ukubwa kabla ya kutuma)."""

    image: str = Field(min_length=1)


class AssignedChurch(BaseModel):
    id: int
    name: str
    mtaa_name: str


class UserOut(BaseModel):
    id: int
    username: str
    email: str
    full_name: str
    role: str
    phone: str
    assigned_jimbo: int | None
    assigned_jimbo_name: str
    assigned_mtaa: int | None
    assigned_mtaa_name: str
    assigned_churches: list[AssignedChurch]
    # Kanisa la kwanza; linabaki kwa ajili ya app ya simu ya zamani.
    assigned_church: int | None
    assigned_church_name: str
    is_active: bool
    use_location: bool
    must_change_password: bool
    tour_completed: bool = False
    photo_version: str | None
    last_login: datetime | None
    last_login_latitude: Decimal | None
    last_login_longitude: Decimal | None
    last_login_ip: str | None

    @classmethod
    def from_model(cls, user: User) -> "UserOut":
        churches = [AssignedChurch(id=c.id, name=c.name, mtaa_name=c.mtaa.name) for c in user.churches]
        return cls(
            id=user.id,
            username=user.username,
            email=user.email,
            full_name=user.full_name,
            role=user.role,
            phone=user.phone,
            assigned_jimbo=user.assigned_jimbo_id,
            assigned_jimbo_name=user.assigned_jimbo.name if user.assigned_jimbo else "",
            assigned_mtaa=user.assigned_mtaa_id,
            assigned_mtaa_name=user.assigned_mtaa.name if user.assigned_mtaa else "",
            assigned_churches=churches,
            assigned_church=churches[0].id if churches else None,
            assigned_church_name=", ".join(c.name for c in churches),
            is_active=user.is_active,
            use_location=user.use_location,
            must_change_password=user.must_change_password,
            tour_completed=bool(user.tour_completed),
            photo_version=photo_version(user),
            last_login=user.last_login,
            last_login_latitude=user.last_login_latitude,
            last_login_longitude=user.last_login_longitude,
            last_login_ip=user.last_login_ip,
        )


def photo_version(user: User) -> str | None:
    """Hubadilika picha ikibadilishwa, ili web/simu zijue kupakua upya."""
    return str(int(user.photo_updated_at.timestamp())) if user.photo_updated_at else None
