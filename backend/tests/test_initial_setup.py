"""Akaunti ya kwanza, sera ya nenosiri na mipangilio ya umma: vyote vinatoka kwenye Settings, si code."""

from app.core.config import Settings
from app.core.security import PasswordPolicy
from app.models.user import User
from app.seeders.initial_admin_seeder import InitialAdminSeeder
from app.seeders.offering_type_seeder import load_default_offering_types

INITIAL = Settings(initial_admin_username="Yesaya", initial_admin_password="Yesaya@2026")


def test_initial_admin_is_created_from_settings_and_can_sign_in(client, db_session):
    InitialAdminSeeder(db_session, INITIAL).run()

    response = client.post("/api/auth/login/", json={"username": "Yesaya", "password": "Yesaya@2026"})
    assert response.status_code == 200
    assert response.json()["user"]["role"] == "super_admin"


def test_username_is_not_case_sensitive(client, db_session):
    InitialAdminSeeder(db_session, INITIAL).run()
    response = client.post("/api/auth/login/", json={"username": "yesaya", "password": "Yesaya@2026"})
    assert response.status_code == 200


def test_changed_password_survives_running_the_seeder_again(client, db_session):
    InitialAdminSeeder(db_session, INITIAL).run()
    token = client.post("/api/auth/login/", json={"username": "Yesaya", "password": "Yesaya@2026"}).json()["access"]
    changed = client.post(
        "/api/change-password/",
        json={"current_password": "Yesaya@2026", "new_password": "Mchungaji#2027"},
        headers={"Authorization": f"Bearer {token}"},
    )
    assert changed.status_code == 200, changed.text

    InitialAdminSeeder(db_session, INITIAL).run()  # mf. deploy mpya

    assert client.post("/api/auth/login/", json={"username": "Yesaya", "password": "Yesaya@2026"}).status_code == 401
    assert client.post("/api/auth/login/", json={"username": "Yesaya", "password": "Mchungaji#2027"}).status_code == 200
    assert db_session.query(User).count() == 1


def test_no_initial_admin_without_settings(db_session):
    InitialAdminSeeder(db_session, Settings(initial_admin_username="", initial_admin_password="")).run()
    assert db_session.query(User).count() == 0


def test_password_policy_follows_settings():
    strict = PasswordPolicy(Settings(password_min_length=10, password_require_complexity=True))
    assert strict.problems("Mfupi#1")  # fupi mno
    assert strict.problems("herufindogotu")  # haina herufi kubwa, namba wala alama
    assert strict.problems("Imara#Sana2026") == []

    relaxed = PasswordPolicy(Settings(password_min_length=6, password_require_complexity=False))
    assert relaxed.problems("kanisa") == []


def test_public_config_exposes_password_policy(client):
    data = client.get("/api/config/").json()
    assert data["password_policy"] == {"min_length": 8, "require_complexity": True}


def test_default_offering_types_come_from_the_data_file():
    types = load_default_offering_types(Settings().default_offering_types_file)
    assert {t["slug"] for t in types} >= {"zaka", "shukrani"}
    assert all(t["church_percentage"] + t["field_percentage"] == 100 for t in types)
