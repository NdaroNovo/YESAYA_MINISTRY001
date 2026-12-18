"""Wasifu: mtumiaji anahariri taarifa zake (si role) na picha yake."""

import base64

from app.core.roles import Role

PASSWORD = "Salama#2026x"
PNG = base64.b64encode(b"\x89PNG\r\n\x1a\n" + b"\x00" * 64).decode()


def test_user_edits_own_profile_but_not_role(api, make_user):
    make_user("mtumiaji", PASSWORD, Role.VIEWER)
    api.login("mtumiaji", PASSWORD)

    updated = api.patch(
        "/api/users/me/",
        {"username": "Mtumiaji2", "full_name": "Jina Jipya", "phone": "0711", "email": "a@b.co", "role": "super_admin"},
    )
    assert updated.status_code == 200, updated.text
    body = updated.json()
    assert (body["username"], body["full_name"], body["role"]) == ("Mtumiaji2", "Jina Jipya", "viewer")
    api.login("mtumiaji2", PASSWORD)


def test_username_must_stay_unique(api, make_user):
    make_user("a1", PASSWORD, Role.VIEWER)
    make_user("b1", PASSWORD, Role.VIEWER)
    api.login("a1", PASSWORD)
    assert api.patch("/api/users/me/", {"username": "B1"}).status_code == 400


def test_photo_upload_and_access(api, make_user):
    me = make_user("picha", PASSWORD, Role.VIEWER)
    other = make_user("mwingine", PASSWORD, Role.VIEWER)
    api.login("picha", PASSWORD)

    saved = api.client.put("/api/users/me/photo/", json={"image": f"data:image/png;base64,{PNG}"}, headers=api.headers)
    assert saved.status_code == 200, saved.text
    assert saved.json()["photo_version"]

    photo = api.get(f"/api/users/{me.id}/photo/")
    assert photo.status_code == 200 and photo.headers["content-type"] == "image/png"

    fake = base64.b64encode(b"<script>alert(1)</script>").decode()
    rejected = api.client.put("/api/users/me/photo/", json={"image": f"data:image/png;base64,{fake}"}, headers=api.headers)
    assert rejected.status_code == 400

    assert api.client.put(f"/api/users/{other.id}/photo/", json={"image": f"data:image/png;base64,{PNG}"}, headers=api.headers).status_code == 403
    assert api.get(f"/api/users/{other.id}/photo/").status_code == 403

    removed = api.delete("/api/users/me/photo/")
    assert removed.status_code == 200
    assert api.get(f"/api/users/{me.id}/photo/").status_code == 404


def test_admin_password_reset_forces_change(admin_api, make_user):
    user = make_user("mtu", PASSWORD, Role.VIEWER)
    assert admin_api.patch(f"/api/users/{user.id}/", {"password": "Mpya#Siri2027"}).status_code == 200
    login = admin_api.login("mtu", "Mpya#Siri2027")
    assert login["user"]["must_change_password"] is True
    same = admin_api.post("/api/change-password/", {"current_password": "Mpya#Siri2027", "new_password": "Mpya#Siri2027"})
    assert same.status_code == 400


def test_first_login_tour_is_shown_once(admin_api):
    assert admin_api.get("/api/users/me/").json()["tour_completed"] is False
    done = admin_api.post("/api/users/me/tour-complete/", {})
    assert done.status_code == 200, done.text
    assert done.json()["tour_completed"] is True
    assert admin_api.get("/api/users/me/").json()["tour_completed"] is True
