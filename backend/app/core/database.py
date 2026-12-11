"""Muunganiko wa database (MySQL kwenye production) kupitia SQLAlchemy."""

from collections.abc import Iterator

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.core.config import Settings, get_settings


class Base(DeclarativeBase):
    """Darasa la msingi la models zote."""


def connect_args_for(settings: Settings) -> dict:
    """Mipangilio ya ziada ya muunganisho (SQLite thread, SSL ya MySQL za mtandaoni)."""
    if settings.database_url.startswith("sqlite"):
        return {"check_same_thread": False}
    if settings.database_ssl:
        # Bila cheti (CA): muunganisho unasimbwa (encrypted) lakini cheti cha server hakikaguliwi.
        ssl = {"ca": settings.database_ssl_ca} if settings.database_ssl_ca else {"check_hostname": False}
        return {"ssl": ssl}
    return {}


def build_engine(settings: Settings) -> Engine:
    if settings.database_url.startswith("sqlite"):
        return create_engine(settings.database_url, connect_args=connect_args_for(settings))
    # MySQL hufunga connections zilizokaa muda mrefu; pre_ping na recycle huzuia makosa ya "MySQL server has gone away".
    # Pool ndogo: MySQL za bure zinaruhusu connections chache.
    return create_engine(
        settings.database_url,
        connect_args=connect_args_for(settings),
        pool_pre_ping=True,
        pool_recycle=280,
        pool_size=5,
        max_overflow=5,
    )


engine = build_engine(get_settings())
SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Iterator[Session]:
    """FastAPI dependency: session moja kwa kila request."""
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
