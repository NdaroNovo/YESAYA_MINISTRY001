"""Ulinzi wa taarifa: kila mtumiaji anaona eneo lake tu na taarifa za majimbo hazichanganyiki."""

from app.core.roles import Role
from app.models.church import Church

PASSWORD = "Salama#2026x"


def _second_jimbo(admin_api) -> dict:
    jimbo = admin_api.post("/api/jimbo/", {"name": "Jimbo la Pwani", "region": "Pwani", "district": "Kibaha"}).json()
    mtaa = admin_api.post("/api/mitaa/", {"jimbo": jimbo["id"], "name": "Mtaa Pwani"}).json()
    church = admin_api.post("/api/churches/", {"mtaa": mtaa["id"], "name": "Kanisa Pwani", "member_count": 40}).json()
    return {"jimbo": jimbo, "mtaa": mtaa, "church": church}


def test_drill_down_filters_stay_inside_jimbo(admin_api, structure):
    other = _second_jimbo(admin_api)
    jimbo_id = structure["jimbo"]["id"]

    jimbos = admin_api.get("/api/jimbo/").json()["results"]
    central = next(j for j in jimbos if j["id"] == jimbo_id)
    assert (central["mitaa_count"], central["church_count"], central["member_count"]) == (2, 2, 200)

    mitaa = admin_api.get("/api/mitaa/", jimbo=jimbo_id).json()["results"]
    assert {m["name"] for m in mitaa} == {"Mtaa A", "Mtaa B"}

    churches = admin_api.get("/api/churches/", jimbo=jimbo_id).json()["results"]
    assert {c["name"] for c in churches} == {"Kanisa 1", "Kanisa 2"}
    assert all(c["jimbo"] == jimbo_id for c in churches)

    mtaa_churches = admin_api.get("/api/churches/", mtaa=structure["mtaa_a"]["id"]).json()["results"]
    assert [c["name"] for c in mtaa_churches] == ["Kanisa 1"]

    assert admin_api.get("/api/churches/", search="pwani").json()["results"][0]["id"] == other["church"]["id"]
    assert admin_api.get("/api/jimbo/", region="Pwani").json()["count"] == 1


def test_jimbo_admin_sees_and_manages_only_own_jimbo(admin_api, structure, make_user):
    other = _second_jimbo(admin_api)
    make_user("ja", PASSWORD, Role.JIMBO_ADMIN, assigned_jimbo_id=structure["jimbo"]["id"])
    admin_api.login("ja", PASSWORD)

    assert [j["id"] for j in admin_api.get("/api/jimbo/").json()["results"]] == [structure["jimbo"]["id"]]
    assert admin_api.get("/api/churches/").json()["count"] == 2
    assert admin_api.get(f"/api/jimbo/{other['jimbo']['id']}/").status_code == 404
    assert admin_api.get(f"/api/churches/{other['church']['id']}/").status_code == 404
    assert admin_api.get("/api/dashboard-stats/").json()["total_jimbo"] == 1

    assert admin_api.post("/api/mitaa/", {"jimbo": other["jimbo"]["id"], "name": "X"}).status_code == 403
    assert admin_api.post("/api/mitaa/", {"jimbo": structure["jimbo"]["id"], "name": "Mtaa C"}).status_code == 201
    assert admin_api.patch(f"/api/jimbo/{structure['jimbo']['id']}/", {"phone": "0700"}).status_code == 200
    assert admin_api.post("/api/jimbo/", {"name": "Jimbo Jipya"}).status_code == 403


def test_jimbo_admin_without_jimbo_sees_nothing(admin_api, structure, make_user):
    make_user("ja", PASSWORD, Role.JIMBO_ADMIN)
    admin_api.login("ja", PASSWORD)
    assert admin_api.get("/api/jimbo/").json()["count"] == 0
    assert admin_api.get("/api/churches/").json()["count"] == 0


def test_church_leader_with_several_churches(admin_api, structure, db_session):
    other = _second_jimbo(admin_api)
    churches = [structure["church_1"]["id"], structure["church_2"]["id"]]
    created = admin_api.post(
        "/api/users/",
        {"username": "kl2", "password": PASSWORD, "role": "church_leader", "assigned_churches": churches},
    )
    assert created.status_code == 201, created.text
    assert {c["id"] for c in created.json()["assigned_churches"]} == set(churches)

    # Mtumiaji mpya anaanza kwa kubadilisha nenosiri
    admin_api.login("kl2", PASSWORD)
    blocked = admin_api.get("/api/churches/")
    assert blocked.status_code == 403
    assert blocked.json()["code"] == "password_change_required"
    assert admin_api.get("/api/users/me/").status_code == 200
    changed = admin_api.post("/api/change-password/", {"current_password": PASSWORD, "new_password": "Mpya#Siri2027"})
    assert changed.status_code == 200, changed.text

    visible = admin_api.get("/api/churches/").json()["results"]
    assert {c["id"] for c in visible} == set(churches)
    assert admin_api.get(f"/api/churches/{other['church']['id']}/").status_code == 404
    assert admin_api.get("/api/mitaa/").json()["count"] == 2
    assert admin_api.get("/api/jimbo/").json()["count"] == 1


def test_role_assignment_is_cleaned(admin_api, structure):
    body = {
        "username": "ml",
        "password": PASSWORD,
        "role": "mtaa_leader",
        "assigned_mtaa": structure["mtaa_a"]["id"],
        "assigned_jimbo": structure["jimbo"]["id"],
        "assigned_churches": [structure["church_1"]["id"]],
    }
    user = admin_api.post("/api/users/", body).json()
    assert user["assigned_mtaa"] == structure["mtaa_a"]["id"]
    assert user["assigned_jimbo"] is None and user["assigned_churches"] == []

    missing = admin_api.post("/api/users/", {"username": "ja", "password": PASSWORD, "role": "jimbo_admin"})
    assert "assigned_jimbo" in missing.json()


def test_jimbo_admin_reads_only_users_of_own_jimbo(admin_api, structure, make_user, db_session):
    other = _second_jimbo(admin_api)
    make_user("ja", PASSWORD, Role.JIMBO_ADMIN, assigned_jimbo_id=structure["jimbo"]["id"])
    make_user("ml_kati", PASSWORD, Role.MTAA_LEADER, assigned_mtaa_id=structure["mtaa_a"]["id"])
    make_user("kl_pwani", PASSWORD, Role.CHURCH_LEADER, churches=[db_session.get(Church, other["church"]["id"])])
    admin_api.login("ja", PASSWORD)

    usernames = {u["username"] for u in admin_api.get("/api/users/").json()["results"]}
    assert usernames == {"ja", "ml_kati"}
