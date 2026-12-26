import asyncio
import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple

from fastapi import HTTPException, status
from sqlalchemy import delete, func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.core.permissions import ORG_ADMIN_ROLES, resolve_effective_permissions
from app.core.security import verify_password
from app.integrations.aws_s3.service import get_storage_backend
from app.integrations.cloudinary.service import delete_public_media
from app.modules.approvals.models import ActivityLog, ApprovalWorkflowStep
from app.modules.notifications.models import Notification, NotificationOutbox
from app.modules.organizations.models import (
    Invitation,
    Organization,
    OrganizationMembership,
)
from app.modules.subscriptions import razorpay_service as rzp
from app.modules.subscriptions.entitlements import get_effective_subscription
from app.modules.subscriptions.models import UserSubscription
from app.modules.users.models import (
    AuthToken,
    DevicePushToken,
    LegalRetentionRecord,
    User,
    UserSession,
    utcnow,
)

logger = logging.getLogger(__name__)
IST = timezone(timedelta(hours=5, minutes=30))
LEGAL_RETENTION_DAYS = 180


def _is_admin_membership(membership: OrganizationMembership) -> bool:
    perms = resolve_effective_permissions(membership)
    return (
        membership.access_category == "Admin"
        or "org:write" in perms
        or "org:delete" in perms
        or membership.role in ORG_ADMIN_ROLES
    )


async def _find_admin_orgs_and_replacements(
    user_id: uuid.UUID,
    db: AsyncSession,
) -> Tuple[List[dict], List[Tuple[Organization, OrganizationMembership]]]:
    """
    Inspect all organizations where `user_id` is an admin or owner.
    Returns (solo_admin_orgs, transferable_orgs_with_replacement_admin).
    """
    memberships_res = await db.execute(
        select(OrganizationMembership).where(
            OrganizationMembership.user_id == user_id,
            OrganizationMembership.status == "Active",
        )
    )
    user_memberships = list(memberships_res.scalars().all())
    admin_org_ids = {m.organization_id for m in user_memberships if _is_admin_membership(m)}

    owned_res = await db.execute(select(Organization).where(Organization.created_by == user_id))
    owned_orgs = list(owned_res.scalars().all())
    for org in owned_orgs:
        admin_org_ids.add(org.id)

    if not admin_org_ids:
        return [], []

    orgs_res = await db.execute(select(Organization).where(Organization.id.in_(admin_org_ids)))
    orgs_by_id: Dict[uuid.UUID, Organization] = {o.id: o for o in orgs_res.scalars().all()}

    all_other_res = await db.execute(
        select(OrganizationMembership)
        .where(
            OrganizationMembership.organization_id.in_(admin_org_ids),
            OrganizationMembership.user_id != user_id,
            OrganizationMembership.status == "Active",
        )
        .order_by(OrganizationMembership.joined_at.asc())
    )
    other_admins_by_org: Dict[uuid.UUID, List[OrganizationMembership]] = {
        oid: [] for oid in admin_org_ids
    }
    for m in all_other_res.scalars().all():
        if _is_admin_membership(m):
            other_admins_by_org[m.organization_id].append(m)

    solo_orgs: List[dict] = []
    transferable: List[Tuple[Organization, OrganizationMembership]] = []

    for org_id in admin_org_ids:
        org = orgs_by_id.get(org_id)
        if org is None:
            continue
        other_admins = other_admins_by_org.get(org_id, [])
        if not other_admins:
            solo_orgs.append(
                {
                    "id": str(org.id),
                    "name": org.name,
                    "short_code": org.short_code,
                }
            )
        else:
            transferable.append((org, other_admins[0]))

    return solo_orgs, transferable


async def check_account_deletion_eligibility(user: User, db: AsyncSession) -> dict:
    solo_orgs, _ = await _find_admin_orgs_and_replacements(user.id, db)
    return {
        "can_delete": len(solo_orgs) == 0,
        "has_password": user.has_password,
        "solo_admin_organizations": solo_orgs,
    }


