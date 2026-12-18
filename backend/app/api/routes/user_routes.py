from fastapi import APIRouter, Depends, Request, Response, status

from app.api.dependencies import get_page_request, provide
from app.api.pagination import build_page
from app.repositories.base_repository import PageRequest
from app.schemas.common import Page
from app.schemas.user import PhotoUpload, ProfileUpdate, UserCreate, UserOut, UserUpdate
from app.services.user_service import UserFilters, UserService

router = APIRouter(prefix="/users", tags=["Watumiaji"])
Service = Depends(provide(UserService))
SessionService = Depends(provide(UserService, allow_pending_password=True))


@router.get("/", response_model=Page[UserOut])
def list_users(
    request: Request,
    search: str | None = None,
    role: str | None = None,
    page: PageRequest = Depends(get_page_request),
    service: UserService = Service,
):
    users, total = service.list(page, UserFilters(search=search, role=role))
    return build_page(request, users, total, page, UserOut.from_model)


# ---------- Mtumiaji mwenyewe (wasifu na picha) ----------


@router.get("/me/", response_model=UserOut)
def current_user(service: UserService = SessionService):
    return UserOut.from_model(service.me())


@router.patch("/me/", response_model=UserOut)
def update_profile(body: ProfileUpdate, service: UserService = Service):
    return UserOut.from_model(service.update_profile(body))


@router.post("/me/tour-complete/", response_model=UserOut)
def complete_tour(service: UserService = Service):
    return UserOut.from_model(service.complete_tour())


@router.put("/me/photo/", response_model=UserOut)
def upload_own_photo(body: PhotoUpload, service: UserService = Service):
    return UserOut.from_model(service.set_photo(service.current_user.id, body.image))


@router.delete("/me/photo/", response_model=UserOut)
def remove_own_photo(service: UserService = Service):
    return UserOut.from_model(service.remove_photo(service.current_user.id))


# ---------- Usimamizi wa watumiaji ----------


@router.post("/", response_model=UserOut, status_code=status.HTTP_201_CREATED)
def create_user(body: UserCreate, service: UserService = Service):
    return UserOut.from_model(service.create(body))


@router.get("/{user_id}/", response_model=UserOut)
def get_user(user_id: int, service: UserService = Service):
    return UserOut.from_model(service.get(user_id))


@router.put("/{user_id}/", response_model=UserOut)
@router.patch("/{user_id}/", response_model=UserOut)
def update_user(user_id: int, body: UserUpdate, service: UserService = Service):
    return UserOut.from_model(service.update(user_id, body))


@router.delete("/{user_id}/", status_code=status.HTTP_204_NO_CONTENT)
def deactivate_user(user_id: int, service: UserService = Service):
    service.deactivate(user_id)


@router.get("/{user_id}/photo/")
def get_photo(user_id: int, service: UserService = SessionService):
    photo = service.get_photo(user_id)
    return Response(
        content=photo.data,
        media_type=photo.content_type,
        headers={"Cache-Control": "private, max-age=86400", "X-Content-Type-Options": "nosniff"},
    )


@router.put("/{user_id}/photo/", response_model=UserOut)
def upload_photo(user_id: int, body: PhotoUpload, service: UserService = Service):
    return UserOut.from_model(service.set_photo(user_id, body.image))


@router.delete("/{user_id}/photo/", response_model=UserOut)
def remove_photo(user_id: int, service: UserService = Service):
    return UserOut.from_model(service.remove_photo(user_id))
