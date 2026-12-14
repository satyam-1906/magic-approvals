import json
import logging
from typing import Any, Optional

import redis.asyncio as aioredis

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class RedisClient:
    """Optional Redis cache & rate-limit wrapper with graceful fallback."""

    def __init__(self) -> None:
        self._client: Optional[aioredis.Redis] = None
        self._disabled: bool = False

    async def connect(self) -> None:
        settings = get_settings()
        url = settings.effective_redis_url
        if not settings.CACHE_ENABLED or not url:
            self._disabled = True
            return
        try:
            self._client = aioredis.from_url(
                url,
                encoding="utf-8",
                decode_responses=True,
                socket_connect_timeout=3,
                socket_timeout=3,
            )
            await self._client.ping()
            logger.info("Connected to Redis")
        except Exception as exc:
            logger.warning("Redis unavailable; falling back to no-cache mode: %s", exc)
            self._client = None

    async def close(self) -> None:
        if self._client is not None:
            try:
                await self._client.aclose()
            except Exception:
                pass
            self._client = None

    async def get_json(self, key: str) -> Optional[Any]:
        if self._disabled or self._client is None:
            return None
        try:
            raw = await self._client.get(key)
            return json.loads(raw) if raw else None
        except Exception:
            return None

    async def set_json(self, key: str, value: Any, ttl: Optional[int] = None) -> None:
        if self._disabled or self._client is None:
            return
        settings = get_settings()
        try:
            await self._client.set(
                key, json.dumps(value), ex=ttl or settings.CACHE_DEFAULT_TTL
            )
        except Exception:
            pass

    async def delete(self, *keys: str) -> None:
        if self._disabled or self._client is None or not keys:
            return
        try:
            await self._client.delete(*keys)
        except Exception:
            pass

    async def check_rate_limit(self, bucket: str, limit: int, window_sec: int = 60) -> bool:
        """Returns True if request is allowed, False if rate-limited. Fails open if Redis is down."""
        if self._disabled or self._client is None:
            return True
        try:
            count = await self._client.incr(bucket)
            if count == 1:
                await self._client.expire(bucket, window_sec)
            return count <= limit
        except Exception:
            return True


redis_client = RedisClient()