async def request_account_deletion(
    user: User,
    password: str,
    db: AsyncSession,
) -> LegalRetentionRecord:
    """
    Immediately anonymise the user into a tombstone row (preserving approvals, comments,
    documents, decisions, and verifiable RSA-PSS signatures), store a 180-day restricted
    legal copy, remove Cloudinary avatar and outbox rows, transfer admin org ownership,
    and replace denormalized text names with 'Deleted user'.
    """
    solo_orgs, transferable = await _find_admin_orgs_and_replacements(user.id, db)
    if solo_orgs:
        names = ", ".join(o["name"] for o in solo_orgs)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=(
                f"You are the only admin in: {names}. "
                "Please appoint at least one other admin in each of these organizations first."
            ),
        )

    if not user.has_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please set a password for your account before confirming account deletion.",
        )

    if not verify_password(password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect password. Account deletion cancelled.",
        )

    now = utcnow()
    destruction_date = now + timedelta(days=LEGAL_RETENTION_DAYS)
    original_email = user.email
    original_full_name = user.full_name
    original_department = user.department

    # 0. Automatically cancel any active/entitled paid subscriptions on account deletion
    #    and determine carryover window for organizations whose ownership shifts.
    owner_sub, owner_tier = await get_effective_subscription(user.id, db)
    carryover_tier_id: str | None = None
    carryover_until: datetime | None = None
    if owner_sub is not None and owner_tier.tier_id != "free":
        raw_end = owner_sub.current_period_end or owner_sub.next_billing_at
        if raw_end is not None:
            end_utc = raw_end if raw_end.tzinfo is not None else raw_end.replace(tzinfo=timezone.utc)
            if end_utc > now:
                carryover_tier_id = owner_tier.tier_id
                carryover_until = end_utc

    active_subs = list(
        (
            await db.execute(
                select(UserSubscription).where(
                    UserSubscription.user_id == user.id,
                    UserSubscription.tier_id != "free",
                    UserSubscription.status.in_(["created", "authenticated", "active", "pending", "halted", "paused"]),
                )
            )
        )
        .scalars()
        .all()
    )
    for sub in active_subs:
        if sub.razorpay_subscription_id:
            try:
                rzp.cancel_razorpay_subscription(
                    sub.razorpay_subscription_id, cancel_at_cycle_end=True
                )
            except Exception as exc:
                logger.warning(
                    "Failed to cancel Razorpay subscription %s during account deletion for user %s: %s",
                    sub.razorpay_subscription_id,
                    user.id,
                    exc,
                )
        sub.cancel_at_cycle_end = True
        sub.cancelled_at = sub.cancelled_at or now
        sub.status = "cancelled"

    # 1. Transfer ownership of admin organizations and remove user from those teams
    for org, replacement_admin in transferable:
        if org.created_by == user.id:
            org.created_by = replacement_admin.user_id
            if carryover_tier_id and carryover_until:
                org.inherited_tier_id = carryover_tier_id
                org.inherited_tier_until = carryover_until
        await db.execute(
            delete(OrganizationMembership).where(
                OrganizationMembership.organization_id == org.id,
                OrganizationMembership.user_id == user.id,
            )
        )

    # Remove any remaining memberships & pending invitations for this email
    await db.execute(delete(OrganizationMembership).where(OrganizationMembership.user_id == user.id))
    await db.execute(
        delete(Invitation).where(func.lower(Invitation.email) == original_email.lower())
    )

    # 2. Store 180-day legal retention copy
    existing_legal = await db.execute(
        select(LegalRetentionRecord).where(LegalRetentionRecord.account_id == user.id)
    )
    legal_record = existing_legal.scalar_one_or_none()
    if legal_record is None:
        legal_record = LegalRetentionRecord(
            account_id=user.id,
            original_email=original_email,
            original_full_name=original_full_name,
            original_department=original_department,
            deleted_at=now,
            destruction_date=destruction_date,
        )
        db.add(legal_record)
    else:
        legal_record.original_email = original_email
        legal_record.original_full_name = original_full_name
        legal_record.original_department = original_department
        legal_record.deleted_at = now
        legal_record.destruction_date = destruction_date

    # 3. Replace denormalized text names with "Deleted user" (keep approvals, comments, docs, decisions, signatures)
    await db.execute(
        update(ActivityLog)
        .where(ActivityLog.actor_id == user.id)
        .values(actor_name="Deleted user", actor_role="Deleted user")
    )
    await db.execute(
        update(ApprovalWorkflowStep)
        .where(ApprovalWorkflowStep.reviewer_user_id == user.id)
        .values(reviewer_name="Deleted user")
    )

    # 4. Remove email-queue rows for that address and user notifications/tokens/sessions
    await db.execute(
        delete(NotificationOutbox).where(
            func.lower(NotificationOutbox.recipient_email) == original_email.lower()
        )
    )
    await db.execute(delete(Notification).where(Notification.user_id == user.id))
    await db.execute(delete(AuthToken).where(AuthToken.user_id == user.id))
    await db.execute(
        update(UserSession)
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=now)
    )
    await db.execute(delete(DevicePushToken).where(DevicePushToken.user_id == user.id))

    # 5. Remove Cloudinary profile picture & stored signature image
    delete_public_media(folder="avatars", public_id=str(user.id))
    if user.signature_image_key:
        try:
            storage, _ = get_storage_backend()
            storage.delete(user.signature_image_key)
        except Exception:
            pass

    # 6. Anonymise the tombstone user row immediately (unique placeholder email frees original email)
    user.email = f"deleted_{user.id}@deleted.local"
    user.full_name = "Deleted user"
    user.department = ""
    user.avatar_url = None
    user.signature_image_key = None
    user.reviewer_passcode_hash = None
    user.password_hash = ""
    user.has_password = False
    user.is_email_verified = False
    user.is_active = False
    user.is_deleted = True
    user.deleted_at = now
    user.notification_preferences = None

    await db.commit()
    await db.refresh(legal_record)
    return legal_record


