import logging

from sqlalchemy import inspect, text

from app.core.database import Base, engine
import app.models  # noqa: F401  # Ensure all SQLAlchemy models are registered on Base.metadata

logger = logging.getLogger(__name__)


def _sync_missing_columns(sync_conn) -> None:
    """
    Non-destructively add any missing columns from SQLAlchemy models to existing
    database tables (handles schema evolution when Base.metadata.create_all
    encounters already-created tables in Supabase PostgreSQL or SQLite).
    """
    inspector = inspect(sync_conn)
    dialect = sync_conn.dialect.name
    existing_tables = set(inspector.get_table_names())

    for table_name, table in Base.metadata.tables.items():
        if table_name not in existing_tables:
            continue

        existing_cols = {c["name"] for c in inspector.get_columns(table_name)}
        for col in table.columns:
            if col.name in existing_cols:
                continue

            col_type = col.type.compile(dialect=sync_conn.dialect)
            # Determine safe default for non-null columns added to populated tables
            default_clause = ""
            if not col.nullable:
                if col.default is not None and col.default.is_scalar:
                    val = col.default.arg
                    if isinstance(val, bool):
                        default_clause = f" DEFAULT {'TRUE' if val else 'FALSE'}"
                    elif isinstance(val, (int, float)):
                        default_clause = f" DEFAULT {val}"
                    elif isinstance(val, str):
                        default_clause = f" DEFAULT '{val}'"
                elif str(col_type).upper().startswith("JSON"):
                    default_clause = " DEFAULT '[]'" if dialect == "postgresql" else " DEFAULT '[]'"
                elif "CHAR" in str(col_type).upper() or "TEXT" in str(col_type).upper():
                    default_clause = " DEFAULT ''"

            if dialect == "postgresql":
                stmt = f'ALTER TABLE "{table_name}" ADD COLUMN IF NOT EXISTS "{col.name}" {col_type}{default_clause}'
            else:
                stmt = f'ALTER TABLE "{table_name}" ADD COLUMN "{col.name}" {col_type}{default_clause}'

            logger.info("Applying startup column migration: %s.%s (%s)", table_name, col.name, col_type)
            sync_conn.execute(text(stmt))


def _sync_startup_migrations(sync_conn) -> None:
    """
    Apply idempotent startup schema/index migrations for features added after
    initial table creation (e.g., case-insensitive email uniqueness, new columns).
    """
    dialect = sync_conn.dialect.name
    try:
        if dialect == "postgresql":
            sync_conn.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email_lower_unique "
                    "ON users (LOWER(email))"
                )
            )
        else:
            sync_conn.execute(
                text(
                    "CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email_lower_unique "
                    "ON users (LOWER(email))"
                )
            )
    except Exception as exc:
        logger.warning("Skipping ix_users_email_lower_unique creation: %s", exc)


async def init_db_tables() -> None:
    """
    Create any missing database tables and add any missing columns non-destructively
    at application startup so deployments (e.g., Render + Supabase) stay in sync.
    """
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
            await conn.run_sync(_sync_missing_columns)
            await conn.run_sync(_sync_startup_migrations)
        logger.info(
            "Database schema verified/migrated (%d tables)",
            len(Base.metadata.tables),
        )
    except Exception as exc:
        logger.exception("Failed to initialize/migrate database on startup: %s", exc)
        raise
