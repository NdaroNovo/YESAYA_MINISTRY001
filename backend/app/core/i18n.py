"""Lugha mbili za API (Kiswahili / English).

Mteja anachagua lugha kwa header `Accept-Language: en` au `sw` (default: Kiswahili).
`LanguageMiddleware` inaweka lugha ya ombi, na `t("ufunguo", **vigezo)` inarudisha
ujumbe kwa lugha hiyo:

    raise NotFoundError(t("church.not_found"))
"""

from contextvars import ContextVar
from enum import StrEnum

from starlette.types import ASGIApp, Receive, Scope, Send


class Language(StrEnum):
    SWAHILI = "sw"
    ENGLISH = "en"


DEFAULT_LANGUAGE = Language.SWAHILI
_current_language: ContextVar[Language] = ContextVar("language", default=DEFAULT_LANGUAGE)

# ufunguo -> (Kiswahili, English)
MESSAGES: dict[str, tuple[str, str]] = {
    # Jumla
    "common.not_found": ("Haipatikani.", "Not found."),
    "common.no_permission": ("Huna ruhusa ya kufanya kitendo hiki.", "You do not have permission to do this."),
    # Validation ya fomu
    "validation.required": ("Sehemu hii inahitajika.", "This field is required."),
    "validation.too_long": ("Maandishi ni marefu mno.", "This text is too long."),
    "validation.too_small": ("Thamani ni ndogo mno.", "This value is too small."),
    "validation.too_large": ("Thamani ni kubwa mno.", "This value is too large."),
    "validation.invalid": ("Thamani si sahihi.", "This value is not valid."),
    # Kuingia na tokens
    "auth.password_change_required": (
        "Badilisha nenosiri lako la muda kwanza ili uendelee.",
        "Change your temporary password first to continue.",
    ),
    "auth.not_signed_in": ("Hujaingia. Tafadhali ingia kwanza.", "You are not signed in. Please sign in first."),
    "auth.invalid_login": (
        "Jina la mtumiaji au nenosiri si sahihi, au akaunti imezimwa.",
        "Wrong username or password, or the account is disabled.",
    ),
    "auth.account_unavailable": ("Akaunti haipatikani au imezimwa.", "The account was not found or is disabled."),
    "auth.token_expired": ("Muda wa token umeisha. Ingia tena.", "Your session has expired. Please sign in again."),
    "auth.token_invalid": ("Token si sahihi.", "Invalid token."),
    "auth.token_wrong_type": ("Aina ya token si sahihi.", "Wrong token type."),
    "auth.token_used": ("Token imeshatumika. Ingia tena.", "This token has already been used. Please sign in again."),
    "auth.wrong_current_password": ("Nenosiri la sasa si sahihi.", "The current password is wrong."),
    # Nenosiri
    "password.too_short": (
        "Nenosiri lazima liwe na herufi {min_length} au zaidi.",
        "The password must have at least {min_length} characters.",
    ),
    "password.needs_case": (
        "Nenosiri lazima liwe na herufi kubwa na ndogo.",
        "The password must contain upper and lower case letters.",
    ),
    "password.needs_digit": ("Nenosiri lazima liwe na namba.", "The password must contain a number."),
    "password.needs_symbol": (
        "Nenosiri lazima liwe na alama maalum (mf. # @ !).",
        "The password must contain a special character (e.g. # @ !).",
    ),
    "password.changed": ("Nenosiri limebadilishwa.", "Your password has been changed."),
    "password.only_digits": ("Nenosiri haliwezi kuwa namba tupu.", "The password cannot be only numbers."),
    "password.same_as_current": (
        "Nenosiri jipya lazima litofautiane na la sasa.",
        "The new password must be different from the current one.",
    ),
    "password.too_common": ("Nenosiri hili ni la kawaida mno.", "This password is too common."),
    "password.too_similar": (
        "Nenosiri linafanana sana na jina la mtumiaji.",
        "The password is too similar to the username.",
    ),
    # Ruhusa
    "permission.own_mtaa_only": (
        "Unaweza kusimamia makanisa ya mtaa wako tu.",
        "You can only manage churches in your own district.",
    ),
    "permission.own_jimbo_only": (
        "Unaweza kusimamia jimbo lako tu.",
        "You can only manage your own conference/field.",
    ),
    "permission.church_records": (
        "Huna ruhusa ya kuingiza taarifa za kanisa hili.",
        "You do not have permission to enter records for this church.",
    ),
    "permission.cannot_delete_self": ("Huwezi kufuta akaunti yako mwenyewe.", "You cannot delete your own account."),
    # Rasilimali zisizopatikana
    "jimbo.not_found": ("Jimbo halipatikani.", "Conference/Field not found."),
    "jimbo.has_mitaa": (
        "Jimbo hili lina mitaa. Ondoa mitaa yake kwanza kabla ya kulifuta.",
        "This conference/field still has districts. Remove them before deleting it.",
    ),
    "mtaa.not_found": ("Mtaa haupatikani.", "District not found."),
    "church.not_found": ("Kanisa halipatikani.", "Church not found."),
    "record.not_found": ("Taarifa haipatikani.", "Record not found."),
    "record.date_required": ("Chagua tarehe ya taarifa.", "Choose the date of the record."),
    "record.date_invalid": ("Tarehe si sahihi.", "The date is not valid."),
    "evangelism.not_found": ("Taarifa ya uinjilisti haipatikani.", "Evangelism record not found."),
    "evangelism.duplicate": (
        "Taarifa ya {month}/{year} kwa kanisa hili ipo tayari. Hariri badala ya kuunda mpya.",
        "A record for {month}/{year} already exists for this church. Edit it instead of creating a new one.",
    ),
    "offering.not_found": ("Toleo halipatikani.", "Offering not found."),
    "offering.amount_positive": ("Kiasi lazima kiwe zaidi ya sifuri.", "The amount must be greater than zero."),
    "offering_type.not_found": ("Aina ya toleo haipatikani.", "Offering type not found."),
    "offering_type.slug_taken": ("Kitambulisho hiki kimeshatumika.", "This identifier is already in use."),
    "offering_type.percentage_total": (
        "Asilimia za Kanisa na Jimbo lazima ziwe jumla 100%.",
        "The church and conference/field percentages must add up to 100%.",
    ),
    "user.not_found": ("Mtumiaji hapatikani.", "User not found."),
    "user.password_required": ("Nenosiri linahitajika kwa mtumiaji mpya.", "A password is required for a new user."),
    "user.username_taken": ("Jina hili la mtumiaji limeshatumika.", "This username is already taken."),
    "user.choose_jimbo": ("Chagua jimbo la mtumiaji huyu.", "Choose this user's conference/field."),
    "user.choose_mtaa": ("Chagua mtaa wa kiongozi huyu.", "Choose this leader's district."),
    "user.choose_church": (
        "Chagua kanisa moja au zaidi la kiongozi huyu.",
        "Choose one or more churches for this leader.",
    ),
    "photo.invalid": ("Picha lazima iwe JPG, PNG au WEBP.", "The photo must be a JPG, PNG or WEBP image."),
    "photo.too_large": ("Picha ni kubwa mno (juu ya {max_kb} KB).", "The photo is too large (over {max_kb} KB)."),
    "photo.not_found": ("Picha haipatikani.", "Photo not found."),
    "audit_log.not_found": ("Kumbukumbu haipatikani.", "Log entry not found."),
    # Maelezo ya kumbukumbu (audit log)
    "audit.login": ("Ameingia kwenye mfumo", "Signed in"),
    "audit.password_changed": ("Amebadilisha nenosiri", "Changed password"),
    "audit.create": ("Ameongeza {resource} #{entity_id}", "Added {resource} #{entity_id}"),
    "audit.update": ("Amehariri {resource} #{entity_id}", "Edited {resource} #{entity_id}"),
    "audit.delete": ("Amefuta {resource} #{entity_id}", "Deleted {resource} #{entity_id}"),
    "resource.jimbo": ("Jimbo", "conference/field"),
    "resource.mtaa": ("Mtaa", "district"),
    "resource.church": ("Kanisa", "church"),
    "resource.evangelism": ("Taarifa ya uinjilisti", "evangelism record"),
    "resource.offering": ("Toleo", "offering"),
    "resource.offering_type": ("Aina ya toleo", "offering type"),
    "resource.user": ("Mtumiaji", "user"),
}


