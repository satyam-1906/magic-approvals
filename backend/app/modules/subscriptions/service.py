import logging
from datetime import datetime, timezone
from typing import List, Optional
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.modules.notifications.models import Notification, NotificationOutbox
from app.modules.notifications.push_service import send_expo_push_notification
from app.modules.organizations.models import (
    ApprovalCategory,
    Invitation,
    Organization,
    OrganizationMembership,
)
from app.modules.subscriptions import razorpay_service as rzp
from app.modules.subscriptions.entitlements import (
    TIERS,
    get_effective_subscription,
    get_org_effective_tier,
    get_user_entitlements,
    is_subscription_entitled,
    ist_year_month,
)
from app.modules.subscriptions.models import (
    SubscriptionPayment,
    SubscriptionUsage,
    UserSubscription,
)
from app.modules.subscriptions.schemas import (
    AccountUsageOut,
    CancelSubscriptionRequest,
    ChangePlanRequest,
    CheckoutResponse,
    InvoiceOut,
    OrgUsageOut,
    PaymentOut,
    PlanOut,
    SubscriptionOut,
    VerifyCheckoutRequest,
)
from app.modules.users.models import User

logger = logging.getLogger(__name__)


def _from_unix(ts: Optional[int]) -> Optional[datetime]:
    if not ts:
        return None
    return datetime.fromtimestamp(int(ts), tz=timezone.utc)


async def notify_subscription_owner(
    db: AsyncSession,
    user_id: uuid.UUID,
    title: str,
    body: str,
) -> None:
    user = (await db.execute(select(User).where(User.id == user_id))).scalar_one_or_none()
    if user is None or user.is_deleted or not user.is_active:
        return

    db.add(
        Notification(
            user_id=user.id,
            title=title,
            body=body,
            link="/settings/billing",
        )
    )
    db.add(
        NotificationOutbox(
            recipient_email=user.email,
            template_name="subscription_update",
            subject=title,
            payload_json={"title": title, "body": body},
            status="pending",
        )
    )
    await db.flush()
    try:
        await send_expo_push_notification(
            db,
            [user.id],
            "approval_changes",
            title,
            body,
            {"screen": "billing"},
        )
    except Exception as exc:
        logger.warning("Push notification failed for subscription event: %s", exc)


def list_available_plans() -> List[PlanOut]:
    s = get_settings()
    mode = (s.RAZORPAY_MODE or "test").strip().lower()
    plans: List[PlanOut] = []
    for t in TIERS.values():
        if t.test_mode_only and mode != "test":
            continue
        plans.append(
            PlanOut(
                tier_id=t.tier_id,
                display_name=t.display_name,
                price_inr=t.price_inr,
                amount_paise=t.amount_paise,
                currency="INR",
                billing_interval="monthly",
                organizations_limit=t.organizations_limit,
                members_per_org_limit=t.members_per_org_limit,
                workflows_per_org_limit=t.workflows_per_org_limit,
                monthly_approvals_per_org_limit=t.monthly_approvals_per_org_limit,
                recommended=t.recommended,
                test_mode_only=t.test_mode_only,
            )
        )
    return plans


async def get_current_subscription_view(user: User, db: AsyncSession) -> SubscriptionOut:
    s = get_settings()
    sub, tier = await get_effective_subscription(user.id, db)
    if sub is None:
        return SubscriptionOut(
            tier_id="free",
            display_name="Free",
            status="active",
            amount_paise=0,
            price_inr=0,
            is_entitled=True,
            razorpay_mode=s.RAZORPAY_MODE,
            live_purchases_enabled=s.RAZORPAY_LIVE_PURCHASES_ENABLED,
        )

    effective_tier = tier
    entitled = is_subscription_entitled(sub)
    return SubscriptionOut(
        id=sub.id,
        tier_id=effective_tier.tier_id,
        display_name=effective_tier.display_name,
        status=sub.status if entitled or sub.tier_id == "free" else "expired",
        billing_interval=sub.billing_interval,
        amount_paise=effective_tier.amount_paise,
        price_inr=effective_tier.price_inr,
        currency=sub.currency,
        razorpay_subscription_id=sub.razorpay_subscription_id,
        current_period_start=sub.current_period_start,
        current_period_end=sub.current_period_end,
        next_billing_at=sub.next_billing_at,
        activated_at=sub.activated_at,
        cancelled_at=sub.cancelled_at,
        cancel_at_cycle_end=sub.cancel_at_cycle_end,
        scheduled_tier_id=sub.scheduled_tier_id,
        grace_until=sub.grace_until,
        payment_method=sub.payment_method,
        is_entitled=entitled,
        razorpay_mode=s.RAZORPAY_MODE,
        live_purchases_enabled=s.RAZORPAY_LIVE_PURCHASES_ENABLED,
    )


