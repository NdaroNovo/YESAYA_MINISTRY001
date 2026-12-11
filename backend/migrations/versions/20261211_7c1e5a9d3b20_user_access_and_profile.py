"""user access (jimbo, makanisa mengi), lazima kubadilisha nenosiri, picha ya mtumiaji

Revision ID: 7c1e5a9d3b20
Revises: 26d29b2eb9e5
Create Date: 2026-12-11 10:00:00
"""

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op

import app.models.base

revision: str = "7c1e5a9d3b20"
down_revision: str | None = "26d29b2eb9e5"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None

PHOTO_LENGTH = 16 * 1024 * 1024 - 1


def upgrade() -> None:
    op.create_table(
        "user_churches",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("church_id", sa.Integer(), nullable=False),
        sa.ForeignKeyConstraint(["church_id"], ["churches.id"], ondelete="CASCADE"),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id", "church_id"),
    )
    op.create_table(
        "user_photos",
        sa.Column("user_id", sa.Integer(), nullable=False),
        sa.Column("content_type", sa.String(length=50), nullable=False),
        sa.Column("data", sa.LargeBinary(length=PHOTO_LENGTH), nullable=False),
        sa.Column("created_at", app.models.base.UtcDateTime(), nullable=False),
        sa.Column("updated_at", app.models.base.UtcDateTime(), nullable=False),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("user_id"),
    )

    # Kanisa moja la zamani -> jedwali jipya la makanisa mengi
    op.execute(
        "INSERT INTO user_churches (user_id, church_id) "
        "SELECT id, assigned_church_id FROM users WHERE assigned_church_id IS NOT NULL"
    )

    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("must_change_password", sa.Boolean(), nullable=False, server_default=sa.false()))
        batch.add_column(sa.Column("photo_updated_at", app.models.base.UtcDateTime(), nullable=True))
        batch.add_column(sa.Column("assigned_jimbo_id", sa.Integer(), nullable=True))
        batch.create_foreign_key("fk_users_assigned_jimbo", "jimbos", ["assigned_jimbo_id"], ["id"], ondelete="SET NULL")
        batch.drop_constraint("fk_users_assigned_church", type_="foreignkey")
        batch.drop_column("assigned_church_id")


def downgrade() -> None:
    with op.batch_alter_table("users") as batch:
        batch.add_column(sa.Column("assigned_church_id", sa.Integer(), nullable=True))
        batch.create_foreign_key("fk_users_assigned_church", "churches", ["assigned_church_id"], ["id"], ondelete="SET NULL")
        batch.drop_constraint("fk_users_assigned_jimbo", type_="foreignkey")
        batch.drop_column("assigned_jimbo_id")
        batch.drop_column("photo_updated_at")
        batch.drop_column("must_change_password")

    op.execute(
        "UPDATE users SET assigned_church_id = "
        "(SELECT MIN(church_id) FROM user_churches WHERE user_churches.user_id = users.id)"
    )
    op.drop_table("user_photos")
    op.drop_table("user_churches")
