import asyncio
import logging
import sys
from contextlib import asynccontextmanager

import httpx

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.db_init import init_db_tables
from app.core.redis import redis_client
from app.core.security import get_encryption_keys, get_signing_keys
from app.modules.approvals.routes import router as approvals_router
from app.modules.auth.routes import router as auth_router
from app.modules.metrics.routes import router as metrics_router
from app.modules.notifications.routes import router as notifications_router
from app.modules.organizations.routes import router as organizations_router
from app.modules.signatures.routes import router as signatures_router
from app.modules.users.routes import router as users_router

settings = get_settings()
logging.basicConfig(level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))
logger = logging.getLogger(__name__)


async def _keepalive_loop() -> None:
    """Periodically pings /health every 10 minutes to keep the instance warm."""
    url = f"{settings.APP_BASE_URL.rstrip('/')}/health"
    interval = max(60, settings.KEEPALIVE_INTERVAL_SECONDS)
    async with httpx.AsyncClient(timeout=10.0) as client:
        while True:
            await asyncio.sleep(interval)
            try:
                resp = await client.get(url)
                logger.info("Keepalive ping %s -> %s", url, resp.status_code)
            except Exception as exc:
                logger.warning("Keepalive ping failed for %s: %s", url, exc)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.ensure_key_dirs()
    get_signing_keys()
    get_encryption_keys()
    if settings.APP_ENV.lower() != "test":
        await init_db_tables()
    await redis_client.connect()

    keepalive_task = None
    if settings.KEEPALIVE_ENABLED and settings.APP_ENV.lower() != "test":
        keepalive_task = asyncio.create_task(_keepalive_loop())
        logger.info(
            "Keepalive task started (interval=%ss, target=%s/health)",
            settings.KEEPALIVE_INTERVAL_SECONDS,
            settings.APP_BASE_URL.rstrip("/"),
        )

    try:
        yield
    finally:
        if keepalive_task is not None:
            keepalive_task.cancel()
            await asyncio.gather(keepalive_task, return_exceptions=True)
        await redis_client.close()


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Modular institutional approval workflow platform API.",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"^https://([a-zA-Z0-9-]+\.)*(vercel\.app|onrender\.com)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception):
    logger.exception("Unhandled server error: %s", exc)
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred"},
    )


@app.get("/health", tags=["Health"])
async def health():
    return {"status": "ok", "app": settings.APP_NAME, "env": settings.APP_ENV}


prefix = settings.API_V1_PREFIX
app.include_router(auth_router, prefix=prefix)
app.include_router(users_router, prefix=prefix)
app.include_router(organizations_router, prefix=prefix)
app.include_router(approvals_router, prefix=prefix)
app.include_router(signatures_router, prefix=prefix)
app.include_router(notifications_router, prefix=prefix)
app.include_router(metrics_router, prefix=prefix)
