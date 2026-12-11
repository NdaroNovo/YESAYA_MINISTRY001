import json
from decimal import Decimal
from pathlib import Path

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.offering_type import OfferingType
from app.repositories.offering_type_repository import OfferingTypeRepository


def load_default_offering_types(path: Path) -> list[dict]:
    """Aina za matoleo za mwanzo kutoka faili la JSON (DEFAULT_OFFERING_TYPES_FILE)."""
    return json.loads(path.read_text(encoding="utf-8"))["offering_types"]


class OfferingTypeSeeder:
    """Weka aina za matoleo za mwanzo pamoja na asilimia zake za mgawanyo."""

    def __init__(self, db: Session, source: Path | None = None):
        self.db = db
        self.repository = OfferingTypeRepository(db)
        self.source = source or get_settings().default_offering_types_file

    def run(self) -> list[str]:
        """Inaongeza aina ambazo hazipo tu; zilizopo (na asilimia alizoweka Admin) haziguswi.

        Hivyo ni salama kuiendesha kila deploy.
        """
        messages = []
        for item in load_default_offering_types(self.source):
            if self.repository.get_by_slug(item["slug"]) is not None:
                messages.append(f"Ipo tayari: {item['name']}")
                continue
            offering_type = OfferingType(slug=item["slug"])
            self.db.add(offering_type)
            offering_type.name = item["name"]
            offering_type.kind = item["kind"]
            offering_type.church_percentage = Decimal(str(item["church_percentage"]))
            offering_type.field_percentage = Decimal(str(item["field_percentage"]))
            messages.append(f"Imeongezwa: {item['name']}")
        self.db.commit()
        return messages
