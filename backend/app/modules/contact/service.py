import hashlib
import logging
import time
from collections import defaultdict
from typing import Dict, List

from fastapi import HTTPException, status
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.redis import redis_client
from app.integrations.resend.service import dispatch_outbox_item, enqueue_email
from app.modules.contact.models import ContactInquiry
from app.modules.contact.schemas import ContactSubmissionRequest

logger = logging.getLogger(__name__)

# In-memory fallback rate limiter if Redis is unavailable (ip_hash -> timestamps)
_MEM_RATE_LIMIT: Dict[str, List[float]] = defaultdict(list)
_WINDOW_SECONDS = 900  # 15 minutes
_MAX_SUBMISSIONS_PER_WINDOW = 5


def _hash_ip(client_ip: str) -> str:
    return hashlib.sha256((client_ip or "unknown").encode("utf-8")).hexdigest()[:32]


async def _enforce_contact_rate_limit(ip_hash: str) -> None:
    redis_key = f"contact_rl:{ip_hash}"
    try:
        client = getattr(redis_client, "client", None)
        if client is not None:
            count = await client.incr(redis_key)
            if count == 1:
                await client.expire(redis_key, _WINDOW_SECONDS)
            if count > _MAX_SUBMISSIONS_PER_WINDOW:
                raise HTTPException(
                    status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                    detail="Too many contact inquiries submitted recently. Please try again in a few minutes.",
                )
            return
    except HTTPException:
        raise
    except Exception as exc:
        logger.debug("Redis contact rate-limit fallback: %s", exc)

    now = time.time()
    recent = [t for t in _MEM_RATE_LIMIT[ip_hash] if now - t < _WINDOW_SECONDS]
    if len(recent) >= _MAX_SUBMISSIONS_PER_WINDOW:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many contact inquiries submitted recently. Please try again in a few minutes.",
        )
    recent.append(now)
    _MEM_RATE_LIMIT[ip_hash] = recent


async def submit_contact_inquiry(
    db: AsyncSession,
    payload: ContactSubmissionRequest,
    client_ip: str,
) -> ContactInquiry:
    if payload.website.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid form submission.",
        )

    ip_hash = _hash_ip(client_ip)
    await _enforce_contact_rate_limit(ip_hash)

    inquiry = ContactInquiry(
        full_name=payload.full_name.strip(),
        work_email=str(payload.work_email).strip().lower(),
        organization_name=payload.organization_name.strip(),
        organization_type=payload.organization_type.strip(),
        subject_category=payload.subject_category.strip(),
        message=payload.message.strip(),
        ip_hash=ip_hash,
        status="received",
    )
    db.add(inquiry)
    await db.flush()

    outbox_item = await enqueue_email(
        db=db,
        recipient_email="support@magicapprovals.in",
        template_name="contact_inquiry",
        subject=f"[Contact] {inquiry.subject_category} — {inquiry.organization_name}",
        payload={
            "title": f"New Inquiry from {inquiry.full_name}",
            "body": (
                f"Organization: {inquiry.organization_name} ({inquiry.organization_type}) | "
                f"Reply-to: {inquiry.work_email} | Category: {inquiry.subject_category}\n\n"
                f"{inquiry.message}"
            ),
            "action_label": "Reply via Email",
            "action_url": f"mailto:{inquiry.work_email}",
        },
    )
    await db.flush()
    await dispatch_outbox_item(db, outbox_item)

    return inquiry
