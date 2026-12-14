import logging
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.core.config import get_settings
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


@asynccontextmanager
async def lifespan(_app: FastAPI):
    settings.ensure_key_dirs()
    get_signing_keys()
    get_encryption_keys()
    await redis_client.connect()
    yield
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
