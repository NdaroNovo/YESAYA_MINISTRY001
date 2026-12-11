"""Data ya demo: Jimbo 1, Mitaa 3, Makanisa 8, taarifa za miezi 12 na mtumiaji mmoja kwa kila role."""

import random
from datetime import datetime
from decimal import Decimal

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.core.roles import Role
from app.core.security import PasswordHasher
from app.models import AuditLog, Church, EvangelismRecord, Jimbo, Mtaa, Offering, OfferingType, User, UserPhoto, user_churches
from app.seeders.offering_type_seeder import OfferingTypeSeeder

DEMO_PASSWORD = "Demo@2026"
DEMO_JIMBO_NAME = "Jimbo la Mashariki (Demo)"

STRUCTURE = {
    "Mtaa wa Kinondoni": {
        "leader": "Mzee Petro Mushi",
        "location": "Kinondoni, Dar es Salaam",
        "churches": [
            ("Kanisa la Mwenge", "Mch. Yohana Mbwambo", 185),
            ("Kanisa la Tegeta", "Mch. Anna Lyimo", 142),
            ("Kanisa la Kawe", "Mch. Daudi Kimaro", 96),
        ],
    },
    "Mtaa wa Ilala": {
        "leader": "Mzee Samweli Nnko",
        "location": "Ilala, Dar es Salaam",
        "churches": [
            ("Kanisa la Buguruni", "Mch. Eliya Massawe", 210),
            ("Kanisa la Tabata", "Mch. Neema Urio", 124),
        ],
    },
    "Mtaa wa Temeke": {
        "leader": "Mzee Yakobo Shirima",
        "location": "Temeke, Dar es Salaam",
        "churches": [
            ("Kanisa la Mbagala", "Mch. Paulo Temba", 167),
            ("Kanisa la Chang'ombe", "Mch. Rehema Swai", 88),
            ("Kanisa la Kigamboni", "Mch. Isaya Mollel", 73),
        ],
    },
}

# Kiasi cha msingi (TSh) kwa kila aina ya toleo kwa kanisa lenye wanachama 100 kwa mwezi
BASE_AMOUNTS = {
    "zaka": 850_000,
    "shukrani": 320_000,
    "kambi": 90_000,
    "ujenzi-jimbo": 120_000,
    "majengo-kanisa": 200_000,
}
OCCASIONAL_TYPES = {"kambi", "ujenzi-jimbo"}  # hazitolewi kila mwezi
CITY_CENTER = (-6.80, 39.25)
COMMENTS = ["", "Mkutano wa injili ulifanyika.", "Ziara za nyumba kwa nyumba.", "Semina ya vijana."]


