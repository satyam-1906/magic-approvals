import asyncio
import logging
import os
import re
import sys
from contextlib import asynccontextmanager

import httpx

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
from app.core.db_init import init_db_tables
from app.core.redis import redis_client
from app.core.security import get_encryption_keys, get_signing_keys
from app.modules.approvals.routes import router as approvals_router
from app.modules.auth.routes import router as auth_router
from app.modules.contact.routes import router as contact_router
from app.modules.metrics.routes import router as metrics_router
from app.modules.notifications.routes import router as notifications_router
from app.modules.organizations.routes import router as organizations_router
from app.modules.signatures.routes import router as signatures_router
from app.modules.subscriptions.routes import router as subscriptions_router
from app.modules.users.deletion_service import (
    account_deletion_worker_loop,
    purge_expired_legal_retention_records,
)
from app.modules.users.routes import router as users_router

settings = get_settings()
logging.basicConfig(level=getattr(logging, settings.LOG_LEVEL.upper(), logging.INFO))
logger = logging.getLogger(__name__)


def _resolve_keepalive_url() -> str:
    base = settings.APP_BASE_URL.rstrip("/")
    render_url = os.getenv("RENDER_EXTERNAL_URL", "").strip().rstrip("/")
    if render_url and base.startswith("http://localhost"):
        base = render_url
    return f"{base}/health"


async def _keepalive_loop() -> None:
    """Pings /health once shortly after startup, then every 10 minutes."""
    url = _resolve_keepalive_url()
    interval = max(60, settings.KEEPALIVE_INTERVAL_SECONDS)
    async with httpx.AsyncClient(timeout=15.0, follow_redirects=True) as client:
        # Short initial delay so uvicorn has bound its socket before the startup ping
        await asyncio.sleep(5)
        while True:
            try:
                resp = await client.get(url)
                logger.info("Keepalive ping %s -> %s", url, resp.status_code)
            except asyncio.CancelledError:
                raise
            except Exception as exc:
                logger.warning("Keepalive ping failed for %s: %s", url, exc)
            await asyncio.sleep(interval)


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.ensure_key_dirs()
    get_signing_keys()
    get_encryption_keys()
    if settings.APP_ENV.lower() != "test":
        await init_db_tables()
        await purge_expired_legal_retention_records()
    await redis_client.connect()

    keepalive_task = None
    if settings.KEEPALIVE_ENABLED and settings.APP_ENV.lower() != "test":
        keepalive_task = asyncio.create_task(_keepalive_loop())
        logger.info(
            "Keepalive task started (interval=%ss, target=%s)",
            settings.KEEPALIVE_INTERVAL_SECONDS,
            _resolve_keepalive_url(),
        )

    deletion_worker_task = None
    if settings.APP_ENV.lower() != "test":
        deletion_worker_task = asyncio.create_task(account_deletion_worker_loop())

    try:
        yield
    finally:
        if keepalive_task is not None:
            keepalive_task.cancel()
            await asyncio.gather(keepalive_task, return_exceptions=True)
        if deletion_worker_task is not None:
            deletion_worker_task.cancel()
            await asyncio.gather(deletion_worker_task, return_exceptions=True)
        await redis_client.close()


app = FastAPI(
    title=settings.APP_NAME,
    version="1.0.0",
    description="Modular institutional approval workflow platform API.",
    docs_url="/docs",
    redoc_url="/redoc",
    lifespan=lifespan,
)

app.add_middleware(GZipMiddleware, minimum_size=500)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_origin_regex=r"^https://([a-zA-Z0-9-]+\.)*(vercel\.app|onrender\.com|magicapprovals\.in)$",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


_CORS_ORIGIN_REGEX = re.compile(
    r"^https://([a-zA-Z0-9-]+\.)*(vercel\.app|onrender\.com|magicapprovals\.in)$"
)


@app.exception_handler(Exception)
async def unhandled_exception_handler(request: Request, exc: Exception):
    logger.exception("Unhandled server error: %s", exc)
    headers = {}
    origin = request.headers.get("origin", "")
    if origin and (
        origin in settings.cors_origins_list or _CORS_ORIGIN_REGEX.match(origin)
    ):
        headers["Access-Control-Allow-Origin"] = origin
        headers["Access-Control-Allow-Credentials"] = "true"
        headers["Vary"] = "Origin"
    return JSONResponse(
        status_code=500,
        content={"detail": "An internal server error occurred"},
        headers=headers,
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
app.include_router(subscriptions_router, prefix=prefix)
app.include_router(contact_router, prefix=prefix)
