"""tarehe kamili ya taarifa (record_date) kwenye uinjilisti na matoleo

Revision ID: 4b8e2f61c0d7
Revises: 7c1e5a9d3b20
Create Date: 2026-12-12 09:00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

revision: str = "4b8e2f61c0d7"
down_revision: str | None = "7c1e5a9d3b20"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

TABLES = ("evangelism_records", "offerings")


def upgrade() -> None:
    for table in TABLES:
        op.add_column(table, sa.Column("record_date", sa.Date(), nullable=True))


def downgrade() -> None:
    for table in TABLES:
        with op.batch_alter_table(table) as batch:
            batch.drop_column("record_date")
