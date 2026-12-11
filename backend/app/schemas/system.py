from pydantic import BaseModel


class PasswordPolicyOut(BaseModel):
    min_length: int
    require_complexity: bool


class PublicConfig(BaseModel):
    """Mipangilio ambayo web na app ya simu zinahitaji kabla ya kuingia (haina siri yoyote)."""

    password_policy: PasswordPolicyOut
    latest_app_version: str
    apk_download_url: str
