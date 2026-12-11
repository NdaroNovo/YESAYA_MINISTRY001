from datetime import date

from fastapi import APIRouter, Depends

from app.api.dependencies import provide
from app.core.config import Settings, get_settings
from app.schemas.dashboard import DashboardStats, HealthStatus
from app.schemas.system import PasswordPolicyOut, PublicConfig
from app.services.dashboard_service import DashboardService

router = APIRouter(tags=["Mfumo"])


@router.get("/health/", response_model=HealthStatus)
def health_check(settings: Settings = Depends(get_settings)):
    """Ukurasa wa umma: server iko hai? App ya simu inatumia hii kujua kama kuna toleo jipya."""
    return HealthStatus(
        status="ok",
        service=settings.app_name,
        latest_app_version=settings.latest_app_version,
        apk_download_url=settings.apk_download_url,
    )


@router.get("/config/", response_model=PublicConfig)
def public_config(settings: Settings = Depends(get_settings)):
    """Ukurasa wa umma: sheria za nenosiri na taarifa za app, ili web na simu zisiziandike ndani ya code."""
    return PublicConfig(
        password_policy=PasswordPolicyOut(
            min_length=settings.password_min_length,
            require_complexity=settings.password_require_complexity,
        ),
        latest_app_version=settings.latest_app_version,
        apk_download_url=settings.apk_download_url,
    )


@router.get("/dashboard-stats/", response_model=DashboardStats)
def dashboard_stats(
    year: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    service: DashboardService = Depends(provide(DashboardService)),
):
    return service.stats(year, date_from, date_to)
