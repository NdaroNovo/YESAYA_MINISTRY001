"""Muunganiko wa database (MySQL kwenye production) kupitia SQLAlchemy."""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import get_settings


class Base(DeclarativeBase):
    """Darasa la msingi la models zote."""


def build_engine(database_url: str) -> Engine:
    if database_url.startswith("sqlite"):
        return create_engine(database_url, connect_args={"check_same_thread": False})
    # MySQL hufunga connections zilizokaa muda mrefu; pre_ping na recycle huzuia makosa ya "MySQL server has gone away".
    return create_engine(database_url, pool_pre_ping=True, pool_recycle=3600, pool_size=10, max_overflow=20)


engine = build_engine(get_settings().database_url)
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """FastAPI dependency: session moja kwa kila request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
