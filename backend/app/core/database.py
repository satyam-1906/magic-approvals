import ssl
from typing import Any, AsyncGenerator, Dict

from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase

from app.core.config import get_settings


class Base(DeclarativeBase):
    pass


def build_engine_kwargs(database_url: str, ssl_mode: str) -> Dict[str, Any]:
    kwargs: Dict[str, Any] = {
        "echo": False,
        "pool_pre_ping": True,
    }
    if database_url.startswith("postgresql+asyncpg"):
        connect_args: Dict[str, Any] = {
            # Required for Supabase transaction pooler (pgbouncer on port 6543)
            "statement_cache_size": 0,
            "prepared_statement_cache_size": 0,
        }
        use_ssl = ssl_mode.lower() in ("require", "verify-full", "verify-ca") or (
            ssl_mode.lower() == "auto"
            and "localhost" not in database_url
            and "127.0.0.1" not in database_url
        )
        if use_ssl:
            ssl_ctx = ssl.create_default_context()
            if ssl_mode.lower() in ("require", "auto"):
                ssl_ctx.check_hostname = False
                ssl_ctx.verify_mode = ssl.CERT_NONE
            connect_args["ssl"] = ssl_ctx
        kwargs["connect_args"] = connect_args
    return kwargs


settings = get_settings()
engine: AsyncEngine = create_async_engine(
    settings.DATABASE_URL,
    **build_engine_kwargs(settings.DATABASE_URL, settings.DATABASE_SSL_MODE),
)

AsyncSessionLocal = async_sessionmaker(
    bind=engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    async with AsyncSessionLocal() as session:
        try:
            yield session
        finally:
            await session.close()
