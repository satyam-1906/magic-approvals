import asyncio
import logging
import uuid
from datetime import datetime, timedelta, timezone
from typing import Dict, List, Tuple

from fastapi import HTTPException, status
from sqlalchemy import delete, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import AsyncSessionLocal
from app.core.permissions import ORG_ADMIN_ROLES, resolve_effective_permissions
from app.core.security import verify_password
from app.modules.approvals.models import (
    ActivityLog,
    Approval,
    ApprovalDecision,
    ApprovalDocument,
    ApprovalWorkflowStep,
    Comment,
    DecisionVerificationChallenge,
)
from app.modules.notifications.models import AuditLog, Notification
from app.modules.organizations.models import (
    ApprovalCategory,
    Invitation,
    Organization,
    OrganizationAccessCategory,
    OrganizationMembership,
)
from app.modules.signatures.models import DigitalSignature
from app.modules.users.models import (
    AccountDeletionQueue,
    AuthToken,
    DevicePushToken,
    User,
    UserSession,
    utcnow,
)

logger = logging.getLogger(__name__)
IST = timezone(timedelta(hours=5, minutes=30))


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
) -> AccountDeletionQueue:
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

    # Transfer ownership of organizations where user is admin/owner and remove user from those teams
    for org, replacement_admin in transferable:
        if org.created_by == user.id:
            org.created_by = replacement_admin.user_id
        await db.execute(
            delete(OrganizationMembership).where(
                OrganizationMembership.organization_id == org.id,
                OrganizationMembership.user_id == user.id,
            )
        )

    # Deactivate account and revoke all active sessions immediately
    user.is_active = False
    await db.execute(
        update(UserSession)
        .where(UserSession.user_id == user.id, UserSession.revoked_at.is_(None))
        .values(revoked_at=utcnow())
    )
    await db.execute(
        update(DevicePushToken)
        .where(DevicePushToken.user_id == user.id)
        .values(is_active=False)
    )

    existing = await db.execute(
        select(AccountDeletionQueue).where(AccountDeletionQueue.account_id == user.id)
    )
    entry = existing.scalar_one_or_none()
    if entry is None:
        entry = AccountDeletionQueue(account_id=user.id, timer=90)
        db.add(entry)
    else:
        entry.timer = 90

    await db.commit()
    await db.refresh(entry)
    return entry


