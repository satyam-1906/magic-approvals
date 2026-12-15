"""add access_category, permissions, and approval categories

Revision ID: b4c9e1f2a301
Revises: 2a1dfa2db121
Create Date: 2026-12-15 13:42:00
"""
from typing import Sequence, Union

from alembic import op
import sqlalchemy as sa


revision: str = "b4c9e1f2a301"
down_revision: Union[str, None] = "2a1dfa2db121"
branch_labels: Union[str, Sequence[str], None] = None
depends_on: Union[str, Sequence[str], None] = None


def upgrade() -> None:
    op.add_column(
        "organization_memberships",
        sa.Column("access_category", sa.String(length=64), server_default="Member", nullable=False),
    )
    op.add_column(
        "organization_memberships",
        sa.Column("permissions", sa.JSON(), server_default="[]", nullable=False),
    )
    op.add_column(
        "invitations",
        sa.Column("access_category", sa.String(length=64), server_default="Member", nullable=False),
    )
    op.add_column(
        "invitations",
        sa.Column("permissions", sa.JSON(), server_default="[]", nullable=False),
    )
    op.create_table(
        "organization_access_categories",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.Column("name", sa.String(length=80), nullable=False),
        sa.Column("description", sa.Text(), nullable=False),
        sa.Column("permissions", sa.JSON(), nullable=False),
        sa.Column("created_by", sa.UUID(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"]),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("organization_id", "name", name="uq_org_access_category_name"),
    )
    op.create_index(
        op.f("ix_organization_access_categories_organization_id"),
        "organization_access_categories",
        ["organization_id"],
        unique=False,
    )
    op.create_table(
        "approval_categories",
        sa.Column("id", sa.UUID(), nullable=False),
        sa.Column("organization_id", sa.UUID(), nullable=False),
        sa.Column("name", sa.String(length=120), nullable=False),
        sa.Column("layers", sa.JSON(), nullable=False),
        sa.Column("created_by", sa.UUID(), nullable=False),
        sa.Column("created_at", sa.DateTime(timezone=True), nullable=False),
        sa.ForeignKeyConstraint(["created_by"], ["users.id"]),
        sa.ForeignKeyConstraint(["organization_id"], ["organizations.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
        sa.UniqueConstraint("organization_id", "name", name="uq_org_approval_category_name"),
    )
    op.create_index(
        op.f("ix_approval_categories_organization_id"),
        "approval_categories",
        ["organization_id"],
        unique=False,
    )
    op.add_column("approvals", sa.Column("category_id", sa.UUID(), nullable=True))
    op.add_column("approvals", sa.Column("category_name", sa.String(length=120), nullable=True))


def downgrade() -> None:
    op.drop_column("approvals", "category_name")
    op.drop_column("approvals", "category_id")
    op.drop_index(op.f("ix_approval_categories_organization_id"), table_name="approval_categories")
    op.drop_table("approval_categories")
    op.drop_index(
        op.f("ix_organization_access_categories_organization_id"),
        table_name="organization_access_categories",
    )
    op.drop_table("organization_access_categories")
    op.drop_column("invitations", "permissions")
    op.drop_column("invitations", "access_category")
    op.drop_column("organization_memberships", "permissions")
    op.drop_column("organization_memberships", "access_category")
