from collections.abc import Callable, Sequence
from typing import TypeVar

from fastapi import Request

from app.repositories.base_repository import PageRequest
from app.schemas.common import Page

ModelT = TypeVar("ModelT")
OutT = TypeVar("OutT")


def build_page(
    request: Request,
    items: Sequence[ModelT],
    total: int,
    page: PageRequest,
    to_schema: Callable[[ModelT], OutT],
) -> Page[OutT]:
    """Geuza matokeo ya database kuwa ukurasa wa API wenye link za ukurasa unaofuata/uliopita."""
    has_next = page.offset + len(items) < total
    return Page[OutT](
        count=total,
        next=str(request.url.include_query_params(page=page.page + 1)) if has_next else None,
        previous=str(request.url.include_query_params(page=page.page - 1)) if page.page > 1 else None,
        results=[to_schema(item) for item in items],
    )
