from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from typing import Dict, Optional
import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.modules.organizations.models import (
    ApprovalCategory,
    Invitation,
    Organization,
    OrganizationMembership,
)
from app.modules.subscriptions.models import SubscriptionUsage, UserSubscription
from app.modules.users.models import User

IST = timezone(timedelta(hours=5, minutes=30))


@dataclass(frozen=True)
class TierDefinition:
    tier_id: str
    display_name: str
    price_inr: int
    amount_paise: int
    organizations_limit: int
    members_per_org_limit: int
    workflows_per_org_limit: Optional[int]  # None = Unlimited
    monthly_approvals_per_org_limit: int
    is_public: bool = True
    test_mode_only: bool = False
    recommended: bool = False


TIERS: Dict[str, TierDefinition] = {
    "free": TierDefinition(
        tier_id="free",
        display_name="Free",
        price_inr=0,
        amount_paise=0,
        organizations_limit=1,
        members_per_org_limit=10,
        workflows_per_org_limit=3,
        monthly_approvals_per_org_limit=30,
        is_public=True,
    ),
    "starter": TierDefinition(
        tier_id="starter",
        display_name="Starter",
        price_inr=499,
        amount_paise=49900,
        organizations_limit=1,
        members_per_org_limit=25,
        workflows_per_org_limit=10,
        monthly_approvals_per_org_limit=150,
        is_public=True,
    ),
    "growth": TierDefinition(
        tier_id="growth",
        display_name="Growth",
        price_inr=1499,
        amount_paise=149900,
        organizations_limit=3,
        members_per_org_limit=75,
        workflows_per_org_limit=30,
        monthly_approvals_per_org_limit=750,
        is_public=True,
        recommended=True,
    ),
    "institution": TierDefinition(
        tier_id="institution",
        display_name="Institution",
        price_inr=3999,
        amount_paise=399900,
        organizations_limit=10,
        members_per_org_limit=200,
        workflows_per_org_limit=None,  # Unlimited
        monthly_approvals_per_org_limit=3000,
        is_public=True,
    ),
    "test": TierDefinition(
        tier_id="test",
        display_name="Test Plan",
        price_inr=5,
        amount_paise=500,
        organizations_limit=1,
        members_per_org_limit=25,
        workflows_per_org_limit=10,
        monthly_approvals_per_org_limit=150,
        is_public=False,
        test_mode_only=True,
    ),
}


def ist_year_month(now: Optional[datetime] = None) -> tuple[int, int]:
    ref = (now or datetime.now(timezone.utc)).astimezone(IST)
    return ref.year, ref.month


def _limit_error(resource: str, current_usage: int, limit: int, tier_id: str, message: str) -> HTTPException:
    return HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail={
            "code": "SUBSCRIPTION_LIMIT_REACHED",
            "resource": resource,
            "current_usage": current_usage,
            "limit": limit,
            "tier_id": tier_id,
            "message": message,
        },
    )


def _as_utc(dt: Optional[datetime]) -> Optional[datetime]:
    if dt is None:
        return None
    return dt if dt.tzinfo is not None else dt.replace(tzinfo=timezone.utc)


def is_subscription_entitled(sub: UserSubscription, now: Optional[datetime] = None) -> bool:
    ref = _as_utc(now or datetime.now(timezone.utc))
    assert ref is not None
    if sub.tier_id == "free":
        return True
    if sub.status == "active":
        return True
    period_end = _as_utc(sub.current_period_end)
    if sub.status == "cancelled" and sub.cancel_at_cycle_end and period_end:
        return period_end > ref
    grace_until = _as_utc(sub.grace_until)
    if sub.status in {"pending", "halted"} and grace_until:
        return grace_until > ref
    return False


async def get_effective_subscription(
    user_id: uuid.UUID, db: AsyncSession
) -> tuple[Optional[UserSubscription], TierDefinition]:
    res = await db.execute(
        select(UserSubscription)
        .where(UserSubscription.user_id == user_id)
        .order_by(UserSubscription.created_at.desc())
    )
    subs = list(res.scalars().all())
    now = datetime.now(timezone.utc)

    for sub in subs:
        if sub.tier_id in TIERS and sub.tier_id != "free" and is_subscription_entitled(sub, now):
            return sub, TIERS[sub.tier_id]

    latest = subs[0] if subs else None
    return latest, TIERS["free"]


async def get_user_entitlements(user_id: uuid.UUID, db: AsyncSession) -> TierDefinition:
    _, tier = await get_effective_subscription(user_id, db)
    return tier


async def get_org_subscription_owner_id(org_id: uuid.UUID, db: AsyncSession) -> Optional[uuid.UUID]:
    res = await db.execute(select(Organization.created_by).where(Organization.id == org_id))
    return res.scalar_one_or_none()


