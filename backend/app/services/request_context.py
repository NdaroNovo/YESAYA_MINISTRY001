from dataclasses import dataclass
from decimal import Decimal

from app.models.user import User


@dataclass
class RequestContext:
    """Taarifa za request ya sasa zinazohitajika na services: nani, kutoka wapi (IP na GPS)."""

    user: User | None = None
    ip_address: str | None = None
    latitude: Decimal | None = None
    longitude: Decimal | None = None
    path: str = ""
