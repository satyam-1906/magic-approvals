"""add_org_inherited_tier

Revision ID: d8e9f0a1b2c3
Revises: c7d8e9f0a1b2
Create Date: 2026-12-19 22:50:00.000000
"""

from alembic import op
import sqlalchemy as sa

revision = "d8e9f0a1b2c3"
down_revision = "c7d8e9f0a1b2"
branch_labels = None
depends_on = None


def upgrade() -> None:
    op.add_column("organizations", sa.Column("inherited_tier_id", sa.String(length=32), nullable=True))
    op.add_column(
        "organizations",
        sa.Column("inherited_tier_until", sa.DateTime(timezone=True), nullable=True),
    )


def downgrade() -> None:
    op.drop_column("organizations", "inherited_tier_until")
    op.drop_column("organizations", "inherited_tier_id")
