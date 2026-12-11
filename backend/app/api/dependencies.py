"""FastAPI dependencies: mtumiaji aliyeingia, taarifa za request, pagination na kuunda services."""

from collections.abc import Callable
from decimal import Decimal, InvalidOperation
from typing import TypeVar

from fastapi import Depends, Query, Request
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.config import Settings, get_settings
from app.core.database import get_db
from app.core.errors import AuthenticationError, PasswordChangeRequiredError
from app.core.i18n import t
from app.repositories.base_repository import PageRequest
from app.services.auth_service import AuthService
from app.services.base_service import BaseService
from app.services.request_context import RequestContext

bearer_scheme = HTTPBearer(auto_error=False)

ServiceT = TypeVar("ServiceT", bound=BaseService)


def _client_ip(request: Request) -> str | None:
    forwarded_for = request.headers.get("x-forwarded-for")
    if forwarded_for:
        return forwarded_for.split(",")[0].strip()
    return request.client.host if request.client else None


def _coordinate(value: str | None) -> Decimal | None:
    """Location inatumwa na web/simu kwenye headers X-Location-Lat na X-Location-Lng."""
    if not value:
        return None
    try:
        return round(Decimal(value), 6)
    except InvalidOperation:
        return None


def get_public_context(request: Request) -> RequestContext:
    return RequestContext(
        ip_address=_client_ip(request),
        latitude=_coordinate(request.headers.get("x-location-lat")),
        longitude=_coordinate(request.headers.get("x-location-lng")),
        path=request.url.path,
    )


def get_auth_service(
    db: Session = Depends(get_db),
    context: RequestContext = Depends(get_public_context),
    settings: Settings = Depends(get_settings),
) -> AuthService:
    return AuthService(db, context, settings)


def get_session_context(
    credentials: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    context: RequestContext = Depends(get_public_context),
    auth: AuthService = Depends(get_auth_service),
) -> RequestContext:
    """Mtumiaji aliyeingia, hata kama bado anatakiwa kubadilisha nenosiri (kwa /users/me/ na /change-password/)."""
    if credentials is None:
        raise AuthenticationError(t("auth.not_signed_in"))
    context.user = auth.authenticate(credentials.credentials)
    return context


def get_authenticated_context(context: RequestContext = Depends(get_session_context)) -> RequestContext:
    """Mtumiaji aliyeingia na aliyekwisha kubadilisha nenosiri la muda."""
    if context.user is not None and context.user.must_change_password:
        raise PasswordChangeRequiredError(t("auth.password_change_required"))
    return context


def provide(service_class: type[ServiceT], allow_pending_password: bool = False) -> Callable[..., ServiceT]:
    """Tengeneza dependency inayounda service kwa mtumiaji aliyeingia, mf. `Depends(provide(ChurchService))`.

    `allow_pending_password=True` inaruhusu mtumiaji ambaye bado hajabadilisha nenosiri la muda.
    """
    context_dependency = get_session_context if allow_pending_password else get_authenticated_context

    def factory(
        db: Session = Depends(get_db),
        context: RequestContext = Depends(context_dependency),
    ) -> ServiceT:
        return service_class(db, context)

    return factory


def get_page_request(
    page: int = Query(1, ge=1),
    page_size: int | None = Query(None, ge=1),
    settings: Settings = Depends(get_settings),
) -> PageRequest:
    size = min(page_size or settings.default_page_size, settings.max_page_size)
    return PageRequest(page=page, page_size=size)
