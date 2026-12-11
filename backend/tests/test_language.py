"""API inajibu kwa Kiswahili (default) au English kulingana na `Accept-Language`."""

import pytest

from app.core.i18n import MESSAGES, Language, parse_accept_language

ENGLISH = {"Accept-Language": "en"}


@pytest.mark.parametrize(
    ("header", "expected"),
    [
        (None, Language.SWAHILI),
        ("", Language.SWAHILI),
        ("en", Language.ENGLISH),
        ("en-US,en;q=0.9", Language.ENGLISH),
        ("sw-TZ,sw;q=0.9,en;q=0.8", Language.SWAHILI),
        ("fr-FR,en;q=0.5", Language.ENGLISH),
        ("fr-FR", Language.SWAHILI),
    ],
)
def test_parse_accept_language(header, expected):
    assert parse_accept_language(header) == expected


def test_every_message_has_both_languages():
    for key, (swahili, english) in MESSAGES.items():
        assert swahili.strip() and english.strip(), key


def test_errors_follow_the_requested_language(client):
    assert client.get("/api/churches/").json()["detail"] == "Hujaingia. Tafadhali ingia kwanza."
    assert client.get("/api/churches/", headers=ENGLISH).json()["detail"] == (
        "You are not signed in. Please sign in first."
    )


def test_service_and_validation_errors_are_translated(admin_api, structure):
    headers = {**admin_api.headers, **ENGLISH}
    church = structure["church_1"]["id"]

    missing = admin_api.client.get("/api/churches/99999/", headers=headers)
    assert missing.json()["detail"] == "Church not found."

    zero = admin_api.client.post(
        "/api/offerings/",
        json={"church": church, "offering_type": 1, "amount": "0", "month": 1, "year": 2026},
        headers=headers,
    )
    assert zero.json()["amount"] == ["The amount must be greater than zero."]

    no_name = admin_api.client.post("/api/jimbo/", json={}, headers=headers)
    assert no_name.json()["name"] == ["This field is required."]


def test_audit_log_is_described_in_the_reader_language(admin_api, structure):
    admin_api.headers["Accept-Language"] = "en"
    english = admin_api.get("/api/audit-logs/").json()["results"]
    assert any(log["description"].startswith("Added church #") for log in english)
    assert any(log["description"] == "Signed in" for log in english)

    admin_api.headers["Accept-Language"] = "sw"
    swahili = admin_api.get("/api/audit-logs/").json()["results"]
    assert any(log["description"].startswith("Ameongeza Kanisa #") for log in swahili)
