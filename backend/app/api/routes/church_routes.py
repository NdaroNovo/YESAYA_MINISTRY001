from fastapi import APIRouter, Depends, Request, status

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.church import ChurchCreate, ChurchOut, ChurchUpdate
from app.schemas.common import Page
from app.services.church_service import ChurchFilters, ChurchService

router = APIRouter(prefix="/churches", tags=["Makanisa"])
Service = Depends(provide(ChurchService))


@router.get("/", response_model=Page[ChurchOut])
def list_churches(
    request: Request,
    mtaa: int | None = None,
    jimbo: int | None = None,
    search: str | None = None,
    page: PageRequest = Depends(get_page_request),
    service: ChurchService = Service,
):
    churches, total = service.list(page, ChurchFilters(jimbo=jimbo, mtaa=mtaa, search=search))
    return build_page(request, churches, total, page, ChurchOut.from_model)


@router.post("/", response_model=ChurchOut, status_code=status.HTTP_201_CREATED)
def create_church(body: ChurchCreate, service: ChurchService = Service):
    return ChurchOut.from_model(service.create(body))


@router.get("/{church_id}/", response_model=ChurchOut)
def get_church(church_id: int, service: ChurchService = Service):
    return ChurchOut.from_model(service.get(church_id))


@router.put("/{church_id}/", response_model=ChurchOut)
@router.patch("/{church_id}/", response_model=ChurchOut)
def update_church(church_id: int, body: ChurchUpdate, service: ChurchService = Service):
    return ChurchOut.from_model(service.update(church_id, body))


@router.delete("/{church_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_church(church_id: int, service: ChurchService = Service):
    service.delete(church_id)