async def get_account_usage_view(user: User, db: AsyncSession) -> AccountUsageOut:
    tier = await get_user_entitlements(user.id, db)
    year, month = ist_year_month()

    owned_count = int(
        (
            await db.execute(
                select(func.count(Organization.id)).where(Organization.created_by == user.id)
            )
        ).scalar()
        or 0
    )

    orgs = list(
        (
            await db.execute(
                select(Organization)
                .join(
                    OrganizationMembership,
                    OrganizationMembership.organization_id == Organization.id,
                )
                .where(
                    OrganizationMembership.user_id == user.id,
                    OrganizationMembership.status == "Active",
                )
                .order_by(Organization.name.asc())
            )
        )
        .scalars()
        .all()
    )

    org_usages: List[OrgUsageOut] = []
    for org in orgs:
        owner_tier = await get_org_effective_tier(org.id, db)
        active_members = int(
            (
                await db.execute(
                    select(func.count(OrganizationMembership.id)).where(
                        OrganizationMembership.organization_id == org.id,
                        OrganizationMembership.status == "Active",
                    )
                )
            ).scalar()
            or 0
        )
        pending_invites = int(
            (
                await db.execute(
                    select(func.count(Invitation.id)).where(
                        Invitation.organization_id == org.id,
                        Invitation.status == "pending",
                    )
                )
            ).scalar()
            or 0
        )
        workflows_used = int(
            (
                await db.execute(
                    select(func.count(ApprovalCategory.id)).where(
                        ApprovalCategory.organization_id == org.id
                    )
                )
            ).scalar()
            or 0
        )
        usage_row = (
            await db.execute(
                select(SubscriptionUsage).where(
                    SubscriptionUsage.organization_id == org.id,
                    SubscriptionUsage.period_year == year,
                    SubscriptionUsage.period_month == month,
                )
            )
        ).scalar_one_or_none()
        monthly_used = usage_row.approval_requests_used if usage_row else 0

        org_usages.append(
            OrgUsageOut(
                organization_id=org.id,
                organization_name=org.name,
                short_code=org.short_code,
                is_owner=(org.created_by == user.id),
                owner_tier_id=owner_tier.tier_id,
                owner_tier_name=owner_tier.display_name,
                members_used=active_members + pending_invites,
                members_limit=owner_tier.members_per_org_limit,
                workflows_used=workflows_used,
                workflows_limit=owner_tier.workflows_per_org_limit,
                monthly_approvals_used=monthly_used,
                monthly_approvals_limit=owner_tier.monthly_approvals_per_org_limit,
                period_year=year,
                period_month=month,
            )
        )

    return AccountUsageOut(
        tier_id=tier.tier_id,
        display_name=tier.display_name,
        organizations_owned=owned_count,
        organizations_limit=tier.organizations_limit,
        organizations=org_usages,
    )


async def initiate_checkout(user: User, tier_id: str, db: AsyncSession) -> CheckoutResponse:
    s = get_settings()
    plan_id = rzp.validate_tier_for_purchase(tier_id)
    tier = TIERS[tier_id]

    rzp_sub = rzp.create_razorpay_subscription(
        plan_id=plan_id,
        notes={
            "user_id": str(user.id),
            "tier_id": tier.tier_id,
            "email": user.email,
        },
    )
    rzp_sub_id = rzp_sub.get("id")
    if not rzp_sub_id:
        raise HTTPException(status_code=502, detail="Razorpay did not return a subscription ID.")

    sub = UserSubscription(
        user_id=user.id,
        tier_id=tier.tier_id,
        status=rzp_sub.get("status", "created"),
        billing_interval="monthly",
        amount_paise=tier.amount_paise,
        currency="INR",
        razorpay_plan_id=plan_id,
        razorpay_subscription_id=rzp_sub_id,
        short_url=rzp_sub.get("short_url"),
    )
    db.add(sub)
    await notify_subscription_owner(
        db,
        user.id,
        "Subscription Checkout Initiated",
        f"Your {tier.display_name} (₹{tier.price_inr}/month) subscription checkout was initiated.",
    )
    await db.commit()
    await db.refresh(sub)

    return CheckoutResponse(
        subscription_id=sub.id,
        razorpay_subscription_id=rzp_sub_id,
        razorpay_key_id=s.RAZORPAY_KEY_ID,
        tier_id=tier.tier_id,
        display_name=tier.display_name,
        amount_paise=tier.amount_paise,
        currency="INR",
        prefill_name=user.full_name,
        prefill_email=user.email,
        mode=s.RAZORPAY_MODE,
    )


