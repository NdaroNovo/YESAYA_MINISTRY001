"""Inakusanya routes zote za API chini ya /api."""

from fastapi import APIRouter

from app.api.routes import (
    audit_log_routes,
    auth_routes,
    church_routes,
    evangelism_routes,
    jimbo_routes,
    mtaa_routes,
    offering_routes,
    offering_type_routes,
    system_routes,
    user_routes,
)

api_router = APIRouter(prefix="/api")

for module in (
    system_routes,
    auth_routes,
    user_routes,
    jimbo_routes,
    mtaa_routes,
    church_routes,
    evangelism_routes,
    offering_type_routes,
    offering_routes,
    audit_log_routes,
):
    api_router.include_router(module.router)