class DemoDataSeeder:
    def __init__(self, db: Session, months: int = 12):
        self.db = db
        self.months = months
        self.random = random.Random(2026)  # data ileile kila mara
        self.hasher = PasswordHasher()

    def run(self, reset: bool = False) -> list[str]:
        OfferingTypeSeeder(self.db).run()
        if reset:
            self._clear()
        elif self.db.scalar(select(Jimbo.id).where(Jimbo.name == DEMO_JIMBO_NAME)):
            return ["Data ya demo ipo tayari. Tumia --reset kuijaza upya."]

        jimbo = Jimbo(
            name=DEMO_JIMBO_NAME,
            district="Dar es Salaam",
            region="Tanzania",
            address="S.L.P 1234, Dar es Salaam",
            phone="+255 700 000 000",
            email="jimbo@yesayaministry.org",
        )
        self.db.add(jimbo)
        offering_types = {t.slug: t for t in self.db.scalars(select(OfferingType).where(OfferingType.is_active))}

        first_mtaa = first_church = None
        for mtaa_name, info in STRUCTURE.items():
            mtaa = Mtaa(
                jimbo=jimbo,
                name=mtaa_name,
                leader_name=info["leader"],
                phone=f"+255 71{self.random.randint(1000000, 9999999)}",
                location=info["location"],
            )
            self.db.add(mtaa)
            first_mtaa = first_mtaa or mtaa
            for church_name, pastor, members in info["churches"]:
                church = Church(
                    mtaa=mtaa,
                    name=church_name,
                    pastor_name=pastor,
                    phone=f"+255 75{self.random.randint(1000000, 9999999)}",
                    address=f"{church_name.removeprefix('Kanisa la ')}, {info['location']}",
                    member_count=members,
                )
                self.db.add(church)
                first_church = first_church or church
                self._add_records(church, offering_types)

        self.db.flush()
        self._add_users(first_mtaa, first_church)
        self.db.commit()
        return [
            f"Data ya demo imejazwa: {DEMO_JIMBO_NAME}",
            f"Watumiaji (nenosiri '{DEMO_PASSWORD}'): demo_admin, demo_jimbo, demo_mtaa, demo_kanisa, demo_viewer",
        ]

    def _clear(self) -> None:
        for model in (AuditLog, Offering, EvangelismRecord):
            self.db.execute(delete(model))
        # Makanisa, mitaa na majimbo yote yanafutwa: ondoa kwanza ruhusa zote zinazoyagusa.
        self.db.execute(delete(user_churches))
        self.db.execute(update(User).values(assigned_jimbo_id=None, assigned_mtaa_id=None))
        demo_users = select(User.id).where(User.username.startswith("demo_"))
        self.db.execute(delete(UserPhoto).where(UserPhoto.user_id.in_(demo_users)))
        self.db.execute(delete(User).where(User.username.startswith("demo_")))
        for model in (Church, Mtaa, Jimbo):
            self.db.execute(delete(model))
        self.db.flush()
        self.db.expire_all()

    def _last_months(self) -> list[tuple[int, int]]:
        now = datetime.now()
        month, year = now.month, now.year
        periods = []
        for _ in range(self.months):
            periods.append((month, year))
            month, year = (12, year - 1) if month == 1 else (month - 1, year)
        return list(reversed(periods))

    def _add_records(self, church: Church, offering_types: dict[str, OfferingType]) -> None:
        size = church.member_count / 100
        rng = self.random
        latitude = Decimal(str(round(CITY_CENTER[0] + rng.uniform(-0.08, 0.08), 6)))
        longitude = Decimal(str(round(CITY_CENTER[1] + rng.uniform(-0.08, 0.08), 6)))
        for month, year in self._last_months():
            self.db.add(
                EvangelismRecord(
                    church=church,
                    month=month,
                    year=year,
                    baptized=rng.randint(0, int(4 * size) + 1),
                    converted=rng.randint(1, int(8 * size) + 2),
                    visited=rng.randint(10, int(40 * size) + 11),
                    supported=rng.randint(0, int(10 * size) + 1),
                    comments=rng.choice(COMMENTS),
                    latitude=latitude,
                    longitude=longitude,
                )
            )
            for slug, base_amount in BASE_AMOUNTS.items():
                offering_type = offering_types.get(slug)
                if offering_type is None or (slug in OCCASIONAL_TYPES and rng.random() < 0.5):
                    continue
                offering = Offering(
                    church=church,
                    offering_type=offering_type,
                    amount=Decimal(round(base_amount * size * rng.uniform(0.7, 1.3), -3)),
                    month=month,
                    year=year,
                    latitude=latitude,
                    longitude=longitude,
                )
                offering.apply_split()
                self.db.add(offering)

    def _add_users(self, mtaa: Mtaa, church: Church) -> None:
        accounts = [
            ("demo_admin", "Msimamizi Mkuu (Demo)", Role.SUPER_ADMIN, {}),
            ("demo_jimbo", "Msimamizi wa Jimbo (Demo)", Role.JIMBO_ADMIN, {"assigned_jimbo_id": mtaa.jimbo_id}),
            ("demo_mtaa", "Kiongozi wa Mtaa (Demo)", Role.MTAA_LEADER, {"assigned_mtaa_id": mtaa.id}),
            ("demo_kanisa", "Kiongozi wa Kanisa (Demo)", Role.CHURCH_LEADER, {"churches": [church]}),
            ("demo_viewer", "Mwangaliaji (Demo)", Role.VIEWER, {}),
        ]
        password_hash = self.hasher.hash(DEMO_PASSWORD)
        for username, full_name, role, assignment in accounts:
            user = self.db.scalars(select(User).where(User.username == username)).first()
            if user is None:
                user = User(username=username)
                self.db.add(user)
            user.full_name = full_name
            user.role = role.value
            user.email = f"{username}@yesayaministry.org"
            user.phone = "+255 700 111 222"
            user.is_active = True
            user.password_hash = password_hash
            user.must_change_password = False
            user.assigned_jimbo_id = assignment.get("assigned_jimbo_id")
            user.assigned_mtaa_id = assignment.get("assigned_mtaa_id")
            user.churches = assignment.get("churches", [])