async def _deactivate_older_active_subscriptions(
    db: AsyncSession, user_id: uuid.UUID, keep_sub_id: uuid.UUID
) -> None:
    older = list(
        (
            await db.execute(
                select(UserSubscription).where(
                    UserSubscription.user_id == user_id,
                    UserSubscription.id != keep_sub_id,
                    UserSubscription.status == "active",
                )
            )
        )
        .scalars()
        .all()
    )
    now = datetime.now(timezone.utc)
    for old in older:
        if old.razorpay_subscription_id:
            try:
                rzp.cancel_razorpay_subscription(old.razorpay_subscription_id, cancel_at_cycle_end=False)
            except Exception as exc:
                logger.warning("Failed to cancel prior Razorpay sub %s: %s", old.razorpay_subscription_id, exc)
        old.status = "cancelled"
        old.cancelled_at = now


async def verify_checkout(
    user: User, payload: VerifyCheckoutRequest, db: AsyncSession
) -> SubscriptionOut:
    if not rzp.verify_checkout_signature(
        payload.razorpay_payment_id,
        payload.razorpay_subscription_id,
        payload.razorpay_signature,
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid Razorpay checkout signature.",
        )

    sub = (
        await db.execute(
            select(UserSubscription).where(
                UserSubscription.razorpay_subscription_id == payload.razorpay_subscription_id,
                UserSubscription.user_id == user.id,
            )
        )
    ).scalar_one_or_none()
    if sub is None:
        raise HTTPException(status_code=404, detail="Subscription not found for this account.")

    # Verify authoritative subscription state directly with Razorpay
    gw_sub = rzp.fetch_razorpay_subscription(payload.razorpay_subscription_id)
    gw_status = (gw_sub.get("status") or sub.status).lower()
    sub.status = gw_status
    sub.current_period_start = _from_unix(gw_sub.get("current_start")) or sub.current_period_start
    sub.current_period_end = _from_unix(gw_sub.get("current_end")) or sub.current_period_end
    sub.next_billing_at = _from_unix(gw_sub.get("charge_at")) or sub.next_billing_at

    if gw_status == "active":
        sub.activated_at = sub.activated_at or datetime.now(timezone.utc)
        sub.grace_until = None
        await _deactivate_older_active_subscriptions(db, user.id, sub.id)

    # Fetch and record payment details idempotently
    gw_payment = rzp.fetch_razorpay_payment(payload.razorpay_payment_id)
    existing_pay = (
        await db.execute(
            select(SubscriptionPayment).where(
                SubscriptionPayment.razorpay_payment_id == payload.razorpay_payment_id
            )
        )
    ).scalar_one_or_none()
    if existing_pay is None:
        method = gw_payment.get("method") if gw_payment else None
        pay_status = (gw_payment.get("status") if gw_payment else "authorized") or "authorized"
        if method:
            sub.payment_method = method
        db.add(
            SubscriptionPayment(
                user_id=user.id,
                subscription_id=sub.id,
                razorpay_payment_id=payload.razorpay_payment_id,
                razorpay_invoice_id=gw_payment.get("invoice_id") if gw_payment else None,
                amount_paise=int(gw_payment.get("amount", sub.amount_paise)) if gw_payment else sub.amount_paise,
                currency=sub.currency,
                status=pay_status,
                payment_method=method,
                paid_at=datetime.now(timezone.utc) if pay_status == "captured" else None,
            )
        )

    await notify_subscription_owner(
        db,
        user.id,
        "Subscription Mandate Verified",
        f"Your {TIERS[sub.tier_id].display_name} subscription verification completed (status: {gw_status}).",
    )
    await db.commit()
    return await get_current_subscription_view(user, db)


