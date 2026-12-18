"""Mtumiaji ameshaona mwongozo wa hatua za kuanza (unaoonyeshwa mara ya kwanza anapoingia).

Revision ID: 2f6a8c4d1b93
Revises: 9d3c7a1f5e42
Create Date: 2026-12-18
"""

import sqlalchemy as sa
from alembic import op

revision = "2f6a8c4d1b93"
down_revision = "9d3c7a1f5e42"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("tour_completed", sa.Boolean(), nullable=False, server_default=sa.false()))


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.drop_column("tour_completed")
