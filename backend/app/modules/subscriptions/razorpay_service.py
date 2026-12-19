import hashlib
import hmac
import logging
from typing import Any, Dict, Optional

import razorpay
from fastapi import HTTPException, status

from app.core.config import get_settings
from app.modules.subscriptions.entitlements import TIERS

logger = logging.getLogger(__name__)


def _get_client() -> razorpay.Client:
    s = get_settings()
    if not s.RAZORPAY_KEY_ID or not s.RAZORPAY_KEY_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Razorpay billing is not configured on this server yet.",
        )
    return razorpay.Client(auth=(s.RAZORPAY_KEY_ID, s.RAZORPAY_KEY_SECRET))


def validate_tier_for_purchase(tier_id: str) -> str:
    s = get_settings()
    mode = (s.RAZORPAY_MODE or "test").strip().lower()
    if tier_id not in TIERS or tier_id == "free":
        raise HTTPException(status_code=400, detail="Invalid or non-billable subscription tier.")

    if tier_id == "test" and mode != "test":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="The Test tier is only available in Razorpay Test Mode.",
        )

    if mode == "live" and not s.RAZORPAY_LIVE_PURCHASES_ENABLED:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Live Mode subscriptions are not enabled yet.",
        )

    plan_map = {
        "starter": s.RAZORPAY_PLAN_STARTER,
        "growth": s.RAZORPAY_PLAN_GROWTH,
        "institution": s.RAZORPAY_PLAN_INSTITUTION,
        "test": s.RAZORPAY_PLAN_TEST,
    }
    plan_id = (plan_map.get(tier_id) or "").strip()
    if not plan_id:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail=f"Razorpay Plan ID is not configured for the '{tier_id}' tier.",
        )
    return plan_id


def create_razorpay_subscription(
    plan_id: str,
    notes: Optional[Dict[str, str]] = None,
    total_count: int = 120,
) -> Dict[str, Any]:
    client = _get_client()
    try:
        return client.subscription.create(
            {
                "plan_id": plan_id,
                "total_count": total_count,
                "customer_notify": 1,
                "notes": notes or {},
            }
        )
    except Exception as exc:
        logger.exception("Razorpay subscription creation failed: %s", exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to initialize Razorpay subscription. Please try again.",
        )


def fetch_razorpay_subscription(subscription_id: str) -> Dict[str, Any]:
    client = _get_client()
    try:
        return client.subscription.fetch(subscription_id)
    except Exception as exc:
        logger.exception("Razorpay subscription fetch failed for %s: %s", subscription_id, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to verify subscription status with Razorpay.",
        )


def fetch_razorpay_payment(payment_id: str) -> Optional[Dict[str, Any]]:
    client = _get_client()
    try:
        return client.payment.fetch(payment_id)
    except Exception as exc:
        logger.warning("Razorpay payment fetch failed for %s: %s", payment_id, exc)
        return None


def update_razorpay_subscription_plan(
    subscription_id: str,
    new_plan_id: str,
    schedule_change_at: str = "cycle_end",
) -> Dict[str, Any]:
    client = _get_client()
    try:
        return client.subscription.update(
            subscription_id,
            {
                "plan_id": new_plan_id,
                "schedule_change_at": schedule_change_at,
            },
        )
    except Exception as exc:
        logger.exception("Razorpay subscription update failed for %s: %s", subscription_id, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to update subscription plan on Razorpay.",
        )


def cancel_razorpay_subscription(
    subscription_id: str,
    cancel_at_cycle_end: bool = True,
) -> Dict[str, Any]:
    client = _get_client()
    try:
        return client.subscription.cancel(
            subscription_id,
            {"cancel_at_cycle_end": 1 if cancel_at_cycle_end else 0},
        )
    except Exception as exc:
        logger.exception("Razorpay subscription cancel failed for %s: %s", subscription_id, exc)
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail="Unable to cancel subscription on Razorpay.",
        )


def verify_checkout_signature(
    payment_id: str,
    subscription_id: str,
    signature: str,
) -> bool:
    s = get_settings()
    if not s.RAZORPAY_KEY_SECRET:
        return False
    msg = f"{payment_id}|{subscription_id}".encode("utf-8")
    expected = hmac.new(
        s.RAZORPAY_KEY_SECRET.encode("utf-8"),
        msg,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def verify_webhook_signature(raw_body: bytes, signature: str) -> bool:
    s = get_settings()
    if not s.RAZORPAY_WEBHOOK_SECRET or not signature:
        return False
    expected = hmac.new(
        s.RAZORPAY_WEBHOOK_SECRET.encode("utf-8"),
        raw_body,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature)


def create_razorpay_plan(tier_id: str) -> Dict[str, Any]:
    s = get_settings()
    mode = (s.RAZORPAY_MODE or "test").strip().lower()
    if tier_id not in TIERS or tier_id == "free":
        raise ValueError(f"Unsupported billable tier: {tier_id}")
    if tier_id == "test" and mode != "test":
        raise ValueError("Test plan can only be created when RAZORPAY_MODE=test")
    tier = TIERS[tier_id]
    client = _get_client()
    return client.plan.create(
        {
            "period": "monthly",
            "interval": 1,
            "item": {
                "name": f"Magic Approvals — {tier.display_name}",
                "amount": tier.amount_paise,
                "currency": "INR",
                "description": f"{tier.display_name} monthly institutional subscription",
            },
            "notes": {"tier_id": tier.tier_id, "mode": mode},
        }
    )
