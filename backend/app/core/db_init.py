import logging

from app.core.database import Base, engine
import app.models  # noqa: F401  # Ensure all SQLAlchemy models are registered on Base.metadata

logger = logging.getLogger(__name__)


async def init_db_tables() -> None:
    """
    Create any missing database tables non-destructively (checkfirst=True)
    at application startup so fresh deployments (e.g., Render + Supabase)
    initialize automatically without manual migration steps.
    """
    try:
        async with engine.begin() as conn:
            await conn.run_sync(Base.metadata.create_all)
        logger.info("Database schema verified/initialized (%d tables)", len(Base.metadata.tables))
    except Exception as exc:
        logger.exception("Failed to initialize database tables on startup: %s", exc)
        raise
