import os
import tempfile
from pathlib import Path

import pytest
import pytest_asyncio
from httpx import ASGITransport, AsyncClient
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine

# Configure isolated test environment before importing app modules
_tmp_dir = tempfile.mkdtemp(prefix="ma_test_")
os.environ["DATABASE_URL"] = f"sqlite+aiosqlite:///{Path(_tmp_dir) / 'test.db'}"
os.environ["DATABASE_SSL_MODE"] = "disable"
os.environ["CACHE_ENABLED"] = "false"
os.environ["RATE_LIMIT_ENABLED"] = "false"
os.environ["RESEND_API_KEY"] = ""
os.environ["AWS_ACCESS_KEY_ID"] = ""
os.environ["RSA_SIGNING_PRIVATE_KEY_PATH"] = str(Path(_tmp_dir) / "signing_priv.pem")
os.environ["RSA_SIGNING_PUBLIC_KEY_PATH"] = str(Path(_tmp_dir) / "signing_pub.pem")
os.environ["RSA_ENCRYPTION_PRIVATE_KEY_PATH"] = str(Path(_tmp_dir) / "enc_priv.pem")
os.environ["RSA_ENCRYPTION_PUBLIC_KEY_PATH"] = str(Path(_tmp_dir) / "enc_pub.pem")

from app.core.database import Base, get_db  # noqa: E402
from app.main import app  # noqa: E402
from app.models import *  # noqa: F401, F403, E402


@pytest_asyncio.fixture(scope="session")
async def test_engine():
    engine = create_async_engine(os.environ["DATABASE_URL"], echo=False)
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    yield engine
    await engine.dispose()


@pytest_asyncio.fixture
async def db_session(test_engine):
    session_factory = async_sessionmaker(
        bind=test_engine, class_=AsyncSession, expire_on_commit=False
    )
    async with session_factory() as session:
        yield session


@pytest_asyncio.fixture
async def client(test_engine):
    session_factory = async_sessionmaker(
        bind=test_engine, class_=AsyncSession, expire_on_commit=False
    )

    async def override_get_db():
        async with session_factory() as session:
            yield session

    app.dependency_overrides[get_db] = override_get_db
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://testserver") as ac:
        yield ac
    app.dependency_overrides.clear()
