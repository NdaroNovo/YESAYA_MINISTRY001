from app.core.roles import Role
from app.core.security import PasswordHasher
from app.models.audit_log import AuditLog

from tests.conftest import ADMIN_PASSWORD


def test_login_returns_tokens_and_user(admin_api, db_session):
    data = admin_api.login("mkuu", ADMIN_PASSWORD)
    assert data["user"]["role"] == "super_admin"
    assert data["access"] and data["refresh"]
    assert db_session.query(AuditLog).filter_by(action="LOGIN").count() == 2


def test_wrong_password_is_rejected(client, make_user):
    make_user("juma", "Salama#2026", Role.VIEWER)
    response = client.post("/api/auth/login/", json={"username": "juma", "password": "kosa"})
    assert response.status_code == 401
    assert "detail" in response.json()


def test_inactive_user_cannot_login(client, make_user):
    make_user("zimwa", "Salama#2026", Role.VIEWER, is_active=False)
    response = client.post("/api/auth/login/", json={"username": "zimwa", "password": "Salama#2026"})
    assert response.status_code == 401


def test_requests_without_token_are_rejected(client):
    assert client.get("/api/churches/").status_code == 401
    assert client.get("/api/health/").status_code == 200


def test_refresh_token_rotates_and_cannot_be_reused(client, make_user):
    make_user("juma", "Salama#2026", Role.VIEWER)
    tokens = client.post("/api/auth/login/", json={"username": "juma", "password": "Salama#2026"}).json()

    first = client.post("/api/auth/refresh/", json={"refresh": tokens["refresh"]})
    assert first.status_code == 200
    assert client.get("/api/users/me/", headers={"Authorization": f"Bearer {first.json()['access']}"}).status_code == 200

    reused = client.post("/api/auth/refresh/", json={"refresh": tokens["refresh"]})
    assert reused.status_code == 401


def test_access_token_cannot_be_used_as_refresh(client, make_user):
    make_user("juma", "Salama#2026", Role.VIEWER)
    tokens = client.post("/api/auth/login/", json={"username": "juma", "password": "Salama#2026"}).json()
    assert client.post("/api/auth/refresh/", json={"refresh": tokens["access"]}).status_code == 401


def test_change_password_validates(admin_api):
    weak = admin_api.post("/api/change-password/", {"current_password": ADMIN_PASSWORD, "new_password": "123"})
    assert weak.status_code == 400
    assert isinstance(weak.json()["detail"], str)

    wrong = admin_api.post("/api/change-password/", {"current_password": "si-sahihi", "new_password": "Mpya#Salama2026"})
    assert wrong.status_code == 400

    ok = admin_api.post("/api/change-password/", {"current_password": ADMIN_PASSWORD, "new_password": "Mpya#Salama2026"})
    assert ok.status_code == 200
    admin_api.login("mkuu", "Mpya#Salama2026")


def test_legacy_django_password_hash_is_accepted_and_upgraded(client, make_user, db_session):
    # Hash ya Django ya nenosiri "Zamani#2026" (pbkdf2_sha256)
    legacy = "pbkdf2_sha256$600000$somesalt$" + _django_digest("Zamani#2026", "somesalt", 600000)
    user = make_user("wa_zamani", "placeholder", Role.VIEWER)
    user.password_hash = legacy
    db_session.commit()

    response = client.post("/api/auth/login/", json={"username": "wa_zamani", "password": "Zamani#2026"})
    assert response.status_code == 200
    db_session.refresh(user)
    assert user.password_hash.startswith("$2")
    assert PasswordHasher().verify("Zamani#2026", user.password_hash)


def _django_digest(password: str, salt: str, iterations: int) -> str:
    import base64
    import hashlib

    return base64.b64encode(hashlib.pbkdf2_hmac("sha256", password.encode(), salt.encode(), iterations)).decode()


def test_path_without_trailing_slash_is_served_directly(client):
    response = client.get("/api/health", follow_redirects=False)
    assert response.status_code == 200
    assert client.get("/api/docs", follow_redirects=False).status_code == 200
