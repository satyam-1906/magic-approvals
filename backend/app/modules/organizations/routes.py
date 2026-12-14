import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import List

from fastapi import APIRouter, Depends, File, HTTPException, UploadFile, status
from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.permissions import (
    ORG_ADMIN_ROLES,
    get_current_user,
    require_org_member,
)
from app.core.redis import redis_client
from app.core.security import generate_random_token, hash_token
from app.integrations.cloudinary.service import upload_public_media
from app.integrations.resend.service import dispatch_outbox_item, enqueue_email
from app.modules.notifications.models import AuditLog
from app.modules.organizations.models import (
    Invitation,
    Organization,
    OrganizationMembership,
    OrganizationSettings,
)
from app.modules.organizations.schemas import (
    InvitationOut,
    InviteMemberRequest,
    MemberOut,
    MemberUpdateRequest,
    OrganizationCreateRequest,
    OrganizationOut,
    OrganizationSettingsOut,
    OrganizationSettingsUpdate,
    OrganizationUpdateRequest,
)
from app.modules.users.models import User

router = APIRouter(prefix="/organizations", tags=["Organizations"])


async def _build_org_out(
    db: AsyncSession, org: Organization, role: str
) -> OrganizationOut:
    count_res = await db.execute(
        select(func.count(OrganizationMembership.id)).where(
            OrganizationMembership.organization_id == org.id,
            OrganizationMembership.status == "Active",
        )
    )
    member_count = int(count_res.scalar() or 1)
    return OrganizationOut(
        id=org.id,
        name=org.name,
        short_code=org.short_code,
        institution=org.institution,
        org_type=org.org_type,
        description=org.description,
        logo_url=org.logo_url,
        workflow_template=org.workflow_template,
        current_user_role=role,
        member_count=member_count,
        created_at=org.created_at,
    )


@router.get("", response_model=List[OrganizationOut])
async def list_my_organizations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Organization, OrganizationMembership.role)
        .join(
            OrganizationMembership,
            OrganizationMembership.organization_id == Organization.id,
        )
        .where(
            OrganizationMembership.user_id == current_user.id,
            OrganizationMembership.status == "Active",
        )
        .order_by(Organization.created_at.desc())
    )
    rows = res.all()
    return [await _build_org_out(db, org, role) for org, role in rows]


@router.post("", response_model=OrganizationOut, status_code=status.HTTP_201_CREATED)
async def create_organization(
    payload: OrganizationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    base_code = (
        payload.short_code.strip().upper()
        if payload.short_code
        else "".join(w[0] for w in payload.name.split() if w)[:4].upper() or "ORG"
    )
    code = base_code
    exists = await db.execute(select(Organization).where(Organization.short_code == code))
    if exists.scalar_one_or_none() is not None:
        code = f"{base_code[:4]}{secrets.randbelow(90) + 10}"

    org = Organization(
        name=payload.name.strip(),
        short_code=code,
        institution=payload.institution.strip(),
        org_type=payload.org_type.strip(),
        description=payload.description.strip(),
        created_by=current_user.id,
    )
    db.add(org)
    await db.flush()

    db.add(OrganizationSettings(organization_id=org.id))
    db.add(
        OrganizationMembership(
            organization_id=org.id,
            user_id=current_user.id,
            role="Administrator",
            department=current_user.department,
            status="Active",
        )
    )
    db.add(
        AuditLog(
            organization_id=org.id,
            actor_user_id=current_user.id,
            action="organization.created",
            resource_type="organization",
            resource_id=str(org.id),
        )
    )
    await db.commit()
    await db.refresh(org)
    return await _build_org_out(db, org, "Administrator")


@router.get("/{org_id}", response_model=OrganizationOut)
async def get_organization(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(org_id, current_user, db)
    res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = res.scalar_one_or_none()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")
    return await _build_org_out(db, org, membership.role)


@router.patch("/{org_id}", response_model=OrganizationOut)
async def update_organization(
    org_id: uuid.UUID,
    payload: OrganizationUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(org_id, current_user, db, ORG_ADMIN_ROLES)
    res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = res.scalar_one_or_none()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")

    if payload.name is not None:
        org.name = payload.name.strip()
    if payload.institution is not None:
        org.institution = payload.institution.strip()
    if payload.description is not None:
        org.description = payload.description.strip()
    if payload.workflow_template is not None:
        org.workflow_template = payload.workflow_template

    await db.commit()
    await db.refresh(org)
    await redis_client.delete(f"org:{org_id}:metrics")
    return await _build_org_out(db, org, membership.role)


@router.post("/{org_id}/logo", response_model=OrganizationOut)
async def upload_org_logo(
    org_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(org_id, current_user, db, ORG_ADMIN_ROLES)
    res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = res.scalar_one_or_none()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")

    content = await file.read()
    url = upload_public_media(content, folder="org-logos", public_id=str(org.id))
    if url:
        org.logo_url = url
        await db.commit()
        await db.refresh(org)
    return await _build_org_out(db, org, membership.role)


@router.get("/{org_id}/settings", response_model=OrganizationSettingsOut)
async def get_org_settings(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db)
    res = await db.execute(
        select(OrganizationSettings).where(OrganizationSettings.organization_id == org_id)
    )
    settings_row = res.scalar_one_or_none()
    if settings_row is None:
        settings_row = OrganizationSettings(organization_id=org_id)
        db.add(settings_row)
        await db.commit()
        await db.refresh(settings_row)
    return OrganizationSettingsOut.model_validate(settings_row)


@router.patch("/{org_id}/settings", response_model=OrganizationSettingsOut)
async def update_org_settings(
    org_id: uuid.UUID,
    payload: OrganizationSettingsUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, ORG_ADMIN_ROLES)
    res = await db.execute(
        select(OrganizationSettings).where(OrganizationSettings.organization_id == org_id)
    )
    row = res.scalar_one_or_none()
    if row is None:
        row = OrganizationSettings(organization_id=org_id)
        db.add(row)

    for field, val in payload.model_dump(exclude_unset=True).items():
        setattr(row, field, val)
    await db.commit()
    await db.refresh(row)
    return OrganizationSettingsOut.model_validate(row)


@router.get("/{org_id}/members", response_model=List[MemberOut])
async def list_org_members(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db)
    res = await db.execute(
        select(OrganizationMembership, User)
        .join(User, User.id == OrganizationMembership.user_id)
        .where(OrganizationMembership.organization_id == org_id)
        .order_by(OrganizationMembership.joined_at.asc())
    )
    return [
        MemberOut(
            id=mem.id,
            user_id=usr.id,
            full_name=usr.full_name,
            email=usr.email,
            role=mem.role,
            department=mem.department,
            status=mem.status,
            joined_at=mem.joined_at,
        )
        for mem, usr in res.all()
    ]


@router.patch("/{org_id}/members/{member_id}", response_model=MemberOut)
async def update_org_member(
    org_id: uuid.UUID,
    member_id: uuid.UUID,
    payload: MemberUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, ORG_ADMIN_ROLES)
    res = await db.execute(
        select(OrganizationMembership, User)
        .join(User, User.id == OrganizationMembership.user_id)
        .where(
            OrganizationMembership.id == member_id,
            OrganizationMembership.organization_id == org_id,
        )
    )
    row = res.first()
    if row is None:
        raise HTTPException(status_code=404, detail="Member not found")
    mem, usr = row

    if payload.role is not None:
        mem.role = payload.role
    if payload.department is not None:
        mem.department = payload.department
    if payload.status is not None:
        mem.status = payload.status

    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=current_user.id,
            action="member.updated",
            resource_type="membership",
            resource_id=str(mem.id),
            metadata_json={"role": mem.role, "status": mem.status},
        )
    )
    await db.commit()
    return MemberOut(
        id=mem.id,
        user_id=usr.id,
        full_name=usr.full_name,
        email=usr.email,
        role=mem.role,
        department=mem.department,
        status=mem.status,
        joined_at=mem.joined_at,
    )


@router.delete("/{org_id}/members/{member_id}", status_code=status.HTTP_204_NO_CONTENT)
async def remove_org_member(
    org_id: uuid.UUID,
    member_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, ORG_ADMIN_ROLES)
    res = await db.execute(
        select(OrganizationMembership).where(
            OrganizationMembership.id == member_id,
            OrganizationMembership.organization_id == org_id,
        )
    )
    mem = res.scalar_one_or_none()
    if mem is None:
        raise HTTPException(status_code=404, detail="Member not found")
    if mem.user_id == current_user.id:
        raise HTTPException(status_code=400, detail="Administrators cannot remove themselves")

    await db.delete(mem)
    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=current_user.id,
            action="member.removed",
            resource_type="membership",
            resource_id=str(member_id),
        )
    )
    await db.commit()


