"""Makosa ya mfumo na jinsi yanavyorudishwa kwa mteja.

Muundo wa majibu ya makosa unafanana na ule wa zamani (Django REST Framework) ili app ya simu iendelee kufanya kazi:
  {"detail": "ujumbe"}                   -> makosa ya jumla (401, 403, 404)
  {"field": ["ujumbe"], ...}             -> makosa ya validation (400)
"""

from fastapi import FastAPI, Request, status
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse

from app.core.i18n import t


class AppError(Exception):
    status_code = status.HTTP_400_BAD_REQUEST

    def __init__(self, detail: str):
        super().__init__(detail)
        self.detail = detail

    def to_body(self) -> dict:
        return {"detail": self.detail}


class AuthenticationError(AppError):
    status_code = status.HTTP_401_UNAUTHORIZED


class PermissionDeniedError(AppError):
    status_code = status.HTTP_403_FORBIDDEN


class PasswordChangeRequiredError(PermissionDeniedError):
    """Akaunti mpya (au nenosiri lililowekwa na msimamizi): abadilishe nenosiri kwanza."""

    code = "password_change_required"

    def to_body(self) -> dict:
        return {"detail": self.detail, "code": self.code}


class NotFoundError(AppError):
    status_code = status.HTTP_404_NOT_FOUND

    def __init__(self, detail: str | None = None):
        super().__init__(detail or t("common.not_found"))


class ValidationError(AppError):
    """Kosa la validation linalohusu field moja au zaidi."""

    def __init__(self, errors: dict[str, list[str]] | str, field: str = "non_field_errors"):
        if isinstance(errors, str):
            errors = {field: [errors]}
        super().__init__("; ".join(msg for msgs in errors.values() for msg in msgs))
        self.errors = errors

    def to_body(self) -> dict:
        return self.errors


# aina ya kosa la Pydantic -> ufunguo wa ujumbe (app/core/i18n.py)
FIELD_MESSAGE_KEYS = {
    "missing": "validation.required",
    "string_too_long": "validation.too_long",
    "greater_than": "validation.too_small",
    "greater_than_equal": "validation.too_small",
    "less_than": "validation.too_large",
    "less_than_equal": "validation.too_large",
}


def _validation_body(exc: RequestValidationError) -> dict[str, list[str]]:
    body: dict[str, list[str]] = {}
    for error in exc.errors():
        location = [str(part) for part in error.get("loc", []) if part not in ("body", "query", "path")]
        field = location[0] if location else "non_field_errors"
        body.setdefault(field, []).append(_field_message(error))
    return body


def _field_message(error: dict) -> str:
    """Ujumbe wetu (wa validator) unabaki; makosa mengine ya Pydantic yanatafsiriwa."""
    if error.get("type") == "value_error":
        return str(error.get("msg", "")).removeprefix("Value error, ")
    key = FIELD_MESSAGE_KEYS.get(error.get("type", ""), "validation.invalid")
    return t(key)


def register_error_handlers(app: FastAPI) -> None:
    @app.exception_handler(AppError)
    async def handle_app_error(_: Request, exc: AppError) -> JSONResponse:
        headers = {"WWW-Authenticate": "Bearer"} if isinstance(exc, AuthenticationError) else None
        return JSONResponse(status_code=exc.status_code, content=exc.to_body(), headers=headers)

    @app.exception_handler(RequestValidationError)
    async def handle_validation_error(_: Request, exc: RequestValidationError) -> JSONResponse:
        return JSONResponse(status_code=status.HTTP_400_BAD_REQUEST, content=_validation_body(exc))
