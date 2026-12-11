from datetime import date

from fastapi import APIRouter, Depends, Request

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.audit_log import AuditLogOut
from app.schemas.common import Page
from app.services.audit_log_service import AuditLogService

router = APIRouter(prefix="/audit-logs", tags=["Kumbukumbu"])
Service = Depends(provide(AuditLogService))


@router.get("/", response_model=Page[AuditLogOut])
def list_audit_logs(
    request: Request,
    action: str | None = None,
    user: int | None = None,
    date_from: date | None = None,
    date_to: date | None = None,
    page: PageRequest = Depends(get_page_request),
    service: AuditLogService = Service,
):
    logs, total = service.list(page, action=action, user_id=user, date_from=date_from, date_to=date_to)
    return build_page(request, logs, total, page, AuditLogOut.from_model)


@router.get("/{log_id}/", response_model=AuditLogOut)
def get_audit_log(log_id: int, service: AuditLogService = Service):
    return AuditLogOut.from_model(service.get(log_id))
