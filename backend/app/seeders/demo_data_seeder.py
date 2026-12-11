"""Data ya demo: Majimbo 3, Mitaa 7, Makanisa 18, taarifa za miezi 12 (zenye tarehe kamili) na mtumiaji mmoja kwa kila role.

Data ya demo inatambulika kwa majina ya Majimbo yanayoishia "(Demo)" na watumiaji wanaoanza na "demo_".
`--reset` inafuta data hiyo ya demo PEKEE: taarifa halisi zilizoingizwa na watumiaji haziguswi.
"""

import calendar
import random
from datetime import date
from decimal import Decimal

from sqlalchemy import delete, select, update
from sqlalchemy.orm import Session

from app.core.roles import Role
from app.core.security import PasswordHasher
from app.models import AuditLog, Church, EvangelismRecord, Jimbo, Mtaa, Offering, OfferingType, User, UserPhoto, user_churches
from app.seeders.offering_type_seeder import OfferingTypeSeeder

DEMO_PASSWORD = "Demo@2026"
DEMO_SUFFIX = "(Demo)"

# Jimbo -> Mitaa -> Makanisa (jina, mchungaji, wanachama)
STRUCTURE = [
    {
        "name": "Jimbo la Mashariki (Demo)",
        "region": "Dar es Salaam",
        "district": "Kinondoni",
        "address": "S.L.P 1234, Dar es Salaam",
        "center": (-6.80, 39.25),
        "mitaa": {
            "Mtaa wa Kinondoni": ("Mzee Petro Mushi", "Kinondoni, Dar es Salaam", [
                ("Kanisa la Mwenge", "Mch. Yohana Mbwambo", 185),
                ("Kanisa la Tegeta", "Mch. Anna Lyimo", 142),
                ("Kanisa la Kawe", "Mch. Daudi Kimaro", 96),
            ]),
            "Mtaa wa Ilala": ("Mzee Samweli Nnko", "Ilala, Dar es Salaam", [
                ("Kanisa la Buguruni", "Mch. Eliya Massawe", 210),
                ("Kanisa la Tabata", "Mch. Neema Urio", 124),
            ]),
            "Mtaa wa Temeke": ("Mzee Yakobo Shirima", "Temeke, Dar es Salaam", [
                ("Kanisa la Mbagala", "Mch. Paulo Temba", 167),
                ("Kanisa la Chang'ombe", "Mch. Rehema Swai", 88),
                ("Kanisa la Kigamboni", "Mch. Isaya Mollel", 73),
            ]),
        },
    },
    {
        "name": "Jimbo la Kaskazini (Demo)",
        "region": "Arusha",
        "district": "Arusha Mjini",
        "address": "S.L.P 410, Arusha",
        "center": (-3.37, 36.68),
        "mitaa": {
            "Mtaa wa Arusha Mjini": ("Mzee Gideoni Laizer", "Arusha Mjini, Arusha", [
                ("Kanisa la Kaloleni", "Mch. Lazaro Sumari", 230),
                ("Kanisa la Sakina", "Mch. Debora Kaaya", 118),
                ("Kanisa la Njiro", "Mch. Musa Saning'o", 104),
            ]),
            "Mtaa wa Moshi": ("Mzee Ezekieli Mrema", "Moshi, Kilimanjaro", [
                ("Kanisa la Majengo", "Mch. Tumaini Moshi", 156),
                ("Kanisa la Soweto", "Mch. Hana Massawe", 91),
            ]),
        },
    },
    {
        "name": "Jimbo la Nyanda za Juu Kusini (Demo)",
        "region": "Mbeya",
        "district": "Mbeya Mjini",
        "address": "S.L.P 77, Mbeya",
        "center": (-8.90, 33.46),
        "mitaa": {
            "Mtaa wa Mbeya Mjini": ("Mzee Nuhu Mwakyusa", "Mbeya Mjini, Mbeya", [
                ("Kanisa la Iyunga", "Mch. Yusufu Mwakalinga", 138),
                ("Kanisa la Soko Matola", "Mch. Esta Kalinga", 112),
                ("Kanisa la Uyole", "Mch. Amosi Mwaipopo", 84),
            ]),
            "Mtaa wa Iringa": ("Mzee Haruni Kihwele", "Iringa Mjini, Iringa", [
                ("Kanisa la Kihesa", "Mch. Mika Mgimwa", 121),
                ("Kanisa la Mlandege", "Mch. Lea Nyalusi", 77),
            ]),
        },
    },
]

