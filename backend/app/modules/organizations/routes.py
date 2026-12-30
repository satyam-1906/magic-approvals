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
    ALL_PERMISSION_KEYS,
    PERMISSION_CATALOG,
    PRESET_ACCESS_CATEGORIES,
    get_current_user,
    require_org_member,
    resolve_effective_permissions,
)
from app.core.redis import redis_client
from app.core.security import generate_random_token, hash_token
from app.integrations.aws_s3.service import get_storage_backend
from app.integrations.cloudinary.service import upload_public_media
from app.modules.approvals.models import ApprovalDocument
from app.modules.notifications.models import AuditLog
from app.modules.notifications.push_service import send_expo_push_notification
from app.modules.subscriptions.entitlements import (
    check_member_limit,
    check_organization_limit,
    check_workflow_limit,
)
from app.modules.organizations.models import (
    ApprovalCategory,
    Invitation,
    Organization,
    OrganizationAccessCategory,
    OrganizationMembership,
    OrganizationSettings,
)
from app.modules.organizations.schemas import (
    AccessCatalogResponse,
    AccessCategoryCreateRequest,
    AccessCategoryOut,
    ApprovalCategoryCreateRequest,
    ApprovalCategoryOut,
    BulkInviteMemberRequest,
    InvitationOut,
    InvitationRespondRequest,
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


def _sanitize_permissions(raw_perms: List[str]) -> List[str]:
    valid = [p for p in raw_perms if p in ALL_PERMISSION_KEYS]
    # Preserve order while deduplicating
    return list(dict.fromkeys(valid))


async def _build_org_out(
    db: AsyncSession,
    org: Organization,
    role: str,
    permissions: List[str] | None = None,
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
        current_user_permissions=permissions or [],
        member_count=member_count,
        created_at=org.created_at,
    )


@router.get("", response_model=List[OrganizationOut])
async def list_my_organizations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(
        select(Organization, OrganizationMembership)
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
    return [
        await _build_org_out(
            db, org, mem.role, sorted(resolve_effective_permissions(mem))
        )
        for org, mem in rows
    ]


@router.post("", response_model=OrganizationOut, status_code=status.HTTP_201_CREATED)
async def create_organization(
    payload: OrganizationCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await check_organization_limit(current_user, db)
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
            access_category="Owner",
            permissions=sorted(ALL_PERMISSION_KEYS),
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
    return await _build_org_out(db, org, "Administrator", sorted(ALL_PERMISSION_KEYS))


@router.get("/invitations/me", response_model=List[InvitationOut])
async def list_my_pending_invitations(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """Returns all pending in-app invitations addressed to the current user's email."""
    now = datetime.now(timezone.utc)
    rows = (
        await db.execute(
            select(Invitation, Organization, User.full_name)
            .join(Organization, Organization.id == Invitation.organization_id)
            .join(User, User.id == Invitation.invited_by)
            .where(
                Invitation.email == current_user.email.lower(),
                Invitation.status == "pending",
            )
            .order_by(Invitation.created_at.desc())
        )
    ).all()

    return [
        InvitationOut(
            id=inv.id,
            organization_id=inv.organization_id,
            organization_name=org.name,
            organization_short_code=org.short_code,
            invited_by_name=inviter_name,
            email=inv.email,
            role=inv.role,
            access_category=inv.access_category,
            permissions=list(inv.permissions),
            department=inv.department,
            status=inv.status,
            expires_at=inv.expires_at,
            accepted_at=inv.accepted_at,
            rejected_at=inv.rejected_at,
            created_at=inv.created_at,
        )
        for inv, org, inviter_name in rows
        if inv.expires_at.replace(tzinfo=timezone.utc) >= now
    ]


@router.post("/invitations/{invitation_id}/respond")
async def respond_to_invitation(
    invitation_id: uuid.UUID,
    payload: InvitationRespondRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    res = await db.execute(select(Invitation).where(Invitation.id == invitation_id))
    inv = res.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if inv is None:
        raise HTTPException(status_code=404, detail="Invitation not found")
    if inv.email.lower() != current_user.email.lower():
        raise HTTPException(
            status_code=403, detail="This invitation is not addressed to your account"
        )
    if inv.status != "pending":
        raise HTTPException(
            status_code=400, detail=f"Invitation has already been {inv.status}"
        )
    if inv.expires_at.replace(tzinfo=timezone.utc) < now:
        raise HTTPException(status_code=400, detail="Invitation has expired")

    if payload.action == "reject":
        inv.status = "rejected"
        inv.rejected_at = now
        await db.commit()
        return {"status": "rejected", "organization": None}

    # Accept: add membership with exact assigned role & permissions
    existing_mem = (
        await db.execute(
            select(OrganizationMembership).where(
                OrganizationMembership.organization_id == inv.organization_id,
                OrganizationMembership.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    if existing_mem is None:
        await check_member_limit(
            inv.organization_id, db, additional_count=1, include_pending=False
        )
        db.add(
            OrganizationMembership(
                organization_id=inv.organization_id,
                user_id=current_user.id,
                role=inv.role,
                access_category=inv.access_category,
                permissions=list(inv.permissions),
                department=inv.department,
                status="Active",
            )
        )
    else:
        existing_mem.role = inv.role
        existing_mem.access_category = inv.access_category
        existing_mem.permissions = list(inv.permissions)
        existing_mem.department = inv.department
        existing_mem.status = "Active"

    inv.status = "accepted"
    inv.accepted_at = now
    await db.commit()
    await redis_client.delete(f"org:members:{inv.organization_id}")

    org = (
        await db.execute(
            select(Organization).where(Organization.id == inv.organization_id)
        )
    ).scalar_one()
    org_out = await _build_org_out(db, org, inv.role, list(inv.permissions))
    return {"status": "accepted", "organization": org_out}


@router.get("/{org_id}", response_model=OrganizationOut)
async def get_organization(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(
        org_id, current_user, db, required_permission="org:read"
    )
    res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = res.scalar_one_or_none()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")
    return await _build_org_out(
        db, org, membership.role, sorted(resolve_effective_permissions(membership))
    )


@router.patch("/{org_id}", response_model=OrganizationOut)
async def update_organization(
    org_id: uuid.UUID,
    payload: OrganizationUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(
        org_id, current_user, db, required_permission="org:write"
    )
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


@router.delete("/{org_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_organization(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(
        org_id, current_user, db, required_permission="org:delete"
    )
    org = (
        await db.execute(select(Organization).where(Organization.id == org_id))
    ).scalar_one_or_none()
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found")

    docs = (
        await db.execute(
            select(ApprovalDocument).where(ApprovalDocument.organization_id == org_id)
        )
    ).scalars().all()
    if docs:
        storage, _ = get_storage_backend()
        for doc in docs:
            try:
                storage.delete(doc.storage_key)
            except Exception:
                pass

    db.add(
        AuditLog(
            organization_id=None,
            actor_user_id=current_user.id,
            action="organization.deleted",
            resource_type="organization",
            resource_id=str(org_id),
            metadata_json={"name": org.name, "short_code": org.short_code},
        )
    )
    await db.delete(org)
    await db.commit()
    await redis_client.delete(f"org:{org_id}:metrics")


@router.post("/{org_id}/logo", response_model=OrganizationOut)
async def upload_org_logo(
    org_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(
        org_id, current_user, db, required_permission="org:write"
    )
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
    await require_org_member(org_id, current_user, db, required_permission="org:read")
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
    await require_org_member(org_id, current_user, db, required_permission="org:write")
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


@router.get("/{org_id}/access-categories", response_model=AccessCatalogResponse)
async def list_access_categories(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:read")

    builtins = [
        AccessCategoryOut(
            id=None,
            name=str(val["name"]),
            description=str(val["description"]),
            permissions=list(val["permissions"]),  # type: ignore[arg-type]
            is_builtin=True,
        )
        for val in PRESET_ACCESS_CATEGORIES.values()
    ]

    custom_rows = (
        await db.execute(
            select(OrganizationAccessCategory)
            .where(OrganizationAccessCategory.organization_id == org_id)
            .order_by(OrganizationAccessCategory.created_at.asc())
        )
    ).scalars().all()

    customs = [
        AccessCategoryOut(
            id=c.id,
            name=c.name,
            description=c.description,
            permissions=list(c.permissions),
            is_builtin=False,
        )
        for c in custom_rows
    ]
    return AccessCatalogResponse(catalog=PERMISSION_CATALOG, categories=builtins + customs)


@router.post(
    "/{org_id}/access-categories",
    response_model=AccessCategoryOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_access_category(
    org_id: uuid.UUID,
    payload: AccessCategoryCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:write")
    clean_name = payload.name.strip()
    if clean_name in PRESET_ACCESS_CATEGORIES:
        raise HTTPException(
            status_code=400,
            detail=f"'{clean_name}' is a built-in access category name.",
        )

    existing = await db.execute(
        select(OrganizationAccessCategory).where(
            OrganizationAccessCategory.organization_id == org_id,
            OrganizationAccessCategory.name == clean_name,
        )
    )
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=409,
            detail=f"An access category named '{clean_name}' already exists.",
        )

    perms = _sanitize_permissions(payload.permissions)
    cat = OrganizationAccessCategory(
        organization_id=org_id,
        name=clean_name,
        description=payload.description.strip(),
        permissions=perms,
        created_by=current_user.id,
    )
    db.add(cat)
    await db.commit()
    await db.refresh(cat)
    await redis_client.delete(f"org:categories:{org_id}")
    return AccessCategoryOut(
        id=cat.id,
        name=cat.name,
        description=cat.description,
        permissions=list(cat.permissions),
        is_builtin=False,
    )


@router.delete("/{org_id}/access-categories/{category_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_access_category(
    org_id: uuid.UUID,
    category_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:write")
    row = (
        await db.execute(
            select(OrganizationAccessCategory).where(
                OrganizationAccessCategory.id == category_id,
                OrganizationAccessCategory.organization_id == org_id,
            )
        )
    ).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Access category not found")
    await db.delete(row)
    await db.commit()
    await redis_client.delete(f"org:categories:{org_id}")


@router.get("/{org_id}/members", response_model=List[MemberOut])
async def list_org_members(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:read")
    cache_key = f"org:members:{org_id}"
    cached = await redis_client.get_json(cache_key)
    if isinstance(cached, list):
        return [MemberOut.model_validate(item) for item in cached]

    res = await db.execute(
        select(OrganizationMembership, User)
        .join(User, User.id == OrganizationMembership.user_id)
        .where(OrganizationMembership.organization_id == org_id)
        .order_by(OrganizationMembership.joined_at.asc())
    )
    items = [
        MemberOut(
            id=mem.id,
            user_id=usr.id,
            full_name=usr.full_name,
            email=usr.email,
            role=mem.role,
            access_category=mem.access_category,
            permissions=sorted(resolve_effective_permissions(mem)),
            department=mem.department,
            status=mem.status,
            joined_at=mem.joined_at,
        )
        for mem, usr in res.all()
    ]
    await redis_client.set_json(cache_key, [item.model_dump(mode="json") for item in items], ttl=120)
    return items


@router.patch("/{org_id}/members/{member_id}", response_model=MemberOut)
async def update_org_member(
    org_id: uuid.UUID,
    member_id: uuid.UUID,
    payload: MemberUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:write")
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
        mem.role = payload.role.strip()
    if payload.access_category is not None:
        mem.access_category = payload.access_category.strip()
    if payload.permissions is not None:
        mem.permissions = _sanitize_permissions(payload.permissions)
    if payload.department is not None:
        mem.department = payload.department.strip()
    if payload.status is not None:
        mem.status = payload.status

    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=current_user.id,
            action="member.updated",
            resource_type="membership",
            resource_id=str(mem.id),
            metadata_json={
                "role": mem.role,
                "access_category": mem.access_category,
                "status": mem.status,
            },
        )
    )
    await db.commit()
    await redis_client.delete(f"org:members:{org_id}")
    return MemberOut(
        id=mem.id,
        user_id=usr.id,
        full_name=usr.full_name,
        email=usr.email,
        role=mem.role,
        access_category=mem.access_category,
        permissions=sorted(resolve_effective_permissions(mem)),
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
    await require_org_member(org_id, current_user, db, required_permission="team:write")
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
    await redis_client.delete(f"org:members:{org_id}")


@router.get("/{org_id}/invitations", response_model=List[InvitationOut])
async def list_org_invitations(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:read")
    rows = (
        await db.execute(
            select(Invitation)
            .where(Invitation.organization_id == org_id)
            .order_by(Invitation.created_at.desc())
        )
    ).scalars().all()
    return [InvitationOut.model_validate(inv) for inv in rows]


async def _resolve_invite_access(
    db: AsyncSession,
    org_id: uuid.UUID,
    current_user: User,
    access_category: str,
    permissions: List[str] | None,
    save_as_category: bool,
    new_cat_name_raw: str | None,
    category_description: str | None,
) -> tuple[str, List[str]]:
    category_name = access_category.strip() or "Member"
    if permissions is not None:
        resolved_perms = _sanitize_permissions(permissions)
    elif category_name in PRESET_ACCESS_CATEGORIES:
        resolved_perms = list(PRESET_ACCESS_CATEGORIES[category_name]["permissions"])  # type: ignore[arg-type]
    else:
        custom_cat = (
            await db.execute(
                select(OrganizationAccessCategory).where(
                    OrganizationAccessCategory.organization_id == org_id,
                    OrganizationAccessCategory.name == category_name,
                )
            )
        ).scalar_one_or_none()
        if custom_cat is None:
            raise HTTPException(
                status_code=400,
                detail=f"Unknown access category '{category_name}'.",
            )
        resolved_perms = list(custom_cat.permissions)

    if save_as_category:
        new_cat_name = (new_cat_name_raw or "").strip()
        if not new_cat_name:
            raise HTTPException(
                status_code=400,
                detail="Please provide a category name when saving as a predefined access category.",
            )
        if new_cat_name in PRESET_ACCESS_CATEGORIES:
            raise HTTPException(
                status_code=400,
                detail=f"'{new_cat_name}' is already a built-in access category.",
            )
        dup_cat = (
            await db.execute(
                select(OrganizationAccessCategory).where(
                    OrganizationAccessCategory.organization_id == org_id,
                    OrganizationAccessCategory.name == new_cat_name,
                )
            )
        ).scalar_one_or_none()
        if dup_cat is None:
            db.add(
                OrganizationAccessCategory(
                    organization_id=org_id,
                    name=new_cat_name,
                    description=(category_description or "").strip(),
                    permissions=resolved_perms,
                    created_by=current_user.id,
                )
            )
        category_name = new_cat_name

    return category_name, resolved_perms


@router.post("/{org_id}/invitations", response_model=InvitationOut, status_code=status.HTTP_201_CREATED)
async def invite_member(
    org_id: uuid.UUID,
    payload: InviteMemberRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:write")
    await check_member_limit(org_id, db, additional_count=1, include_pending=True)
    org_res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = org_res.scalar_one()

    category_name, resolved_perms = await _resolve_invite_access(
        db,
        org_id,
        current_user,
        payload.access_category,
        payload.permissions,
        payload.save_as_category,
        payload.category_name,
        payload.category_description,
    )

    raw_token = generate_random_token()
    inv = Invitation(
        organization_id=org_id,
        email=payload.email.strip().lower(),
        role=payload.role.strip(),
        access_category=category_name,
        permissions=resolved_perms,
        department=payload.department.strip() or "General",
        token_hash=hash_token(raw_token),
        invited_by=current_user.id,
        status="pending",
        expires_at=datetime.now(timezone.utc) + timedelta(days=30),
    )
    db.add(inv)
    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=current_user.id,
            action="invitation.created",
            resource_type="invitation",
            metadata_json={"email": inv.email, "role": inv.role, "org": org.name},
        )
    )
    await db.commit()
    await db.refresh(inv)
    matched_users = (
        await db.execute(select(User.id).where(User.email == inv.email))
    ).scalars().all()
    if matched_users:
        await send_expo_push_notification(
            db,
            matched_users,
            "invitations",
            "New Organization Invitation",
            f"You were invited to {org.name} as {inv.role}.",
            {"organizationId": str(org.id)},
        )
    return InvitationOut.model_validate(inv)


@router.post(
    "/{org_id}/invitations/bulk",
    response_model=List[InvitationOut],
    status_code=status.HTTP_201_CREATED,
)
async def bulk_invite_members(
    org_id: uuid.UUID,
    payload: BulkInviteMemberRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="team:write")
    org = (await db.execute(select(Organization).where(Organization.id == org_id))).scalar_one()

    unique_emails = list(dict.fromkeys(e.strip().lower() for e in payload.emails if e.strip()))
    if not unique_emails:
        raise HTTPException(status_code=400, detail="Provide at least one valid email address.")
    await check_member_limit(
        org_id, db, additional_count=len(unique_emails), include_pending=True
    )

    category_name, resolved_perms = await _resolve_invite_access(
        db,
        org_id,
        current_user,
        payload.access_category,
        payload.permissions,
        payload.save_as_category,
        payload.category_name,
        payload.category_description,
    )

    created_invites: List[Invitation] = []
    role_clean = payload.role.strip()
    dept_clean = payload.department.strip() or "General"
    expires_at = datetime.now(timezone.utc) + timedelta(days=30)

    for email_addr in unique_emails:
        inv = Invitation(
            organization_id=org_id,
            email=email_addr,
            role=role_clean,
            access_category=category_name,
            permissions=resolved_perms,
            department=dept_clean,
            token_hash=hash_token(generate_random_token()),
            invited_by=current_user.id,
            status="pending",
            expires_at=expires_at,
        )
        db.add(inv)
        created_invites.append(inv)

    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=current_user.id,
            action="invitation.bulk_created",
            resource_type="invitation",
            metadata_json={"count": len(created_invites), "role": role_clean, "org": org.name},
        )
    )
    await db.commit()
    for inv in created_invites:
        await db.refresh(inv)
    matched_users = (
        await db.execute(select(User.id).where(User.email.in_(unique_emails)))
    ).scalars().all()
    if matched_users:
        await send_expo_push_notification(
            db,
            matched_users,
            "invitations",
            "New Organization Invitation",
            f"You were invited to {org.name} as {role_clean}.",
            {"organizationId": str(org.id)},
        )
    return [InvitationOut.model_validate(inv) for inv in created_invites]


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
        await check_member_limit(
            inv.organization_id, db, additional_count=1, include_pending=False
        )
        db.add(
            OrganizationMembership(
                organization_id=inv.organization_id,
                user_id=current_user.id,
                role=inv.role,
                access_category=inv.access_category,
                permissions=list(inv.permissions),
                department=inv.department,
                status="Active",
            )
        )
    inv.status = "accepted"
    inv.accepted_at = now
    await db.commit()
    await redis_client.delete(f"org:members:{inv.organization_id}")

    org_res = await db.execute(
        select(Organization).where(Organization.id == inv.organization_id)
    )
    org = org_res.scalar_one()
    return await _build_org_out(db, org, inv.role, list(inv.permissions))


# ==============================================================================
# ADMIN-CONFIGURED APPROVAL CATEGORIES (MULTI-LAYER FLOWS)
# ==============================================================================

@router.get("/{org_id}/approval-categories", response_model=List[ApprovalCategoryOut])
async def list_approval_categories(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="org:read")
    cache_key = f"org:categories:{org_id}"
    cached = await redis_client.get_json(cache_key)
    if isinstance(cached, list):
        return [ApprovalCategoryOut.model_validate(item) for item in cached]

    rows = (
        await db.execute(
            select(ApprovalCategory)
            .where(ApprovalCategory.organization_id == org_id)
            .order_by(ApprovalCategory.created_at.asc())
        )
    ).scalars().all()
    items = []
    for c in rows:
        pe_layers = list(c.post_event_layers or [])
        if c.post_event_report_required and not pe_layers and c.post_event_reviewer_user_id:
            pe_layers = [
                {
                    "layer_order": 1,
                    "layer_name": "Post-Event Report Review",
                    "approver_user_id": str(c.post_event_reviewer_user_id),
                    "approver_name": c.post_event_reviewer_name or "Assigned Reviewer",
                    "approver_role": c.post_event_reviewer_role or "Reviewer",
                    "department": "General",
                }
            ]
        items.append(
            ApprovalCategoryOut(
                id=c.id,
                organization_id=c.organization_id,
                name=c.name,
                layers=c.layers,
                post_event_report_required=bool(c.post_event_report_required),
                post_event_layers=pe_layers,
                post_event_reviewer_user_id=c.post_event_reviewer_user_id,
                post_event_reviewer_name=c.post_event_reviewer_name,
                post_event_reviewer_role=c.post_event_reviewer_role,
                created_at=c.created_at,
            )
        )
    await redis_client.set_json(cache_key, [item.model_dump(mode="json") for item in items], ttl=120)
    return items


@router.post(
    "/{org_id}/approval-categories",
    response_model=ApprovalCategoryOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_approval_category(
    org_id: uuid.UUID,
    payload: ApprovalCategoryCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="org:write")
    await check_workflow_limit(org_id, db)
    clean_name = payload.name.strip()
    if not payload.layers:
        raise HTTPException(
            status_code=400, detail="Approval category must have at least one layer."
        )

    dup = (
        await db.execute(
            select(ApprovalCategory).where(
                ApprovalCategory.organization_id == org_id,
                ApprovalCategory.name == clean_name,
            )
        )
    ).scalar_one_or_none()
    if dup is not None:
        raise HTTPException(
            status_code=409,
            detail=f"An approval category named '{clean_name}' already exists.",
        )

    approver_ids = [layer.approver_user_id for layer in payload.layers]
    if len(set(approver_ids)) != len(approver_ids):
        raise HTTPException(
            status_code=400,
            detail="No two approval layers can have the same approver.",
        )

    member_rows = (
        await db.execute(
            select(OrganizationMembership, User)
            .join(User, User.id == OrganizationMembership.user_id)
            .where(
                OrganizationMembership.organization_id == org_id,
                OrganizationMembership.status == "Active",
                OrganizationMembership.user_id.in_(approver_ids),
            )
        )
    ).all()
    member_map = {usr.id: (mem, usr) for mem, usr in member_rows}

    resolved_layers = []
    for idx, layer in enumerate(payload.layers, start=1):
        entry = member_map.get(layer.approver_user_id)
        if entry is None:
            raise HTTPException(
                status_code=400,
                detail=f"Selected approver for layer '{layer.layer_name}' is not an active member of this organization.",
            )
        mem, usr = entry
        resolved_layers.append(
            {
                "layer_order": idx,
                "layer_name": layer.layer_name.strip(),
                "approver_user_id": str(usr.id),
                "approver_name": usr.full_name,
                "approver_role": mem.role,
                "department": mem.department,
            }
        )

    resolved_post_event_layers: list[dict] = []
    post_event_reviewer_uid = None
    post_event_reviewer_name = None
    post_event_reviewer_role = None
    if payload.post_event_report_required:
        pe_inputs = list(payload.post_event_layers or [])
        if not pe_inputs and payload.post_event_reviewer_user_id is not None:
            pe_inputs = [
                ApprovalCategoryLayerInput(
                    layer_name="Post-Event Report Review",
                    approver_user_id=payload.post_event_reviewer_user_id,
                )
            ]
        if not pe_inputs:
            raise HTTPException(
                status_code=400,
                detail="Please add at least one post-event report review layer.",
            )
        for idx, pe_layer in enumerate(pe_inputs, start=1):
            pe_row = (
                await db.execute(
                    select(OrganizationMembership, User)
                    .join(User, User.id == OrganizationMembership.user_id)
                    .where(
                        OrganizationMembership.organization_id == org_id,
                        OrganizationMembership.status == "Active",
                        OrganizationMembership.user_id == pe_layer.approver_user_id,
                    )
                )
            ).first()
            if pe_row is None:
                raise HTTPException(
                    status_code=400,
                    detail=f"Post-event layer {idx} reviewer is not an active member of this organization.",
                )
            pe_mem, pe_usr = pe_row
            resolved_post_event_layers.append(
                {
                    "layer_order": idx,
                    "layer_name": pe_layer.layer_name.strip(),
                    "approver_user_id": str(pe_usr.id),
                    "approver_name": pe_usr.full_name,
                    "approver_role": pe_mem.role,
                    "department": pe_mem.department,
                }
            )
        first_pe = resolved_post_event_layers[0]
        post_event_reviewer_uid = uuid.UUID(first_pe["approver_user_id"])
        post_event_reviewer_name = first_pe["approver_name"]
        post_event_reviewer_role = first_pe["approver_role"]

    cat = ApprovalCategory(
        organization_id=org_id,
        name=clean_name,
        layers=resolved_layers,
        post_event_report_required=payload.post_event_report_required,
        post_event_layers=resolved_post_event_layers,
        post_event_reviewer_user_id=post_event_reviewer_uid,
        post_event_reviewer_name=post_event_reviewer_name,
        post_event_reviewer_role=post_event_reviewer_role,
        created_by=current_user.id,
    )
    db.add(cat)
    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=current_user.id,
            action="approval_category.created",
            resource_type="approval_category",
            metadata_json={"name": clean_name, "layers_count": len(resolved_layers)},
        )
    )
    await db.commit()
    await db.refresh(cat)
    await redis_client.delete(f"org:categories:{org_id}")
    return ApprovalCategoryOut(
        id=cat.id,
        organization_id=cat.organization_id,
        name=cat.name,
        layers=cat.layers,
        post_event_report_required=bool(cat.post_event_report_required),
        post_event_layers=cat.post_event_layers or [],
        post_event_reviewer_user_id=cat.post_event_reviewer_user_id,
        post_event_reviewer_name=cat.post_event_reviewer_name,
        post_event_reviewer_role=cat.post_event_reviewer_role,
        created_at=cat.created_at,
    )


@router.delete(
    "/{org_id}/approval-categories/{category_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_approval_category(
    org_id: uuid.UUID,
    category_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db, required_permission="org:write")
    row = (
        await db.execute(
            select(ApprovalCategory).where(
                ApprovalCategory.id == category_id,
                ApprovalCategory.organization_id == org_id,
            )
        )
    ).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Approval category not found")
    await db.delete(row)
    await db.commit()
    await redis_client.delete(f"org:categories:{org_id}")
