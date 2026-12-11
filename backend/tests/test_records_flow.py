from decimal import Decimal

from app.models.audit_log import AuditLog
from app.models.church import Church
from app.models.offering_type import OfferingType


def zaka_id(db_session) -> int:
    return db_session.query(OfferingType).filter_by(slug="zaka").one().id


def test_full_flow_and_offering_split(admin_api, structure, db_session):
    church = structure["church_1"]
    offering = admin_api.post(
        "/api/offerings/",
        {
            "church": church["id"],
            "offering_type": zaka_id(db_session),
            "amount": "100000",
            "month": 3,
            "year": 2026,
            "latitude": -6.792354,
            "longitude": 39.208328,
        },
    )
    assert offering.status_code == 201, offering.text
    body = offering.json()
    assert Decimal(body["church_share"]) == Decimal("42000")
    assert Decimal(body["field_share"]) == Decimal("58000")
    assert body["church_name"] == "Kanisa 1"
    assert body["mtaa_name"] == "Mtaa A"

    record = admin_api.post(
        "/api/evangelism/",
        {"church": church["id"], "month": 3, "year": 2026, "baptized": 4, "converted": 7, "visited": 20, "supported": 3},
    )
    assert record.status_code == 201, record.text
    duplicate = admin_api.post("/api/evangelism/", {"church": church["id"], "month": 3, "year": 2026})
    assert duplicate.status_code == 400
    assert "non_field_errors" in duplicate.json()

    stats = admin_api.get("/api/dashboard-stats/", year=2026).json()
    assert stats["total_churches"] == 2
    assert stats["total_members"] == 200
    assert stats["total_mitaa"] == 2
    assert stats["total_baptized"] == 4
    assert Decimal(stats["year_offerings"]) == Decimal("100000")
    assert stats["monthly"][2]["offerings"] == 100000.0
    assert stats["offerings_by_type"][0]["name"] == "Zaka"
    assert stats["recent_activity"]

    report = admin_api.get("/api/offerings/", jimbo=structure["jimbo"]["id"], year=2026, month=3).json()
    assert report["count"] == 1
    assert db_session.query(AuditLog).filter_by(action="CREATE").count() >= 5


def test_offering_split_updates_when_amount_changes(admin_api, structure, db_session):
    created = admin_api.post(
        "/api/offerings/",
        {"church": structure["church_1"]["id"], "offering_type": zaka_id(db_session), "amount": "1000", "month": 1, "year": 2026},
    ).json()
    updated = admin_api.patch(f"/api/offerings/{created['id']}/", {"amount": "2000"})
    assert updated.status_code == 200
    assert Decimal(updated.json()["church_share"]) == Decimal("840")


def test_zero_amount_rejected(admin_api, structure, db_session):
    response = admin_api.post(
        "/api/offerings/",
        {"church": structure["church_1"]["id"], "offering_type": zaka_id(db_session), "amount": "0", "month": 1, "year": 2026},
    )
    assert response.status_code == 400
    assert response.json()["amount"] == ["Kiasi lazima kiwe zaidi ya sifuri."]


def test_offering_type_percentages_must_total_100(admin_api):
    bad = admin_api.post(
        "/api/offering-types/", {"name": "Maalum", "slug": "maalum", "church_percentage": 30, "field_percentage": 30}
    )
    assert bad.status_code == 400
    ok = admin_api.post(
        "/api/offering-types/", {"name": "Maalum", "slug": "maalum", "church_percentage": 30, "field_percentage": 70}
    )
    assert ok.status_code == 201


def test_soft_delete_church(admin_api, structure, db_session):
    church_id = structure["church_1"]["id"]
    assert admin_api.delete(f"/api/churches/{church_id}/").status_code == 204
    assert db_session.get(Church, church_id).is_active is False
    assert admin_api.get(f"/api/churches/{church_id}/").status_code == 404


def test_soft_delete_mtaa_hides_its_churches(admin_api, structure):
    assert admin_api.delete(f"/api/mitaa/{structure['mtaa_a']['id']}/").status_code == 204
    names = [church["name"] for church in admin_api.get("/api/churches/").json()["results"]]
    assert names == ["Kanisa 2"]


def test_jimbo_with_mitaa_cannot_be_deleted(admin_api, structure):
    assert admin_api.delete(f"/api/jimbo/{structure['jimbo']['id']}/").status_code == 403


def test_mtaa_list_includes_church_count(admin_api, structure):
    mitaa = admin_api.get("/api/mitaa/").json()["results"]
    assert {m["name"]: m["church_count"] for m in mitaa} == {"Mtaa A": 1, "Mtaa B": 1}


def test_raw_phone_gps_is_rounded(admin_api, structure, db_session):
    church_id = structure["church_1"]["id"]
    gps = {"latitude": -6.7923541234567, "longitude": 39.20832812345678}
    record = admin_api.post(
        "/api/evangelism/", {"church": church_id, "month": 2, "year": 2026, "location_accuracy": 12.345678, **gps}
    )
    assert record.status_code == 201, record.text
    assert Decimal(record.json()["latitude"]) == Decimal("-6.792354")

    offering = admin_api.post(
        "/api/offerings/",
        {"church": church_id, "offering_type": zaka_id(db_session), "amount": "1000", "month": 2, "year": 2026, **gps},
    )
    assert offering.status_code == 201, offering.text
    assert offering.json()["location_captured_at"] is not None


def test_pagination(admin_api, structure):
    page = admin_api.get("/api/churches/", page_size=1).json()
    assert page["count"] == 2
    assert len(page["results"]) == 1
    assert page["next"] is not None and page["previous"] is None