@router.post("/{org_id}/invitations", response_model=InvitationOut, status_code=status.HTTP_201_CREATED)
async def invite_member(
    org_id: uuid.UUID,
    payload: InviteMemberRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, ORG_ADMIN_ROLES)
    org_res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = org_res.scalar_one()

    raw_token = generate_random_token()
    inv = Invitation(
        organization_id=org_id,
        email=payload.email.strip().lower(),
        role=payload.role,
        department=payload.department,
        token_hash=hash_token(raw_token),
        invited_by=current_user.id,
        expires_at=datetime.now(timezone.utc) + timedelta(days=7),
    )
    db.add(inv)
    settings = get_settings()
    outbox = await enqueue_email(
        db,
        recipient_email=inv.email,
        template_name="org_invitation",
        subject=f"Invitation to join {org.name} on Magic Approvals",
        payload={
            "title": f"You have been invited to {org.name}",
            "body": f"{current_user.full_name} invited you as {inv.role} ({inv.department}).",
            "action_url": f"{settings.FRONTEND_URL}/org?invite={raw_token}",
            "action_label": "Accept Invitation",
        },
    )
    await db.commit()
    await db.refresh(inv)
    await dispatch_outbox_item(db, outbox)
    await db.commit()
    return InvitationOut.model_validate(inv)


@router.post("/invitations/{token}/accept", response_model=OrganizationOut)
async def accept_invitation(
    token: str,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Invitation).where(Invitation.token_hash == hash_token(token))
    )
    inv = res.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if (
        inv is None
        or inv.accepted_at is not None
        or inv.expires_at.replace(tzinfo=timezone.utc) < now
    ):
        raise HTTPException(status_code=400, detail="Invitation is invalid or expired")

    existing_mem = await db.execute(
        select(OrganizationMembership).where(
            OrganizationMembership.organization_id == inv.organization_id,
            OrganizationMembership.user_id == current_user.id,
        )
    )
    if existing_mem.scalar_one_or_none() is None:
        db.add(
            OrganizationMembership(
                organization_id=inv.organization_id,
                user_id=current_user.id,
                role=inv.role,
                department=inv.department,
                status="Active",
            )
        )
    inv.accepted_at = now
    await db.commit()

    org_res = await db.execute(
        select(Organization).where(Organization.id == inv.organization_id)
    )
    org = org_res.scalar_one()
    return await _build_org_out(db, org, inv.role)
