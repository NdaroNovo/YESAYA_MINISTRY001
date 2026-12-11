from app.models.church import Church
from app.models.jimbo import Jimbo
from app.seeders.demo_data_seeder import DEMO_CHURCH_COUNT, DEMO_PASSWORD, DemoDataSeeder


def test_seed_demo_creates_usable_accounts(api, db_session):
    DemoDataSeeder(db_session, months=3).run()
    assert db_session.query(Church).count() == DEMO_CHURCH_COUNT

    for username in ("demo_admin", "demo_jimbo", "demo_mtaa", "demo_kanisa", "demo_viewer"):
        api.login(username, DEMO_PASSWORD)

    api.login("demo_admin", DEMO_PASSWORD)
    assert api.get("/api/dashboard-stats/").json()["total_churches"] == DEMO_CHURCH_COUNT

    api.login("demo_kanisa", DEMO_PASSWORD)
    assert api.get("/api/churches/").json()["count"] == 1
    assert api.get("/api/mitaa/").json()["count"] == 1

    # kujaza tena bila --reset hakurudufishi data
    DemoDataSeeder(db_session).run()
    assert db_session.query(Church).count() == DEMO_CHURCH_COUNT

    # --reset inajaza upya bila makosa, na haigusi taarifa halisi (zisizo za demo)
    real = Jimbo(name="Jimbo Halisi", region="Dodoma", district="Dodoma")
    db_session.add(real)
    db_session.commit()
    DemoDataSeeder(db_session, months=2).run(reset=True)
    assert db_session.query(Church).count() == DEMO_CHURCH_COUNT
    assert db_session.get(Jimbo, real.id) is not None


def test_demo_records_have_dates_not_in_future(db_session):
    from datetime import date

    from app.models import EvangelismRecord, Offering

    DemoDataSeeder(db_session, months=3).run()
    for model in (EvangelismRecord, Offering):
        records = db_session.query(model).all()
        assert records and all(r.record_date and r.record_date <= date.today() for r in records)
        assert all((r.record_date.month, r.record_date.year) == (r.month, r.year) for r in records)


def test_offering_type_seeder_keeps_admin_changes(db_session):
    from decimal import Decimal

    from app.repositories.offering_type_repository import OfferingTypeRepository
    from app.seeders.offering_type_seeder import OfferingTypeSeeder

    zaka = OfferingTypeRepository(db_session).get_by_slug("zaka")
    zaka.church_percentage, zaka.field_percentage = Decimal("50"), Decimal("50")
    db_session.commit()

    OfferingTypeSeeder(db_session).run()

    db_session.refresh(zaka)
    assert zaka.church_percentage == Decimal("50")
