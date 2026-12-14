import uuid
from typing import Dict

from fastapi import APIRouter, Depends
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.permissions import get_current_user, require_org_member
from app.core.redis import redis_client
from app.modules.approvals.models import Approval
from app.modules.users.models import User

router = APIRouter(tags=["Metrics"])


class OrganizationMetricsOut(BaseModel):
    total_approvals: int
    pending_approvals: int
    approved_approvals: int
    rejected_approvals: int
    changes_requested_approvals: int
    completion_rate_pct: float
    rejection_rate_pct: float
    avg_approval_hours: float
    status_breakdown: Dict[str, int]


@router.get(
    "/organizations/{org_id}/metrics",
    response_model=OrganizationMetricsOut,
)
async def get_organization_metrics(
    org_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await require_org_member(org_id, current_user, db)

    cache_key = f"org:{org_id}:metrics"
    cached = await redis_client.get_json(cache_key)
    if cached:
        return OrganizationMetricsOut(**cached)

    approvals = list(
        (
            await db.execute(
                select(Approval).where(Approval.organization_id == org_id)
            )
        )
        .scalars()
        .all()
    )

    total = len(approvals)
    pending = sum(1 for a in approvals if a.status in ("submitted", "under_review"))
    approved = sum(1 for a in approvals if a.status == "approved")
    rejected = sum(1 for a in approvals if a.status == "rejected")
    changes_req = sum(1 for a in approvals if a.status == "changes_requested")
    draft = sum(1 for a in approvals if a.status == "draft")

    durations = [
        (a.updated_at - a.submitted_at).total_seconds() / 3600.0
        for a in approvals
        if a.status == "approved" and a.submitted_at is not None
    ]
    avg_hours = round(sum(durations) / len(durations), 1) if durations else 0.0

    result = OrganizationMetricsOut(
        total_approvals=total,
        pending_approvals=pending,
        approved_approvals=approved,
        rejected_approvals=rejected,
        changes_requested_approvals=changes_req,
        completion_rate_pct=round((approved / total) * 100.0, 1) if total else 0.0,
        rejection_rate_pct=round((rejected / total) * 100.0, 1) if total else 0.0,
        avg_approval_hours=avg_hours,
        status_breakdown={
            "draft": draft,
            "pending": pending,
            "changes_requested": changes_req,
            "approved": approved,
            "rejected": rejected,
        },
    )
    await redis_client.set_json(cache_key, result.model_dump(), ttl=120)
    return result
