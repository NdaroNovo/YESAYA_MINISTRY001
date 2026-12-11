"""Tarehe ya taarifa: tarehe kamili inahifadhiwa, mwezi/mwaka vinatokana nayo; wateja wa zamani bado wanafanya kazi."""

from app.models.offering_type import OfferingType


def test_evangelism_record_date_sets_period(admin_api, structure):
    church = structure["church_1"]["id"]
    created = admin_api.post("/api/evangelism/", {"church": church, "record_date": "2026-12-11", "baptized": 3})
    assert created.status_code == 201, created.text
    body = created.json()
    assert (body["record_date"], body["month"], body["year"]) == ("2026-12-11", 12, 2026)

    moved = admin_api.patch(f"/api/evangelism/{body['id']}/", {"record_date": "2026-03-05"})
    assert (moved.json()["month"], moved.json()["year"]) == (3, 2026)

    # Mwezi uleule kwa kanisa lilelile hauruhusiwi mara mbili, hata kwa tarehe tofauti.
    duplicate = admin_api.post("/api/evangelism/", {"church": church, "record_date": "2026-03-20"})
    assert duplicate.status_code == 400


def test_old_clients_send_month_and_year(admin_api, structure):
    created = admin_api.post("/api/evangelism/", {"church": structure["church_1"]["id"], "month": 2, "year": 2026})
    assert created.status_code == 201, created.text
    assert created.json()["record_date"] is None

    missing = admin_api.post("/api/evangelism/", {"church": structure["church_2"]["id"]})
    assert missing.status_code == 400


def test_offering_record_date(admin_api, structure, db_session):
    zaka = db_session.query(OfferingType).filter_by(slug="zaka").one().id
    created = admin_api.post(
        "/api/offerings/",
        {"church": structure["church_1"]["id"], "offering_type": zaka, "amount": "1000", "record_date": "2026-07-19"},
    )
    assert created.status_code == 201, created.text
    assert (created.json()["record_date"], created.json()["month"]) == ("2026-07-19", 7)
    assert admin_api.get("/api/offerings/", month=7, year=2026).json()["count"] == 1
