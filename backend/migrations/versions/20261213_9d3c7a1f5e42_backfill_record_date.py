"""Taarifa za zamani (mwezi + mwaka tu) zipate tarehe: siku ya kwanza ya mwezi wake.

Revision ID: 9d3c7a1f5e42
Revises: 4b8e2f61c0d7
Create Date: 2026-12-13
"""

from datetime import date

import sqlalchemy as sa
from alembic import op

revision = "9d3c7a1f5e42"
down_revision = "4b8e2f61c0d7"
branch_labels = None
depends_on = None

TABLES = ("evangelism_records", "offerings")


def upgrade() -> None:
    connection = op.get_bind()
    for name in TABLES:
        table = sa.table(name, sa.column("id", sa.Integer), sa.column("month", sa.Integer), sa.column("year", sa.Integer), sa.column("record_date", sa.Date))
        rows = connection.execute(sa.select(table.c.id, table.c.month, table.c.year).where(table.c.record_date.is_(None))).all()
        for row_id, month, year in rows:
            connection.execute(table.update().where(table.c.id == row_id).values(record_date=date(year, month, 1)))
        with op.batch_alter_table(name) as batch:
            batch.create_index(f"ix_{name}_record_date", ["record_date"])


def downgrade() -> None:
    for name in TABLES:
        with op.batch_alter_table(name) as batch:
            batch.drop_index(f"ix_{name}_record_date")
