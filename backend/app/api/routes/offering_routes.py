from fastapi import APIRouter, Depends, Request, status

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.common import Page
from app.schemas.offering import OfferingCreate, OfferingOut, OfferingUpdate
from app.services.church_record_service import RecordFilters
from app.services.offering_service import OfferingService

router = APIRouter(prefix="/offerings", tags=["Matoleo"])
Service = Depends(provide(OfferingService))


@router.get("/", response_model=Page[OfferingOut])
def list_offerings(
    request: Request,
    filters: RecordFilters = Depends(),
    page: PageRequest = Depends(get_page_request),
    service: OfferingService = Service,
):
    offerings, total = service.list(filters, page)
    return build_page(request, offerings, total, page, OfferingOut.from_model)


@router.post("/", response_model=OfferingOut, status_code=status.HTTP_201_CREATED)
def create_offering(body: OfferingCreate, service: OfferingService = Service):
    return OfferingOut.from_model(service.create(body))


@router.get("/{offering_id}/", response_model=OfferingOut)
def get_offering(offering_id: int, service: OfferingService = Service):
    return OfferingOut.from_model(service.get(offering_id))


@router.put("/{offering_id}/", response_model=OfferingOut)
@router.patch("/{offering_id}/", response_model=OfferingOut)
def update_offering(offering_id: int, body: OfferingUpdate, service: OfferingService = Service):
    return OfferingOut.from_model(service.update(offering_id, body))


@router.delete("/{offering_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_offering(offering_id: int, service: OfferingService = Service):
    service.delete(offering_id)
