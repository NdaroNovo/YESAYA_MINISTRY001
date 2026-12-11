"""Mipangilio yote ya mfumo inasomwa hapa kutoka environment variables au faili la .env."""

from functools import lru_cache
from pathlib import Path

from pydantic import model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
DEV_SECRET_KEY = "dev-only-secret-key-do-not-use-in-production"


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=BACKEND_DIR / ".env", extra="ignore")

    app_name: str = "YESAYA MINISTRY API"
    app_env: str = "development"

    database_url: str = f"sqlite:///{(BACKEND_DIR / 'yesaya_dev.db').as_posix()}"

    secret_key: str = DEV_SECRET_KEY
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 30
    refresh_token_days: int = 7

    cors_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    latest_app_version: str = "1.2.0"
    apk_download_url: str = ""

    default_page_size: int = 1000
    max_page_size: int = 5000

    # Akaunti ya kwanza ya Super Admin: inaundwa na `seed-defaults` mara moja tu (kama hakuna Super Admin).
    # Baada ya kuingia, mtumiaji anabadilisha nenosiri lake kwenye Wasifu.
    initial_admin_username: str = ""
    initial_admin_password: str = ""
    initial_admin_full_name: str = "Msimamizi Mkuu"

    # Sera ya nenosiri (kwa watumiaji wapya na kubadilisha nenosiri)
    # Mtumiaji wa kwanza alazimike kubadilisha nenosiri anapoingia mara ya kwanza
    initial_admin_must_change_password: bool = True
    password_min_length: int = 8
    # Ukubwa wa juu wa picha ya mtumiaji (KB)
    photo_max_kb: int = 512
    password_require_complexity: bool = True  # herufi kubwa + ndogo, namba na alama maalum

    # Aina za matoleo za mwanzo (na asilimia zake) zinazowekwa kwenye database mpya
    default_offering_types_file: Path = BACKEND_DIR / "data" / "default_offering_types.json"

    @model_validator(mode="after")
    def check_production_secret(self) -> "Settings":
        if self.is_production and (self.secret_key == DEV_SECRET_KEY or len(self.secret_key) < 32):
            raise ValueError("Weka SECRET_KEY ndefu (herufi 32+) na ya siri kwenye production.")
        return self

    @property
    def is_production(self) -> bool:
        return self.app_env.lower() == "production"

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
