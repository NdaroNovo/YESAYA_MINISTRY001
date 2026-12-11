from fastapi import APIRouter, Depends, Request, status

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.common import Page
from app.schemas.mtaa import MtaaCreate, MtaaOut, MtaaUpdate
from app.services.mtaa_service import MtaaFilters, MtaaService

router = APIRouter(prefix="/mitaa", tags=["Mitaa"])
Service = Depends(provide(MtaaService))


@router.get("/", response_model=Page[MtaaOut])
def list_mitaa(
    request: Request,
    jimbo: int | None = None,
    search: str | None = None,
    page: PageRequest = Depends(get_page_request),
    service: MtaaService = Service,
):
    mitaa, total = service.list(page, MtaaFilters(jimbo=jimbo, search=search))
    stats = service.stats(mitaa)
    return build_page(request, mitaa, total, page, lambda mtaa: MtaaOut.from_model(mtaa, stats.get(mtaa.id)))


@router.post("/", response_model=MtaaOut, status_code=status.HTTP_201_CREATED)
def create_mtaa(body: MtaaCreate, service: MtaaService = Service):
    return _to_out(service, service.create(body))


@router.get("/{mtaa_id}/", response_model=MtaaOut)
def get_mtaa(mtaa_id: int, service: MtaaService = Service):
    return _to_out(service, service.get(mtaa_id))


@router.put("/{mtaa_id}/", response_model=MtaaOut)
@router.patch("/{mtaa_id}/", response_model=MtaaOut)
def update_mtaa(mtaa_id: int, body: MtaaUpdate, service: MtaaService = Service):
    return _to_out(service, service.update(mtaa_id, body))


@router.delete("/{mtaa_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_mtaa(mtaa_id: int, service: MtaaService = Service):
    service.delete(mtaa_id)


def _to_out(service: MtaaService, mtaa) -> MtaaOut:
    return MtaaOut.from_model(mtaa, service.stats([mtaa]).get(mtaa.id))
