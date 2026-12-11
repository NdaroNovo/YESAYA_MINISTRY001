from fastapi import APIRouter, Depends, Request, status

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.common import Page
from app.schemas.offering_type import OfferingTypeCreate, OfferingTypeOut, OfferingTypeUpdate
from app.services.offering_type_service import OfferingTypeService

router = APIRouter(prefix="/offering-types", tags=["Aina za Matoleo"])
Service = Depends(provide(OfferingTypeService))


@router.get("/", response_model=Page[OfferingTypeOut])
def list_offering_types(
    request: Request, page: PageRequest = Depends(get_page_request), service: OfferingTypeService = Service
):
    offering_types, total = service.list(page)
    return build_page(request, offering_types, total, page, OfferingTypeOut.from_model)


@router.post("/", response_model=OfferingTypeOut, status_code=status.HTTP_201_CREATED)
def create_offering_type(body: OfferingTypeCreate, service: OfferingTypeService = Service):
    return OfferingTypeOut.from_model(service.create(body))


@router.get("/{offering_type_id}/", response_model=OfferingTypeOut)
def get_offering_type(offering_type_id: int, service: OfferingTypeService = Service):
    return OfferingTypeOut.from_model(service.get(offering_type_id))


@router.put("/{offering_type_id}/", response_model=OfferingTypeOut)
@router.patch("/{offering_type_id}/", response_model=OfferingTypeOut)
def update_offering_type(offering_type_id: int, body: OfferingTypeUpdate, service: OfferingTypeService = Service):
    return OfferingTypeOut.from_model(service.update(offering_type_id, body))


@router.delete("/{offering_type_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_offering_type(offering_type_id: int, service: OfferingTypeService = Service):
    service.delete(offering_type_id)
