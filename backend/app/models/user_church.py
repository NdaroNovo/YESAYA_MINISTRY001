"""Uhusiano wa mtumiaji na makanisa aliyopewa ruhusa (mtumiaji mmoja -> kanisa moja au zaidi)."""

from sqlalchemy import Column, ForeignKey, Integer, Table

from app.core.database import Base

user_churches = Table(
    "user_churches",
    Base.metadata,
    Column("user_id", Integer, ForeignKey("users.id", ondelete="CASCADE"), primary_key=True),
    Column("church_id", Integer, ForeignKey("churches.id", ondelete="CASCADE"), primary_key=True),
)
