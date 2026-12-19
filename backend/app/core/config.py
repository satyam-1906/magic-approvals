from functools import lru_cache
from pathlib import Path
from typing import List

from pydantic import field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    APP_NAME: str = "Magic Approvals"
    APP_ENV: str = "development"
    APP_DEBUG: bool = True
    APP_BASE_URL: str = "https://magic-approvals.onrender.com"
    FRONTEND_URL: str = "https://www.magicapprovals.in"
    CORS_ORIGINS: str = "https://www.magicapprovals.in,https://magicapprovals.in,https://magic-approvals.onrender.com,http://localhost:5173,http://localhost:3000"

    API_V1_PREFIX: str = "/api/v1"
    LOG_LEVEL: str = "INFO"
    KEEPALIVE_ENABLED: bool = True
    KEEPALIVE_INTERVAL_SECONDS: int = 600

    # Security & JWT
    APP_SECRET_KEY: str = "dev-only-app-secret-change-in-production-32chars"
    ACCESS_TOKEN_SECRET: str = "dev-only-access-secret-change-in-production-32chars"
    REFRESH_TOKEN_SECRET: str = "dev-only-refresh-secret-change-in-production-32chars"
    ACCESS_TOKEN_EXPIRE_MINUTES: int = 15
    REFRESH_TOKEN_EXPIRE_DAYS: int = 30
    PASSWORD_HASH_ALGORITHM: str = "argon2"

    # Database
    DATABASE_URL: str = "sqlite+aiosqlite:///./magic_approvals_dev.db"
    DATABASE_SSL_MODE: str = "auto"

    # AWS S3
    AWS_REGION: str = "eu-north-1"
    AWS_ACCESS_KEY_ID: str = ""
    AWS_SECRET_ACCESS_KEY: str = ""
    AWS_S3_BUCKET_NAME: str = ""
    S3_PRESIGNED_URL_EXPIRY: int = 300
    MAX_UPLOAD_SIZE_MB: int = 25

    # Redis
    REDIS_HOST: str = ""
    REDIS_PORT: int = 6379
    REDIS_PASSWORD: str = ""
    REDIS_URL: str = ""
    CACHE_ENABLED: bool = True
    CACHE_DEFAULT_TTL: int = 300

    # Cloudinary
    CLOUDINARY_CLOUD_NAME: str = ""
    CLOUDINARY_API_KEY: str = ""
    CLOUDINARY_API_SECRET: str = ""

    # Resend
    RESEND_API_KEY: str = ""
    RESEND_FROM_EMAIL: str = "Magic Approvals <noreply@example.com>"

    # Gemini VLM Extraction (primary + secondary model rotation)
    GEMINI_API_KEY: str = ""
    GEMINI_VLM_MODELS: str = "gemini-3.8-flash-lite,gemini-3.5-flash-lite,gemini-3.1-flash-lite"

    # Web Google OAuth
    OAUTH_WEB_CLIENT_ID: str = ""
    OAUTH_WEB_CLIENT_SECRET: str = ""

    # Razorpay Subscriptions
    RAZORPAY_KEY_ID: str = ""
    RAZORPAY_KEY_SECRET: str = ""
    RAZORPAY_WEBHOOK_SECRET: str = ""
    RAZORPAY_MODE: str = "test"  # test | live
    RAZORPAY_LIVE_PURCHASES_ENABLED: bool = False
    RAZORPAY_PLAN_STARTER: str = ""
    RAZORPAY_PLAN_GROWTH: str = ""
    RAZORPAY_PLAN_INSTITUTION: str = ""
    RAZORPAY_PLAN_TEST: str = ""
    SUBSCRIPTION_GRACE_PERIOD_DAYS: int = 3

    # RSA Signatures & Encryption
    RSA_SIGNING_PRIVATE_KEY_PATH: str = "./keys/signing_private.pem"
    RSA_SIGNING_PUBLIC_KEY_PATH: str = "./keys/signing_public.pem"
    RSA_ENCRYPTION_PRIVATE_KEY_PATH: str = "./keys/encryption_private.pem"
    RSA_ENCRYPTION_PUBLIC_KEY_PATH: str = "./keys/encryption_public.pem"
    RSA_KEY_ENCRYPTION_SECRET: str = "dev-only-rsa-key-passphrase-change-in-prod"

    # Uploads & Rate Limiting
    ALLOWED_FILE_TYPES: str = "application/pdf,image/png,image/jpeg"
    RATE_LIMIT_ENABLED: bool = True
    RATE_LIMIT_PER_MINUTE: int = 60

    @property
    def cors_origins_list(self) -> List[str]:
        return [o.strip() for o in self.CORS_ORIGINS.split(",") if o.strip()]

    @property
    def allowed_file_types_list(self) -> List[str]:
        return [t.strip() for t in self.ALLOWED_FILE_TYPES.split(",") if t.strip()]

    @property
    def gemini_models_list(self) -> List[str]:
        return [m.strip() for m in self.GEMINI_VLM_MODELS.split(",") if m.strip()]

    @property
    def effective_redis_url(self) -> str:
        if self.REDIS_URL:
            return self.REDIS_URL
        if self.REDIS_HOST:
            auth = f"default:{self.REDIS_PASSWORD}@" if self.REDIS_PASSWORD else ""
            return f"redis://{auth}{self.REDIS_HOST}:{self.REDIS_PORT}/0"
        return ""

    @field_validator("API_V1_PREFIX")
    @classmethod
    def ensure_leading_slash(cls, v: str) -> str:
        return v if v.startswith("/") else f"/{v}"

    @field_validator("DATABASE_URL")
    @classmethod
    def normalize_database_url(cls, v: str) -> str:
        if v.startswith("postgres://"):
            return v.replace("postgres://", "postgresql+asyncpg://", 1)
        if v.startswith("postgresql://"):
            return v.replace("postgresql://", "postgresql+asyncpg://", 1)
        return v

    def ensure_key_dirs(self) -> None:
        for p in [
            self.RSA_SIGNING_PRIVATE_KEY_PATH,
            self.RSA_SIGNING_PUBLIC_KEY_PATH,
            self.RSA_ENCRYPTION_PRIVATE_KEY_PATH,
            self.RSA_ENCRYPTION_PUBLIC_KEY_PATH,
        ]:
            Path(p).parent.mkdir(parents=True, exist_ok=True)


@lru_cache
def get_settings() -> Settings:
    return Settings()