def current_language() -> Language:
    return _current_language.get()


def t(key: str, language: Language | None = None, **params: object) -> str:
    """Ujumbe wa `key` kwa lugha ya ombi hili (au `language`), ukijazwa `params`."""
    swahili, english = MESSAGES[key]
    template = english if (language or current_language()) == Language.ENGLISH else swahili
    return template.format(**params) if params else template


def parse_accept_language(header: str | None) -> Language:
    """`en-US,en;q=0.9` -> English; chochote kisichojulikana -> Kiswahili."""
    for part in (header or "").split(","):
        code = part.split(";")[0].strip().lower()[:2]
        if code in (Language.ENGLISH, Language.SWAHILI):
            return Language(code)
    return DEFAULT_LANGUAGE


class LanguageMiddleware:
    """Inasoma `Accept-Language` ya kila ombi na kuiweka kuwa lugha ya majibu."""

    def __init__(self, app: ASGIApp) -> None:
        self.app = app

    async def __call__(self, scope: Scope, receive: Receive, send: Send) -> None:
        if scope["type"] != "http":
            await self.app(scope, receive, send)
            return
        headers = dict(scope.get("headers") or [])
        language = parse_accept_language(headers.get(b"accept-language", b"").decode("latin-1"))
        token = _current_language.set(language)
        try:
            await self.app(scope, receive, send)
        finally:
            _current_language.reset(token)