async def cascade_delete_user(account_id: uuid.UUID, db: AsyncSession) -> None:
    """
    Permanently delete a user and all linked records across all tables.
    Explicitly handles tables whose foreign keys do not specify ON DELETE CASCADE.
    """
    user_res = await db.execute(select(User).where(User.id == account_id))
    user = user_res.scalar_one_or_none()
    if user is None:
        await db.execute(
            delete(AccountDeletionQueue).where(AccountDeletionQueue.account_id == account_id)
        )
        return

    # 1. Reassign or delete organizations still owned by this user
    owned_orgs_res = await db.execute(select(Organization).where(Organization.created_by == account_id))
    for org in owned_orgs_res.scalars().all():
        other_member_res = await db.execute(
            select(OrganizationMembership)
            .where(
                OrganizationMembership.organization_id == org.id,
                OrganizationMembership.user_id != account_id,
                OrganizationMembership.status == "Active",
            )
            .order_by(OrganizationMembership.joined_at.asc())
        )
        other_member = other_member_res.scalars().first()
        if other_member is not None:
            org.created_by = other_member.user_id
        else:
            await db.delete(org)
    await db.flush()

    # 2. Reassign org-level category creators to current org owner (or delete if org gone)
    for model_cls in (OrganizationAccessCategory, ApprovalCategory):
        rows_res = await db.execute(select(model_cls).where(model_cls.created_by == account_id))
        for row in rows_res.scalars().all():
            org_res = await db.execute(select(Organization).where(Organization.id == row.organization_id))
            org = org_res.scalar_one_or_none()
            if org is not None and org.created_by != account_id:
                row.created_by = org.created_by
            else:
                await db.delete(row)

    # 3. Invitations created by or sent to this user
    await db.execute(delete(Invitation).where(Invitation.invited_by == account_id))
    await db.execute(delete(Invitation).where(Invitation.email == user.email))

    # 4. Approvals owned by this user (ORM/DB cascade cleans child documents, steps, decisions, reqs, comments, logs)
    owned_approvals_res = await db.execute(select(Approval).where(Approval.created_by == account_id))
    for approval in owned_approvals_res.scalars().all():
        await db.delete(approval)
    await db.flush()

    # 5. Any remaining approval child records authored/signed/uploaded by this user on others' approvals
    await db.execute(
        update(ApprovalWorkflowStep)
        .where(ApprovalWorkflowStep.reviewer_user_id == account_id)
        .values(reviewer_user_id=None)
    )
    await db.execute(
        update(ActivityLog)
        .where(ActivityLog.actor_id == account_id)
        .values(actor_id=None)
    )
    await db.execute(delete(Comment).where(Comment.author_id == account_id))
    await db.execute(delete(ApprovalDocument).where(ApprovalDocument.uploaded_by == account_id))

    await db.execute(delete(DigitalSignature).where(DigitalSignature.signer_id == account_id))
    await db.execute(delete(ApprovalDecision).where(ApprovalDecision.reviewer_id == account_id))

    # 6. User-scoped records (most already ON DELETE CASCADE, cleaned explicitly for SQLite compatibility)
    await db.execute(
        delete(DecisionVerificationChallenge).where(DecisionVerificationChallenge.user_id == account_id)
    )
    await db.execute(delete(OrganizationMembership).where(OrganizationMembership.user_id == account_id))
    await db.execute(delete(Notification).where(Notification.user_id == account_id))
    await db.execute(
        update(AuditLog).where(AuditLog.actor_user_id == account_id).values(actor_user_id=None)
    )
    await db.execute(delete(DevicePushToken).where(DevicePushToken.user_id == account_id))
    await db.execute(delete(UserSession).where(UserSession.user_id == account_id))
    await db.execute(delete(AuthToken).where(AuthToken.user_id == account_id))
    await db.execute(delete(AccountDeletionQueue).where(AccountDeletionQueue.account_id == account_id))

    # 7. Delete the user record itself
    await db.execute(delete(User).where(User.id == account_id))


async def process_account_deletion_queue(db: AsyncSession | None = None) -> dict:
    """
    Decrement timer by 1 for every queued account and permanently delete
    any accounts whose timer reaches 0 (or below).
    """
    owns_session = db is None
    if owns_session:
        db = AsyncSessionLocal()

    assert db is not None
    try:
        # Decrement all timers by 1
        await db.execute(
            update(AccountDeletionQueue).values(timer=AccountDeletionQueue.timer - 1)
        )
        await db.flush()

        due_res = await db.execute(
            select(AccountDeletionQueue.account_id).where(AccountDeletionQueue.timer <= 0)
        )
        due_ids = list(due_res.scalars().all())

        for account_id in due_ids:
            await cascade_delete_user(account_id, db)

        await db.commit()
        if due_ids:
            logger.info("Account deletion worker permanently deleted %d account(s)", len(due_ids))
        return {"deleted_count": len(due_ids), "deleted_ids": [str(i) for i in due_ids]}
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
    """Background worker that runs once every 24 hours at exactly 3:00 AM IST."""
    while True:
        sleep_seconds = _seconds_until_next_3am_ist()
        logger.info(
            "Account deletion worker scheduled in %.0f seconds (next run at 03:00 AM IST)",
            sleep_seconds,
        )
        await asyncio.sleep(sleep_seconds)
        try:
            await process_account_deletion_queue()
        except asyncio.CancelledError:
            raise
        except Exception as exc:
            logger.exception("Account deletion worker failed: %s", exc)
