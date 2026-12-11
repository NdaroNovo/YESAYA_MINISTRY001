from fastapi import APIRouter, Depends, Request, status

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.common import Page
from app.schemas.jimbo import JimboCreate, JimboOut, JimboUpdate
from app.services.jimbo_service import JimboFilters, JimboService

router = APIRouter(prefix="/jimbo", tags=["Jimbo"])
Service = Depends(provide(JimboService))


@router.get("/", response_model=Page[JimboOut])
def list_jimbos(
    request: Request,
    search: str | None = None,
    region: str | None = None,
    district: str | None = None,
    page: PageRequest = Depends(get_page_request),
    service: JimboService = Service,
):
    jimbos, total = service.list(page, JimboFilters(search=search, region=region, district=district))
    stats = service.stats(jimbos)
    return build_page(request, jimbos, total, page, lambda jimbo: JimboOut.from_model(jimbo, stats.get(jimbo.id)))


@router.post("/", response_model=JimboOut, status_code=status.HTTP_201_CREATED)
def create_jimbo(body: JimboCreate, service: JimboService = Service):
    return _to_out(service, service.create(body))


@router.get("/{jimbo_id}/", response_model=JimboOut)
def get_jimbo(jimbo_id: int, service: JimboService = Service):
    return _to_out(service, service.get(jimbo_id))


@router.put("/{jimbo_id}/", response_model=JimboOut)
@router.patch("/{jimbo_id}/", response_model=JimboOut)
def update_jimbo(jimbo_id: int, body: JimboUpdate, service: JimboService = Service):
    return _to_out(service, service.update(jimbo_id, body))


@router.delete("/{jimbo_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_jimbo(jimbo_id: int, service: JimboService = Service):
    service.delete(jimbo_id)


def _to_out(service: JimboService, jimbo) -> JimboOut:
    return JimboOut.from_model(jimbo, service.stats([jimbo]).get(jimbo.id))