DEMO_CHURCH_COUNT = sum(len(churches) for jimbo in STRUCTURE for _, _, churches in jimbo["mitaa"].values())

# Kiasi cha msingi (TSh) kwa kila aina ya toleo kwa kanisa lenye wanachama 100 kwa mwezi
BASE_AMOUNTS = {
    "zaka": 850_000,
    "shukrani": 320_000,
    "kambi": 90_000,
    "ujenzi-jimbo": 120_000,
    "majengo-kanisa": 200_000,
}
OCCASIONAL_TYPES = {"kambi", "ujenzi-jimbo"}  # hazitolewi kila mwezi
# Miezi yenye matoleo/uinjilisti zaidi (sikukuu, kambi, mwisho wa mwaka)
SEASON = {4: 1.15, 8: 1.2, 12: 1.35}
COMMENTS = [
    "",
    "Mkutano wa injili ulifanyika.",
    "Ziara za nyumba kwa nyumba.",
    "Semina ya vijana.",
    "Huduma ya afya na kutembelea wagonjwa.",
    "Kambi ya maombi ya mtaa.",
    "Mafunzo ya walimu wa Shule ya Sabato.",
]


class DemoDataSeeder:
    def __init__(self, db: Session, months: int = 12):
        self.db = db
        self.months = months
        self.random = random.Random(2026)  # data ileile kila mara
        self.hasher = PasswordHasher()
        self.today = date.today()

    def run(self, reset: bool = False) -> list[str]:
        OfferingTypeSeeder(self.db).run()
        if reset:
            self._clear()
        elif self.db.scalar(select(Jimbo.id).where(Jimbo.name.endswith(DEMO_SUFFIX))):
            return ["Data ya demo ipo tayari. Tumia --reset kuijaza upya."]

        offering_types = {t.slug: t for t in self.db.scalars(select(OfferingType).where(OfferingType.is_active))}
        first: dict[str, object] = {}
        for jimbo_info in STRUCTURE:
            jimbo = Jimbo(
                name=jimbo_info["name"],
                region=jimbo_info["region"],
                district=jimbo_info["district"],
                address=jimbo_info["address"],
                phone=f"+255 74{self.random.randint(1000000, 9999999)}",
                email=f"{jimbo_info['region'].lower().replace(' ', '')}@yesayaministry.org",
            )
            self.db.add(jimbo)
            first.setdefault("jimbo", jimbo)
            for mtaa_name, (leader, location, churches) in jimbo_info["mitaa"].items():
                mtaa = Mtaa(
                    jimbo=jimbo,
                    name=mtaa_name,
                    leader_name=leader,
                    phone=f"+255 71{self.random.randint(1000000, 9999999)}",
                    location=location,
                )
                self.db.add(mtaa)
                first.setdefault("mtaa", mtaa)
                for church_name, pastor, members in churches:
                    church = Church(
                        mtaa=mtaa,
                        name=church_name,
                        pastor_name=pastor,
                        phone=f"+255 75{self.random.randint(1000000, 9999999)}",
                        address=f"{church_name.removeprefix('Kanisa la ')}, {location}",
                        member_count=members,
                    )
                    self.db.add(church)
                    first.setdefault("church", church)
                    self._add_records(church, offering_types, jimbo_info["center"])

        self.db.flush()
        self._add_users(first["jimbo"], first["mtaa"], first["church"])
        self.db.commit()
        return [
            f"Data ya demo imejazwa: Majimbo {len(STRUCTURE)}, Makanisa {DEMO_CHURCH_COUNT}, miezi {self.months}",
            f"Watumiaji (nenosiri '{DEMO_PASSWORD}'): demo_admin, demo_jimbo, demo_mtaa, demo_kanisa, demo_viewer",
        ]

    def _clear(self) -> None:
        """Inafuta data ya demo pekee (Majimbo ya "(Demo)" na kila kilicho chini yake, na watumiaji wa demo)."""
        jimbo_ids = select(Jimbo.id).where(Jimbo.name.endswith(DEMO_SUFFIX))
        mtaa_ids = select(Mtaa.id).where(Mtaa.jimbo_id.in_(jimbo_ids))
        church_ids = select(Church.id).where(Church.mtaa_id.in_(mtaa_ids))
        demo_users = select(User.id).where(User.username.startswith("demo_"))

        for model in (Offering, EvangelismRecord):
            self.db.execute(delete(model).where(model.church_id.in_(church_ids)))
        # Ondoa ruhusa za watumiaji (wa demo au halisi) zinazogusa demo kabla ya kuifuta.
        self.db.execute(delete(user_churches).where(user_churches.c.church_id.in_(church_ids) | user_churches.c.user_id.in_(demo_users)))
        self.db.execute(update(User).where(User.assigned_jimbo_id.in_(jimbo_ids)).values(assigned_jimbo_id=None))
        self.db.execute(update(User).where(User.assigned_mtaa_id.in_(mtaa_ids)).values(assigned_mtaa_id=None))
        self.db.execute(delete(AuditLog).where(AuditLog.user_id.in_(demo_users)))
        self.db.execute(delete(UserPhoto).where(UserPhoto.user_id.in_(demo_users)))
        self.db.execute(delete(User).where(User.username.startswith("demo_")))
        self.db.execute(delete(Church).where(Church.id.in_(church_ids)))
        self.db.execute(delete(Mtaa).where(Mtaa.id.in_(mtaa_ids)))
        self.db.execute(delete(Jimbo).where(Jimbo.id.in_(jimbo_ids)))
        self.db.flush()
        self.db.expire_all()

    def _last_months(self) -> list[tuple[int, int]]:
        month, year = self.today.month, self.today.year
        periods = []
        for _ in range(self.months):
            periods.append((month, year))
            month, year = (12, year - 1) if month == 1 else (month - 1, year)
        return list(reversed(periods))

    def _record_date(self, month: int, year: int) -> date:
        """Siku ya mwezi ambayo taarifa iliingizwa (si ya baadaye kuliko leo)."""
        last_day = calendar.monthrange(year, month)[1]
        if (year, month) == (self.today.year, self.today.month):
            last_day = self.today.day
        return date(year, month, self.random.randint(1, last_day))

    def _add_records(self, church: Church, offering_types: dict[str, OfferingType], center: tuple[float, float]) -> None:
        size = church.member_count / 100
        rng = self.random
        latitude = Decimal(str(round(center[0] + rng.uniform(-0.06, 0.06), 6)))
        longitude = Decimal(str(round(center[1] + rng.uniform(-0.06, 0.06), 6)))
        growth = rng.uniform(0.0, 0.025)  # makanisa mengi yanakua kidogo kila mwezi
        for index, (month, year) in enumerate(self._last_months()):
            factor = SEASON.get(month, 1.0) * (1 + growth * index)
            self.db.add(
                EvangelismRecord(
                    church=church,
                    record_date=self._record_date(month, year),
                    month=month,
                    year=year,
                    baptized=rng.randint(0, int(4 * size * factor) + 1),
                    converted=rng.randint(1, int(8 * size * factor) + 2),
                    visited=rng.randint(10, int(40 * size * factor) + 11),
                    supported=rng.randint(0, int(10 * size * factor) + 1),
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
                    amount=Decimal(round(base_amount * size * factor * rng.uniform(0.75, 1.25), -3)),
                    record_date=self._record_date(month, year),
                    month=month,
                    year=year,
                    latitude=latitude,
                    longitude=longitude,
                )
                offering.apply_split()
                self.db.add(offering)

    def _add_users(self, jimbo: Jimbo, mtaa: Mtaa, church: Church) -> None:
        accounts = [
            ("demo_admin", "Msimamizi Mkuu (Demo)", Role.SUPER_ADMIN, {}),
            ("demo_jimbo", "Msimamizi wa Jimbo (Demo)", Role.JIMBO_ADMIN, {"assigned_jimbo_id": jimbo.id}),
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