async def cancel_user_subscription(
    user: User, payload: CancelSubscriptionRequest, db: AsyncSession
) -> SubscriptionOut:
    sub, _ = await get_effective_subscription(user.id, db)
    if sub is None or sub.tier_id == "free" or not sub.razorpay_subscription_id:
        raise HTTPException(status_code=400, detail="No active paid subscription to cancel.")

    gw_sub = rzp.cancel_razorpay_subscription(
        sub.razorpay_subscription_id, cancel_at_cycle_end=payload.cancel_at_cycle_end
    )
    now = datetime.now(timezone.utc)
    sub.cancel_at_cycle_end = payload.cancel_at_cycle_end
    sub.cancelled_at = now
    if not payload.cancel_at_cycle_end or gw_sub.get("status") == "cancelled":
        sub.status = "cancelled"

    await notify_subscription_owner(
        db,
        user.id,
        "Subscription Cancellation Scheduled" if payload.cancel_at_cycle_end else "Subscription Cancelled",
        (
            "Your paid subscription will remain active until the end of the current billing cycle, "
            "after which your account will transition to the Free plan."
            if payload.cancel_at_cycle_end
            else "Your paid subscription has been cancelled."
        ),
    )
    await db.commit()
    return await get_current_subscription_view(user, db)


async def change_subscription_plan(
    user: User, payload: ChangePlanRequest, db: AsyncSession
) -> dict:
    target_id = payload.tier_id.strip().lower()
    if target_id not in TIERS:
        raise HTTPException(status_code=400, detail="Unknown subscription tier.")

    sub, current_tier = await get_effective_subscription(user.id, db)
    if target_id == current_tier.tier_id:
        raise HTTPException(status_code=400, detail="You are already on this subscription plan.")

    # Downgrade to Free -> cancel at cycle end
    if target_id == "free":
        if sub is None or not sub.razorpay_subscription_id:
            raise HTTPException(status_code=400, detail="You are already on the Free plan.")
        view = await cancel_user_subscription(
            user, CancelSubscriptionRequest(cancel_at_cycle_end=True), db
        )
        view_data = view.model_dump()
        view_data["scheduled_tier_id"] = "free"
        return {"action": "scheduled_downgrade", "subscription": view_data}

    target_tier = TIERS[target_id]
    # Upgrade (or starting from Free): initiate Razorpay Checkout
    if sub is None or current_tier.tier_id == "free" or target_tier.amount_paise > current_tier.amount_paise:
        checkout = await initiate_checkout(user, target_id, db)
        return {"action": "checkout_required", "checkout": checkout.model_dump()}

    # Paid -> Lower Paid Downgrade at cycle end
    if not sub.razorpay_subscription_id:
        checkout = await initiate_checkout(user, target_id, db)
        return {"action": "checkout_required", "checkout": checkout.model_dump()}

    new_plan_id = rzp.validate_tier_for_purchase(target_id)
    schedule_at = "cycle_end" if payload.apply_at_cycle_end else "now"
    rzp.update_razorpay_subscription_plan(
        sub.razorpay_subscription_id,
        new_plan_id=new_plan_id,
        schedule_change_at=schedule_at,
    )
    if payload.apply_at_cycle_end:
        sub.scheduled_tier_id = target_id
    else:
        sub.tier_id = target_id
        sub.amount_paise = target_tier.amount_paise
        sub.razorpay_plan_id = new_plan_id
        sub.scheduled_tier_id = None

    await notify_subscription_owner(
        db,
        user.id,
        "Subscription Plan Change Scheduled" if payload.apply_at_cycle_end else "Subscription Plan Updated",
        f"Your subscription plan change to {target_tier.display_name} has been recorded.",
    )
    await db.commit()
    view = await get_current_subscription_view(user, db)
    return {"action": "updated", "subscription": view.model_dump()}


async def list_payments(user: User, db: AsyncSession) -> List[PaymentOut]:
    rows = list(
        (
            await db.execute(
                select(SubscriptionPayment)
                .where(SubscriptionPayment.user_id == user.id)
                .order_by(SubscriptionPayment.created_at.desc())
            )
        )
        .scalars()
        .all()
    )
    return [PaymentOut.model_validate(r) for r in rows]


async def list_invoices(user: User, db: AsyncSession) -> List[InvoiceOut]:
    rows = list(
        (
            await db.execute(
                select(SubscriptionPayment)
                .where(
                    SubscriptionPayment.user_id == user.id,
                    SubscriptionPayment.razorpay_invoice_id.is_not(None),
                )
                .order_by(SubscriptionPayment.created_at.desc())
            )
        )
        .scalars()
        .all()
    )
    return [
        InvoiceOut(
            invoice_id=r.razorpay_invoice_id or r.razorpay_payment_id,
            razorpay_payment_id=r.razorpay_payment_id,
            amount_paise=r.amount_paise,
            currency=r.currency,
            status=r.status,
            invoice_url=r.invoice_url,
            issued_at=r.paid_at or r.created_at,
        )
        for r in rows
    ]
