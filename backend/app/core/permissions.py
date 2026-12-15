import uuid
from typing import Dict, Iterable, List

from fastapi import Depends, HTTPException, Request, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.security import decode_access_token
from app.modules.organizations.models import OrganizationMembership
from app.modules.users.models import User

bearer_scheme = HTTPBearer(auto_error=False)

# ==============================================================================
# FINE-GRAINED PERMISSION CATALOG & PREDEFINED ACCESS PRESETS
# ==============================================================================

PERMISSION_CATALOG: List[Dict[str, str]] = [
    {"key": "org:read", "group": "Organization", "label": "Read organization profile & rules", "mode": "read"},
    {"key": "org:write", "group": "Organization", "label": "Edit organization profile, rules & workflow", "mode": "write"},
    {"key": "org:delete", "group": "Organization", "label": "Delete organization workspace", "mode": "write"},
    {"key": "team:read", "group": "Team", "label": "View team members & invitations", "mode": "read"},
    {"key": "team:write", "group": "Team", "label": "Invite, edit & remove team members", "mode": "write"},
    {"key": "metrics:read", "group": "Metrics", "label": "View organization analytics & metrics", "mode": "read"},
    {"key": "approvals:read", "group": "Approvals", "label": "View all approvals & documents", "mode": "read"},
    {"key": "approvals:create", "group": "Approvals", "label": "Create & submit new approvals", "mode": "write"},
    {"key": "approvals:edit_own", "group": "Approvals", "label": "Edit own approvals, requirements & documents", "mode": "write"},
    {"key": "approvals:edit_any", "group": "Approvals", "label": "Directly edit any member's approval", "mode": "write"},
    {"key": "approvals:delete_own", "group": "Approvals", "label": "Delete own approvals", "mode": "write"},
    {"key": "approvals:approve_own_first", "group": "Approvals", "label": "Approve own approval as first step", "mode": "write"},
    {"key": "approvals:review", "group": "Approvals", "label": "Approve, reject & request changes on stages", "mode": "write"},
    {"key": "comments:read", "group": "Comments", "label": "View comments & activity thread", "mode": "read"},
    {"key": "comments:write", "group": "Comments", "label": "Post comments & remarks", "mode": "write"},
]

ALL_PERMISSION_KEYS = {p["key"] for p in PERMISSION_CATALOG}

PRESET_ACCESS_CATEGORIES: Dict[str, Dict[str, object]] = {
    "Admin": {
        "name": "Admin",
        "description": "Full access to read and edit organization settings, rules, and team. Cannot directly edit approvals—can only request changes via comments.",
        "permissions": [
            "org:read",
            "org:write",
            "org:delete",
            "team:read",
            "team:write",
            "metrics:read",
            "approvals:read",
            "comments:read",
            "comments:write",
        ],
    },
    "Verifier": {
        "name": "Verifier",
        "description": "Can approve, reject, or request changes on approvals and write comments. Cannot edit organization rules or modify approvals directly.",
        "permissions": [
            "org:read",
            "team:read",
            "metrics:read",
            "approvals:read",
            "approvals:review",
            "comments:read",
            "comments:write",
        ],
    },
    "Member": {
        "name": "Member",
        "description": "Can post approvals, approve own approval as first step, edit own approvals, and read everything. Cannot edit organization rules or team.",
        "permissions": [
            "org:read",
            "team:read",
            "metrics:read",
            "approvals:read",
            "approvals:create",
            "approvals:edit_own",
            "approvals:delete_own",
            "approvals:approve_own_first",
            "comments:read",
            "comments:write",
        ],
    },
}

ORG_ADMIN_ROLES = {"Administrator", "Dean Administration"}
ORG_REVIEWER_ROLES = {
    "Administrator",
    "Dean Administration",
    "Faculty Coordinator",
    "Department HOD",
    "Finance Officer",
}


def resolve_effective_permissions(membership: OrganizationMembership) -> set[str]:
    if membership.permissions:
        return set(membership.permissions)
    # Fallback for legacy memberships created before fine-grained permissions
    if membership.role in ORG_ADMIN_ROLES:
        return set(ALL_PERMISSION_KEYS)
    if membership.role in ORG_REVIEWER_ROLES:
        return set(PRESET_ACCESS_CATEGORIES["Verifier"]["permissions"])  # type: ignore[arg-type]
    return set(PRESET_ACCESS_CATEGORIES["Member"]["permissions"])  # type: ignore[arg-type]


async def get_current_user(
    request: Request,
    creds: HTTPAuthorizationCredentials | None = Depends(bearer_scheme),
    db: AsyncSession = Depends(get_db),
) -> User:
    raw_token = (
        creds.credentials
        if creds is not None and creds.credentials
        else request.cookies.get("ma_access_token")
    )
    if not raw_token:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    try:
        payload = decode_access_token(raw_token)
        user_id = uuid.UUID(payload["sub"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired access token",
        )

    result = await db.execute(select(User).where(User.id == user_id))
    user = result.scalar_one_or_none()
    if user is None or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="User account not found or inactive",
        )
    return user


async def require_org_member(
    org_id: uuid.UUID,
    user: User,
    db: AsyncSession,
    allowed_roles: Iterable[str] | None = None,
    required_permission: str | None = None,
) -> OrganizationMembership:
    result = await db.execute(
        select(OrganizationMembership).where(
            OrganizationMembership.organization_id == org_id,
            OrganizationMembership.user_id == user.id,
            OrganizationMembership.status == "Active",
        )
    )
    membership = result.scalar_one_or_none()
    if membership is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You do not have access to this organization",
        )

    perms = resolve_effective_permissions(membership)

    if required_permission is not None:
        if required_permission not in perms:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Missing required permission: {required_permission}",
            )
    elif allowed_roles is not None and membership.role not in set(allowed_roles):
        # Also allow if user has org:write / team:write for admin routes
        if not ({"org:write", "team:write"} & perms):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Insufficient organization permissions for this action",
            )
    return membership
