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
    # Tarehe inakuwa siku ya kwanza ya mwezi, ili vichujio vya tarehe vizipate pia
    assert created.json()["record_date"] == "2026-02-01"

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



def test_date_range_filters_and_dashboard_period(admin_api, structure, db_session):
    zaka = db_session.query(OfferingType).filter_by(slug="zaka").one().id
    church = structure["church_1"]["id"]
    for day, amount in (("2026-12-01", "1000"), ("2026-12-09", "2000"), ("2026-11-15", "4000")):
        response = admin_api.post("/api/offerings/", {"church": church, "offering_type": zaka, "amount": amount, "record_date": day})
        assert response.status_code == 201, response.text
    admin_api.post("/api/evangelism/", {"church": church, "record_date": "2026-12-09", "baptized": 5})

    # Wiki moja (7-13 Desemba): toleo moja tu
    week = admin_api.get("/api/offerings/", date_from="2026-12-07", date_to="2026-12-13").json()
    assert week["count"] == 1 and week["results"][0]["record_date"] == "2026-12-09"
    assert admin_api.get("/api/offerings/", date_from="2026-12-01", date_to="2026-12-31").json()["count"] == 2

    stats = admin_api.get("/api/dashboard-stats/", date_from="2026-12-01", date_to="2026-12-31").json()
    assert float(stats["total_offerings"]) == 3000
    assert stats["total_baptized"] == 5
    assert stats["trend_unit"] == "day"
    assert {p["key"]: p["offerings"] for p in stats["trend"]} == {"2026-12-01": 1000, "2026-12-09": 2000}

    year = admin_api.get("/api/dashboard-stats/", date_from="2026-01-01", date_to="2026-12-31").json()
    assert float(year["total_offerings"]) == 7000 and year["trend_unit"] == "month"
    assert float(admin_api.get("/api/dashboard-stats/").json()["total_offerings"]) == 7000
