from datetime import datetime

from pydantic import BaseModel, Field

from app.models.mtaa import Mtaa
from app.repositories.mtaa_repository import MtaaStats


class MtaaCreate(BaseModel):
    jimbo: int
    name: str = Field(min_length=1, max_length=255)
    leader_name: str = Field(default="", max_length=255)
    phone: str = Field(default="", max_length=50)
    location: str = Field(default="", max_length=255)


class MtaaUpdate(BaseModel):
    jimbo: int | None = None
    name: str | None = Field(default=None, min_length=1, max_length=255)
    leader_name: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=50)
    location: str | None = Field(default=None, max_length=255)


class MtaaOut(BaseModel):
    id: int
    jimbo: int
    jimbo_name: str
    jimbo_region: str
    jimbo_district: str
    church_count: int
    member_count: int
    name: str
    leader_name: str
    phone: str
    location: str
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, mtaa: Mtaa, stats: MtaaStats | None = None) -> "MtaaOut":
        stats = stats or MtaaStats()
        return cls(
            id=mtaa.id,
            jimbo=mtaa.jimbo_id,
            jimbo_name=mtaa.jimbo.name,
            jimbo_region=mtaa.jimbo.region,
            jimbo_district=mtaa.jimbo.district,
            church_count=stats.churches,
            member_count=stats.members,
            name=mtaa.name,
            leader_name=mtaa.leader_name,
            phone=mtaa.phone,
            location=mtaa.location,
            is_active=mtaa.is_active,
            created_at=mtaa.created_at,
            updated_at=mtaa.updated_at,
        )
