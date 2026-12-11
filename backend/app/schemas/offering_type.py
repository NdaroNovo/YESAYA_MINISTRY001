from decimal import Decimal

from pydantic import BaseModel, Field

from app.models.offering_type import OfferingType

Percentage = Field(ge=0, le=100)


class OfferingTypeCreate(BaseModel):
    name: str = Field(min_length=1, max_length=255)
    slug: str = Field(min_length=1, max_length=50, pattern=r"^[a-z0-9-_]+$")
    kind: str = Field(default="custom", max_length=20)
    church_percentage: Decimal = Percentage
    field_percentage: Decimal = Percentage
    description: str = ""


class OfferingTypeUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=255)
    church_percentage: Decimal | None = Field(default=None, ge=0, le=100)
    field_percentage: Decimal | None = Field(default=None, ge=0, le=100)
    description: str | None = None


class OfferingTypeOut(BaseModel):
    id: int
    name: str
    slug: str
    kind: str
    church_percentage: Decimal
    field_percentage: Decimal
    description: str
    is_active: bool

    @classmethod
    def from_model(cls, offering_type: OfferingType) -> "OfferingTypeOut":
        return cls(
            id=offering_type.id,
            name=offering_type.name,
            slug=offering_type.slug,
            kind=offering_type.kind,
            church_percentage=offering_type.church_percentage,
            field_percentage=offering_type.field_percentage,
            description=offering_type.description,
            is_active=offering_type.is_active,
        )
