import hashlib
import json
import logging
from datetime import datetime, timedelta, timezone
from typing import Any, Dict, Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.modules.subscriptions import razorpay_service as rzp
from app.modules.subscriptions.entitlements import TIERS
from app.modules.subscriptions.models import (
    SubscriptionPayment,
    SubscriptionWebhookEvent,
    UserSubscription,
)
from app.modules.subscriptions.service import (
    _deactivate_older_active_subscriptions,
    notify_subscription_owner,
)

logger = logging.getLogger(__name__)

# Prevent out-of-order stale events from regressing an active/completed subscription
STATUS_RANK = {
    "created": 1,
    "authenticated": 2,
    "active": 3,
    "pending": 4,
    "halted": 5,
    "paused": 5,
    "cancelled": 6,
    "completed": 7,
    "expired": 7,
}


def _from_unix(ts: Optional[int]) -> Optional[datetime]:
    if not ts:
        return None
    return datetime.fromtimestamp(int(ts), tz=timezone.utc)


def _tier_from_plan_id(plan_id: Optional[str]) -> Optional[str]:
    if not plan_id:
        return None
    s = get_settings()
    mapping = {
        s.RAZORPAY_PLAN_STARTER: "starter",
        s.RAZORPAY_PLAN_GROWTH: "growth",
        s.RAZORPAY_PLAN_INSTITUTION: "institution",
        s.RAZORPAY_PLAN_TEST: "test",
    }
    return mapping.get(plan_id)


async def process_razorpay_webhook(
    raw_body: bytes,
    signature: str,
    header_event_id: Optional[str],
    db: AsyncSession,
) -> Dict[str, str]:
    if not rzp.verify_webhook_signature(raw_body, signature):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Razorpay webhook signature.",
        )

    try:
        payload: Dict[str, Any] = json.loads(raw_body.decode("utf-8"))
    except Exception:
        raise HTTPException(status_code=400, detail="Malformed webhook JSON payload.")

    event_type = str(payload.get("event") or "unknown")
    event_id = (
        header_event_id
        or str(payload.get("event_id") or "")
        or hashlib.sha256(raw_body).hexdigest()
    )

    existing = (
        await db.execute(
            select(SubscriptionWebhookEvent).where(
                SubscriptionWebhookEvent.razorpay_event_id == event_id
            )
        )
    ).scalar_one_or_none()
    if existing is not None and existing.processed:
        return {"status": "duplicate", "event_id": event_id}

    if existing is None:
        event_row = SubscriptionWebhookEvent(
            razorpay_event_id=event_id,
            event_type=event_type,
            payload=payload,
            processed=False,
        )
        db.add(event_row)
        await db.flush()
    else:
        event_row = existing

    try:
        await _apply_webhook_event(event_type, payload, db)
        event_row.processed = True
        event_row.processed_at = datetime.now(timezone.utc)
        event_row.processing_error = None
        await db.commit()
        return {"status": "processed", "event_id": event_id}
    except Exception as exc:
        logger.exception("Webhook processing error for event %s (%s): %s", event_id, event_type, exc)
        await db.rollback()
        # Persist error record safely in a fresh transaction
        err_row = (
            await db.execute(
                select(SubscriptionWebhookEvent).where(
                    SubscriptionWebhookEvent.razorpay_event_id == event_id
                )
            )
        ).scalar_one_or_none()
        if err_row is not None:
            err_row.processing_error = str(exc)[:500]
            await db.commit()
        raise HTTPException(status_code=500, detail="Webhook processing error.")


