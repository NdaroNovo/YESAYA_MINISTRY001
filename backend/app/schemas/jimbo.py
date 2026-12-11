from datetime import datetime

from pydantic import BaseModel, Field

from app.models.jimbo import Jimbo
from app.repositories.jimbo_repository import JimboStats


class JimboCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    district: str = Field(default="", max_length=255)
    region: str = Field(default="", max_length=255)
    address: str = ""
    phone: str = Field(default="", max_length=50)
    email: str = Field(default="", max_length=254)


class JimboUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    district: str | None = Field(default=None, max_length=255)
    region: str | None = Field(default=None, max_length=255)
    address: str | None = None
    phone: str | None = Field(default=None, max_length=50)
    email: str | None = Field(default=None, max_length=254)


class JimboOut(BaseModel):
    id: int
    name: str
    district: str
    region: str
    address: str
    phone: str
    email: str
    logo: str | None = None
    mitaa_count: int = 0
    church_count: int = 0
    member_count: int = 0
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, jimbo: Jimbo, stats: JimboStats | None = None) -> "JimboOut":
        stats = stats or JimboStats()
        return cls(
            mitaa_count=stats.mitaa,
            church_count=stats.churches,
            member_count=stats.members,
            id=jimbo.id,
            name=jimbo.name,
            district=jimbo.district,
            region=jimbo.region,
            address=jimbo.address,
            phone=jimbo.phone,
            email=jimbo.email,
            created_at=jimbo.created_at,
            updated_at=jimbo.updated_at,
        )