async def purge_expired_legal_retention_records(
    db: AsyncSession | None = None,
    as_of: datetime | None = None,
) -> dict:
    """
    Destroy all 180-day legal retention copies whose `destruction_date` has been reached.
    Tombstone user rows and signature/approval records remain untouched.
    """
    owns_session = db is None
    if owns_session:
        db = AsyncSessionLocal()

    assert db is not None
    cutoff = as_of or utcnow()
    try:
        due_res = await db.execute(
            select(LegalRetentionRecord.account_id).where(
                LegalRetentionRecord.destruction_date <= cutoff
            )
        )
        due_ids = list(due_res.scalars().all())
        if due_ids:
            await db.execute(
                delete(LegalRetentionRecord).where(
                    LegalRetentionRecord.account_id.in_(due_ids)
                )
            )
        await db.commit()
        if due_ids:
            logger.info("Legal retention cleanup destroyed %d expired record(s)", len(due_ids))
        return {"destroyed_count": len(due_ids), "destroyed_account_ids": [str(i) for i in due_ids]}
    except Exception:
        await db.rollback()
        raise
    finally:
        if owns_session:
            await db.close()


def _seconds_until_next_3am_ist() -> float:
    now_ist = datetime.now(IST)
    target_ist = now_ist.replace(hour=3, minute=0, second=0, microsecond=0)
    if now_ist >= target_ist:
        target_ist += timedelta(days=1)
    return max(1.0, (target_ist - now_ist).total_seconds())


async def account_deletion_worker_loop() -> None:
    """
    In-process fallback loop that runs at 03:00 AM IST when awake.
    Independent execution is provided by `python -m app.workers.legal_retention_cleanup`.
    """
    while True:
        sleep_seconds = _seconds_until_next_3am_ist()
        logger.info(
            "Legal retention cleanup scheduled in %.0f seconds (next run at 03:00 AM IST)",
            sleep_seconds,
        )
        await asyncio.sleep(sleep_seconds)
        try:
            await purge_expired_legal_retention_records()
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.exception("Legal retention cleanup failed: %s", exc)
