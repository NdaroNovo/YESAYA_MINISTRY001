from datetime import datetime

from pydantic import BaseModel, Field

from app.models.church import Church


class ChurchCreate(BaseModel):
    mtaa: int
    name: str = Field(min_length=1, max_length=255)
    pastor_name: str = Field(default="", max_length=255)
    phone: str = Field(default="", max_length=50)
    address: str = ""
    member_count: int = Field(default=0, ge=0)


class ChurchUpdate(BaseModel):
    mtaa: int | None = None
    name: str | None = Field(default=None, min_length=1, max_length=255)
    pastor_name: str | None = Field(default=None, max_length=255)
    phone: str | None = Field(default=None, max_length=50)
    address: str | None = None
    member_count: int | None = Field(default=None, ge=0)


class ChurchOut(BaseModel):
    id: int
    mtaa: int
    mtaa_name: str
    jimbo: int
    jimbo_name: str
    name: str
    pastor_name: str
    phone: str
    address: str
    member_count: int
    is_active: bool
    created_at: datetime
    updated_at: datetime

    @classmethod
    def from_model(cls, church: Church) -> "ChurchOut":
        return cls(
            id=church.id,
            mtaa=church.mtaa_id,
            mtaa_name=church.mtaa.name,
            jimbo=church.mtaa.jimbo_id,
            jimbo_name=church.mtaa.jimbo.name,
            name=church.name,
            pastor_name=church.pastor_name,
            phone=church.phone,
            address=church.address,
            member_count=church.member_count,
            is_active=church.is_active,
            created_at=church.created_at,
            updated_at=church.updated_at,
        )
