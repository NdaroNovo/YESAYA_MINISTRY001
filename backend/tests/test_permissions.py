from app.core.roles import Role
from app.models.church import Church
from app.models.jimbo import Jimbo
from app.models.offering_type import OfferingType


def test_user_creation_requires_password_and_can_login(admin_api, structure):
    church_id = structure["church_1"]["id"]
    missing_password = admin_api.post(
        "/api/users/", {"username": "kiongozi", "role": "church_leader", "assigned_churches": [church_id]}
    )
    assert missing_password.status_code == 400
    assert "password" in missing_password.json()

    missing_church = admin_api.post("/api/users/", {"username": "kiongozi", "role": "church_leader", "password": "Kanisa#2026"})
    assert missing_church.status_code == 400
    assert "assigned_churches" in missing_church.json()

    created = admin_api.post(
        "/api/users/",
        {"username": "kiongozi", "role": "church_leader", "assigned_churches": [church_id], "password": "Kanisa#2026"},
    )
    assert created.status_code == 201, created.text
    assert "password" not in created.json()
    assert created.json()["assigned_church_name"] == "Kanisa 1"

    duplicate = admin_api.post("/api/users/", {"username": "kiongozi", "role": "viewer", "password": "Kanisa#2026"})
    assert duplicate.status_code == 400

    assert created.json()["must_change_password"] is True
    admin_api.login("kiongozi", "Kanisa#2026")


def test_church_leader_is_scoped(admin_api, structure, make_user, db_session):
    church_1, church_2 = structure["church_1"], structure["church_2"]
    make_user("kl", "Kanisa#2026", Role.CHURCH_LEADER, churches=[db_session.get(Church, church_1["id"])])
    admin_api.login("kl", "Kanisa#2026")

    churches = admin_api.get("/api/churches/").json()["results"]
    assert [c["id"] for c in churches] == [church_1["id"]]
    assert admin_api.get("/api/mitaa/").json()["count"] == 1
    assert admin_api.get("/api/offerings/", church=church_2["id"]).json()["count"] == 0
    assert admin_api.get(f"/api/churches/{church_2['id']}/").status_code == 404

    zaka = db_session.query(OfferingType).filter_by(slug="zaka").one().id
    other = admin_api.post(
        "/api/offerings/", {"church": church_2["id"], "offering_type": zaka, "amount": "500", "month": 1, "year": 2026}
    )
    assert other.status_code == 403
    own = admin_api.post(
        "/api/offerings/", {"church": church_1["id"], "offering_type": zaka, "amount": "500", "month": 1, "year": 2026}
    )
    assert own.status_code == 201, own.text

    assert admin_api.post("/api/mitaa/", {"jimbo": structure["jimbo"]["id"], "name": "X"}).status_code == 403
    assert admin_api.get("/api/users/").status_code == 403


def test_mtaa_leader_manages_only_own_mtaa(admin_api, structure, make_user):
    make_user("ml", "Mtaa#2026x", Role.MTAA_LEADER, assigned_mtaa_id=structure["mtaa_a"]["id"])
    admin_api.login("ml", "Mtaa#2026x")

    assert admin_api.get("/api/churches/").json()["count"] == 1
    own = admin_api.post("/api/churches/", {"mtaa": structure["mtaa_a"]["id"], "name": "Kanisa Jipya"})
    assert own.status_code == 201
    other = admin_api.post("/api/churches/", {"mtaa": structure["mtaa_b"]["id"], "name": "Kanisa Jingine"})
    assert other.status_code == 403


def test_viewer_is_read_only(admin_api, structure, make_user):
    church = structure["church_1"]
    make_user("mtazamaji", "Tazama#2026", Role.VIEWER)
    admin_api.login("mtazamaji", "Tazama#2026")

    assert admin_api.get("/api/churches/").json()["count"] == 2
    assert admin_api.post("/api/churches/", {"mtaa": church["mtaa"], "name": "Y"}).status_code == 403
    assert admin_api.delete(f"/api/churches/{church['id']}/").status_code == 403
    assert admin_api.get("/api/audit-logs/").status_code == 403


def test_admin_cannot_deactivate_self(admin_api):
    me = admin_api.get("/api/users/me/").json()
    assert admin_api.delete(f"/api/users/{me['id']}/").status_code == 403


def test_jimbo_admin_can_read_users_but_not_create(admin_api, structure, make_user):
    make_user("ja", "Jimbo#2026x", Role.JIMBO_ADMIN, assigned_jimbo_id=structure["jimbo"]["id"])
    admin_api.login("ja", "Jimbo#2026x")
    assert admin_api.get("/api/users/").status_code == 200
    assert admin_api.post("/api/users/", {"username": "x", "password": "Salama#2026"}).status_code == 403
    assert admin_api.get("/api/audit-logs/").status_code == 200
