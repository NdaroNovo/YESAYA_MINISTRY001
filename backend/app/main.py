"""Mlango wa API: `uvicorn app.main:app --reload`."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.api.router import api_router
from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.core.i18n import LanguageMiddleware
from app.core.trailing_slash import TrailingSlashMiddleware


def create_app() -> FastAPI:
    settings = get_settings()
    app = FastAPI(
        title=settings.app_name,
        version="4.0.0",
        description="API ya mfumo wa usimamizi wa YESAYA MINISTRY (Jimbo, Mitaa, Makanisa, Uinjilisti, Matoleo).",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
        redoc_url=None,
    )
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    app.add_middleware(LanguageMiddleware)
    app.add_middleware(TrailingSlashMiddleware, exclude=("/api/docs", "/api/openapi.json"))
    register_error_handlers(app)
    app.include_router(api_router)

    @app.get("/", include_in_schema=False)
    def root():
        return {"service": settings.app_name, "docs": "/api/docs", "health": "/api/health/"}

    return app


app = create_app()