async def _apply_webhook_event(
    event_type: str, payload: Dict[str, Any], db: AsyncSession
) -> None:
    s = get_settings()
    sub_entity = ((payload.get("payload") or {}).get("subscription") or {}).get("entity") or {}
    pay_entity = ((payload.get("payload") or {}).get("payment") or {}).get("entity") or {}

    rzp_sub_id = sub_entity.get("id") or pay_entity.get("subscription_id")
    if not rzp_sub_id:
        return

    sub = (
        await db.execute(
            select(UserSubscription).where(
                UserSubscription.razorpay_subscription_id == rzp_sub_id
            )
        )
    ).scalar_one_or_none()
    if sub is None:
        logger.info("Ignoring webhook for unknown subscription %s", rzp_sub_id)
        return

    now = datetime.now(timezone.utc)

    # Sync billing cycle timestamps when provided
    if sub_entity:
        if sub_entity.get("current_start"):
            sub.current_period_start = _from_unix(sub_entity.get("current_start"))
        if sub_entity.get("current_end"):
            sub.current_period_end = _from_unix(sub_entity.get("current_end"))
        if sub_entity.get("charge_at"):
            sub.next_billing_at = _from_unix(sub_entity.get("charge_at"))
        plan_tier = _tier_from_plan_id(sub_entity.get("plan_id"))
        if plan_tier and plan_tier in TIERS and sub.tier_id != plan_tier and event_type in {
            "subscription.updated",
            "subscription.charged",
            "subscription.activated",
        }:
            sub.tier_id = plan_tier
            sub.amount_paise = TIERS[plan_tier].amount_paise
            sub.razorpay_plan_id = sub_entity.get("plan_id")
            sub.scheduled_tier_id = None

    tier_name = TIERS.get(sub.tier_id, TIERS["free"]).display_name

    if event_type == "subscription.authenticated":
        if STATUS_RANK.get(sub.status, 0) < STATUS_RANK["authenticated"]:
            sub.status = "authenticated"
            await notify_subscription_owner(
                db, sub.user_id, "Payment Mandate Authenticated", f"Your payment mandate for {tier_name} was authorized."
            )

    elif event_type == "subscription.activated":
        sub.status = "active"
        sub.activated_at = sub.activated_at or now
        sub.grace_until = None
        await _deactivate_older_active_subscriptions(db, sub.user_id, sub.id)
        await notify_subscription_owner(
            db, sub.user_id, "Subscription Activated", f"Your {tier_name} subscription is now active."
        )

    elif event_type == "subscription.charged":
        sub.status = "active"
        sub.activated_at = sub.activated_at or now
        sub.grace_until = None
        await _deactivate_older_active_subscriptions(db, sub.user_id, sub.id)
        pay_id = pay_entity.get("id")
        if pay_id:
            existing_pay = (
                await db.execute(
                    select(SubscriptionPayment).where(
                        SubscriptionPayment.razorpay_payment_id == pay_id
                    )
                )
            ).scalar_one_or_none()
            if existing_pay is None:
                method = pay_entity.get("method")
                if method:
                    sub.payment_method = method
                db.add(
                    SubscriptionPayment(
                        user_id=sub.user_id,
                        subscription_id=sub.id,
                        razorpay_payment_id=pay_id,
                        razorpay_invoice_id=pay_entity.get("invoice_id"),
                        amount_paise=int(pay_entity.get("amount", sub.amount_paise)),
                        currency=str(pay_entity.get("currency", "INR")),
                        status=str(pay_entity.get("status", "captured")),
                        payment_method=method,
                        paid_at=_from_unix(pay_entity.get("created_at")) or now,
                    )
                )
        await notify_subscription_owner(
            db, sub.user_id, "Subscription Payment Succeeded", f"Payment succeeded for your {tier_name} plan."
        )

    elif event_type in {"subscription.pending", "payment.failed"}:
        sub.status = "pending"
        if sub.grace_until is None:
            sub.grace_until = now + timedelta(days=max(1, s.SUBSCRIPTION_GRACE_PERIOD_DAYS))
        if pay_entity.get("id"):
            pay_id = pay_entity["id"]
            existing_pay = (
                await db.execute(
                    select(SubscriptionPayment).where(
                        SubscriptionPayment.razorpay_payment_id == pay_id
                    )
                )
            ).scalar_one_or_none()
            if existing_pay is None:
                db.add(
                    SubscriptionPayment(
                        user_id=sub.user_id,
                        subscription_id=sub.id,
                        razorpay_payment_id=pay_id,
                        razorpay_invoice_id=pay_entity.get("invoice_id"),
                        amount_paise=int(pay_entity.get("amount", sub.amount_paise)),
                        currency=str(pay_entity.get("currency", "INR")),
                        status="failed",
                        payment_method=pay_entity.get("method"),
                    )
                )
        await notify_subscription_owner(
            db,
            sub.user_id,
            "Subscription Payment Pending / Failed",
            f"A payment issue occurred for your {tier_name} subscription. Grace access continues until {sub.grace_until.strftime('%d %b %Y')}.",
        )

    elif event_type == "subscription.halted":
        sub.status = "halted"
        if sub.grace_until is None:
            sub.grace_until = now + timedelta(days=max(1, s.SUBSCRIPTION_GRACE_PERIOD_DAYS))
        await notify_subscription_owner(
            db,
            sub.user_id,
            "Subscription Halted",
            f"Your {tier_name} subscription was halted due to repeated payment failures. Please update your payment method.",
        )

    elif event_type == "subscription.cancelled":
        sub.status = "cancelled"
        sub.cancelled_at = sub.cancelled_at or now
        await notify_subscription_owner(
            db,
            sub.user_id,
            "Subscription Cancelled",
            f"Your {tier_name} subscription has been cancelled.",
        )

    elif event_type == "subscription.paused":
        sub.status = "paused"
        await notify_subscription_owner(
            db, sub.user_id, "Subscription Paused", f"Your {tier_name} subscription is paused."
        )

    elif event_type == "subscription.resumed":
        sub.status = "active"
        sub.grace_until = None
        await notify_subscription_owner(
            db, sub.user_id, "Subscription Resumed", f"Your {tier_name} subscription has resumed."
        )

    elif event_type == "subscription.completed":
        sub.status = "completed"
        await notify_subscription_owner(
            db, sub.user_id, "Subscription Completed", f"Your {tier_name} subscription billing cycle has completed."
        )
