from fastapi import APIRouter, Depends, Request, status

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.common import Page
from app.schemas.evangelism_record import EvangelismRecordCreate, EvangelismRecordOut, EvangelismRecordUpdate
from app.services.church_record_service import RecordFilters
from app.services.evangelism_record_service import EvangelismRecordService

router = APIRouter(prefix="/evangelism", tags=["Uinjilisti"])
Service = Depends(provide(EvangelismRecordService))


@router.get("/", response_model=Page[EvangelismRecordOut])
def list_records(
    request: Request,
    filters: RecordFilters = Depends(),
    page: PageRequest = Depends(get_page_request),
    service: EvangelismRecordService = Service,
):
    records, total = service.list(filters, page)
    return build_page(request, records, total, page, EvangelismRecordOut.from_model)


@router.post("/", response_model=EvangelismRecordOut, status_code=status.HTTP_201_CREATED)
def create_record(body: EvangelismRecordCreate, service: EvangelismRecordService = Service):
    return EvangelismRecordOut.from_model(service.create(body))


@router.get("/{record_id}/", response_model=EvangelismRecordOut)
def get_record(record_id: int, service: EvangelismRecordService = Service):
    return EvangelismRecordOut.from_model(service.get(record_id))


@router.put("/{record_id}/", response_model=EvangelismRecordOut)
@router.patch("/{record_id}/", response_model=EvangelismRecordOut)
def update_record(record_id: int, body: EvangelismRecordUpdate, service: EvangelismRecordService = Service):
    return EvangelismRecordOut.from_model(service.update(record_id, body))


@router.delete("/{record_id}/", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(record_id: int, service: EvangelismRecordService = Service):
    service.delete(record_id)