async def get_org_effective_tier(
    org_id: uuid.UUID, db: AsyncSession, now: Optional[datetime] = None
) -> TierDefinition:
    """
    Resolve effective tier for an organization:
    - If ownership recently shifted and the previous owner's last paid billing cycle
      is still active (`inherited_tier_until > now`), preserve those tier privileges
      until that cycle finishes.
    - Otherwise, use the current owner's (`Organization.created_by`) active subscription
      entitlements (which falls back to Free if the current owner has no active paid plan).
    """
    res = await db.execute(
        select(
            Organization.created_by,
            Organization.inherited_tier_id,
            Organization.inherited_tier_until,
        ).where(Organization.id == org_id)
    )
    row = res.one_or_none()
    if row is None:
        return TIERS["free"]

    owner_id, inherited_tier_id, inherited_tier_until = row
    ref = _as_utc(now or datetime.now(timezone.utc))
    until_utc = _as_utc(inherited_tier_until)
    if inherited_tier_id in TIERS and until_utc is not None and ref is not None and until_utc > ref:
        return TIERS[inherited_tier_id]

    return await get_user_entitlements(owner_id, db) if owner_id else TIERS["free"]


async def check_organization_limit(user: User, db: AsyncSession) -> None:
    tier = await get_user_entitlements(user.id, db)
    count_res = await db.execute(
        select(func.count(Organization.id)).where(Organization.created_by == user.id)
    )
    current_count = int(count_res.scalar() or 0)
    if current_count >= tier.organizations_limit:
        raise _limit_error(
            resource="organizations",
            current_usage=current_count,
            limit=tier.organizations_limit,
            tier_id=tier.tier_id,
            message=(
                f"You have reached the maximum of {tier.organizations_limit} organization(s) "
                f"allowed on your {tier.display_name} plan."
            ),
        )


async def check_member_limit(
    org_id: uuid.UUID, db: AsyncSession, additional_count: int = 1, include_pending: bool = True
) -> None:
    tier = await get_org_effective_tier(org_id, db)

    # Lock org row to serialize concurrent invitations/acceptances
    await db.execute(select(Organization.id).where(Organization.id == org_id).with_for_update())

    active_res = await db.execute(
        select(func.count(OrganizationMembership.id)).where(
            OrganizationMembership.organization_id == org_id,
            OrganizationMembership.status == "Active",
        )
    )
    active_count = int(active_res.scalar() or 0)

    pending_count = 0
    if include_pending:
        pending_res = await db.execute(
            select(func.count(Invitation.id)).where(
                Invitation.organization_id == org_id,
                Invitation.status == "pending",
            )
        )
        pending_count = int(pending_res.scalar() or 0)

    projected = active_count + pending_count + additional_count
    if projected > tier.members_per_org_limit:
        raise _limit_error(
            resource="members",
            current_usage=active_count + pending_count,
            limit=tier.members_per_org_limit,
            tier_id=tier.tier_id,
            message=(
                f"This organization has reached its limit of {tier.members_per_org_limit} team members "
                f"(including pending invitations) on the {tier.display_name} plan."
            ),
        )


async def check_workflow_limit(org_id: uuid.UUID, db: AsyncSession) -> None:
    tier = await get_org_effective_tier(org_id, db)
    if tier.workflows_per_org_limit is None:
        return

    count_res = await db.execute(
        select(func.count(ApprovalCategory.id)).where(
            ApprovalCategory.organization_id == org_id
        )
    )
    current_count = int(count_res.scalar() or 0)
    if current_count >= tier.workflows_per_org_limit:
        raise _limit_error(
            resource="workflows",
            current_usage=current_count,
            limit=tier.workflows_per_org_limit,
            tier_id=tier.tier_id,
            message=(
                f"This organization has reached the limit of {tier.workflows_per_org_limit} workflows "
                f"on the {tier.display_name} plan."
            ),
        )


async def check_and_record_approval_usage(org_id: uuid.UUID, db: AsyncSession) -> None:
    """
    Atomically check and increment the monthly approval request usage for an organization
    using the current Indian Standard Time (IST) calendar month.
    """
    tier = await get_org_effective_tier(org_id, db)
    year, month = ist_year_month()

    res = await db.execute(
        select(SubscriptionUsage)
        .where(
            SubscriptionUsage.organization_id == org_id,
            SubscriptionUsage.period_year == year,
            SubscriptionUsage.period_month == month,
        )
        .with_for_update()
    )
    usage = res.scalar_one_or_none()
    if usage is None:
        usage = SubscriptionUsage(
            organization_id=org_id,
            period_year=year,
            period_month=month,
            approval_requests_used=0,
        )
        db.add(usage)
        await db.flush()

    if usage.approval_requests_used >= tier.monthly_approvals_per_org_limit:
        raise _limit_error(
            resource="monthly_approvals",
            current_usage=usage.approval_requests_used,
            limit=tier.monthly_approvals_per_org_limit,
            tier_id=tier.tier_id,
            message=(
                f"This organization has reached its monthly limit of {tier.monthly_approvals_per_org_limit} "
                f"approval requests for {year}-{month:02d} (IST) on the {tier.display_name} plan."
            ),
        )

    usage.approval_requests_used += 1
