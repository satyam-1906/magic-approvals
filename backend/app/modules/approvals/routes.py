import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import List, Optional

from fastapi import APIRouter, Body, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import Response
from sqlalchemy import or_, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.permissions import (
    ORG_ADMIN_ROLES,
    get_current_user,
    require_org_member,
    resolve_effective_permissions,
)
from app.core.redis import redis_client
from app.core.security import (
    compute_sha256_hex,
    decrypt_document_envelope,
    encrypt_document_envelope,
    verify_password,
)
from app.integrations.aws_s3.service import (
    get_storage_backend,
    validate_finance_bill_file,
    validate_upload_file,
)
from app.modules.approvals.export_service import build_approval_export_pdf
from app.modules.subscriptions.entitlements import check_and_record_approval_usage
from app.integrations.gemini.vlm_service import extract_approval_document
from app.modules.approvals.extraction_schemas import DocumentExtractionResult
from app.modules.approvals.models import (
    ActivityLog,
    Approval,
    ApprovalDecision,
    ApprovalDocument,
    ApprovalWorkflowStep,
    Comment,
    DecisionVerificationChallenge,
    ExtractedRequirement,
)
from app.modules.approvals.schemas import (
    ActivityOut,
    ApprovalCreateRequest,
    ApprovalDetailOut,
    ApprovalSummaryListItem,
    ApprovalUpdateRequest,
    CancelApprovalRequest,
    CommentCreateRequest,
    CommentOut,
    DecisionRequest,
    DocumentOut,
    ReassignReviewerRequest,
    RequirementCreateRequest,
    RequirementOut,
    RequirementUpdateRequest,
    SignatureOut,
    VerificationChallengeCompleteRequest,
    VerificationChallengeCreateRequest,
    VerificationChallengeOut,
    WorkflowStepInput,
    WorkflowStepOut,
)
from app.modules.approvals.service import (
    record_post_event_report_decision,
    record_workflow_decision,
    submit_or_resubmit_approval,
)
from app.modules.notifications.models import AuditLog, Notification
from app.modules.notifications.push_service import send_expo_push_notification
from app.modules.organizations.models import (
    ApprovalCategory,
    Organization,
    OrganizationSettings,
)
from app.modules.signatures.models import DigitalSignature
from app.modules.users.models import User

router = APIRouter(tags=["Approvals"])


async def _require_approval_edit_permission(
    apr: Approval, user: User, db: AsyncSession
):
    membership = await require_org_member(apr.organization_id, user, db)
    if apr.status in ("approved", "rejected", "cancelled"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This approval is finalized and locked. No further edits are allowed.",
        )
    if apr.created_by != user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the approval owner can edit this approval or add requirements and documents.",
        )
    perms = resolve_effective_permissions(membership)
    if "approvals:edit_own" in perms or "approvals:edit_any" in perms:
        return membership
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="You do not have permission to edit this approval.",
    )


def _is_post_event_report_active(apr: Approval) -> bool:
    """Post-event report upload activates once approved and today >= event_date."""
    if not apr.post_event_report_required or apr.status != "approved":
        return False
    raw = (apr.event_date or "").strip()
    if not raw or raw.upper() == "TBD":
        return False
    parsed_date = None
    for fmt in ("%Y-%m-%d", "%d %b %Y", "%d %B %Y", "%d/%m/%Y", "%d-%m-%Y"):
        try:
            parsed_date = datetime.strptime(raw, fmt).date()
            break
        except ValueError:
            continue
    if parsed_date is None:
        return False
    return datetime.now(timezone.utc).date() >= parsed_date


async def _load_approval_or_404(db: AsyncSession, approval_id: uuid.UUID) -> Approval:
    res = await db.execute(select(Approval).where(Approval.id == approval_id))
    apr = res.scalar_one_or_none()
    if apr is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    return apr


async def _build_approval_detail(db: AsyncSession, apr: Approval) -> ApprovalDetailOut:
    org_res = await db.execute(
        select(Organization).where(Organization.id == apr.organization_id)
    )
    org = org_res.scalar_one()
    owner_res = await db.execute(select(User).where(User.id == apr.created_by))
    owner = owner_res.scalar_one()

    all_steps = list(
        (
            await db.execute(
                select(ApprovalWorkflowStep)
                .where(ApprovalWorkflowStep.approval_id == apr.id)
                .order_by(
                    ApprovalWorkflowStep.step_order.asc(),
                    ApprovalWorkflowStep.parallel_group.asc(),
                )
            )
        )
        .scalars()
        .all()
    )
    steps = [s for s in all_steps if getattr(s, "stage_type", "approval") != "post_event_report"]
    post_event_steps = [s for s in all_steps if getattr(s, "stage_type", "approval") == "post_event_report"]
    reqs = list(
        (
            await db.execute(
                select(ExtractedRequirement)
                .where(ExtractedRequirement.approval_id == apr.id)
                .order_by(ExtractedRequirement.created_at.asc())
            )
        )
        .scalars()
        .all()
    )
    docs = list(
        (
            await db.execute(
                select(ApprovalDocument)
                .where(ApprovalDocument.approval_id == apr.id)
                .order_by(ApprovalDocument.version.desc())
            )
        )
        .scalars()
        .all()
    )
    comment_rows = (
        await db.execute(
            select(Comment, User.full_name)
            .join(User, User.id == Comment.author_id)
            .where(Comment.approval_id == apr.id)
            .order_by(Comment.created_at.asc())
        )
    ).all()
    activity = list(
        (
            await db.execute(
                select(ActivityLog)
                .where(ActivityLog.approval_id == apr.id)
                .order_by(ActivityLog.created_at.asc())
            )
        )
        .scalars()
        .all()
    )
    sig_rows = (
        await db.execute(
            select(DigitalSignature, User.full_name)
            .join(User, User.id == DigitalSignature.signer_id)
            .where(DigitalSignature.approval_id == apr.id)
            .order_by(DigitalSignature.created_at.asc())
        )
    ).all()

    return ApprovalDetailOut(
        id=apr.id,
        request_code=apr.request_code,
        organization_id=apr.organization_id,
        organization_name=org.name,
        created_by=apr.created_by,
        owner_name=owner.full_name,
        owner_deleted=bool(owner.is_deleted or not owner.is_active),
        title=apr.title,
        category_name=apr.category_name,
        event_type=apr.event_type,
        event_date=apr.event_date,
        venue=apr.venue,
        status=apr.status,
        finance_required=bool(apr.finance_required),
        post_event_report_required=bool(apr.post_event_report_required),
        post_event_report_status=apr.post_event_report_status or "not_required",
        post_event_report_active=_is_post_event_report_active(apr),
        post_event_reviewer_user_id=apr.post_event_reviewer_user_id,
        post_event_reviewer_name=apr.post_event_reviewer_name,
        post_event_reviewer_role=apr.post_event_reviewer_role,
        post_event_report_comment=apr.post_event_report_comment,
        summary_json=apr.summary_json,
        important_dates=apr.important_dates,
        current_version=apr.current_version,
        submitted_at=apr.submitted_at,
        created_at=apr.created_at,
        updated_at=apr.updated_at,
        steps=[WorkflowStepOut.model_validate(s) for s in steps],
        post_event_steps=[WorkflowStepOut.model_validate(s) for s in post_event_steps],
        requirements=[RequirementOut.model_validate(r) for r in reqs],
        documents=[DocumentOut.model_validate(d) for d in docs],
        comments=[
            CommentOut(
                id=c.id,
                approval_id=c.approval_id,
                author_id=c.author_id,
                author_name=author_name,
                parent_id=c.parent_id,
                body=c.body,
                created_at=c.created_at,
            )
            for c, author_name in comment_rows
        ],
        activity=[ActivityOut.model_validate(a) for a in activity],
        signatures=[
            SignatureOut(
                id=s.id,
                approval_id=s.approval_id,
                signer_id=s.signer_id,
                signer_name=signer_name,
                document_hash=s.document_hash,
                document_version=s.document_version,
                decision_value=s.decision_value,
                signed_at_iso=s.signed_at_iso,
                payload_sha256=s.payload_sha256,
                algorithm=s.algorithm,
                created_at=s.created_at,
            )
            for s, signer_name in sig_rows
        ],
    )


@router.get(
    "/organizations/{org_id}/approvals",
    response_model=List[ApprovalSummaryListItem],
)
async def list_org_approvals(
    org_id: uuid.UUID,
    search: Optional[str] = Query(default=None),
    status_filter: Optional[str] = Query(default=None, alias="status"),
    sort: str = Query(default="updated_desc"),
    limit: int = Query(default=50, ge=1, le=200),
    offset: int = Query(default=0, ge=0),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(org_id, current_user, db)
    perms = resolve_effective_permissions(membership)
    org_res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = org_res.scalar_one()

    stmt = (
        select(Approval, User.full_name)
        .join(User, User.id == Approval.created_by)
        .where(Approval.organization_id == org_id)
    )
    # Drafts are private to their author (and org admins) until published
    if "org:write" not in perms and "approvals:edit_any" not in perms:
        stmt = stmt.where(
            or_(Approval.status != "draft", Approval.created_by == current_user.id)
        )
    if status_filter and status_filter != "all":
        stmt = stmt.where(Approval.status == status_filter)
    if search:
        pat = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Approval.title.ilike(pat),
                Approval.request_code.ilike(pat),
                User.full_name.ilike(pat),
            )
        )

    if sort == "title_asc":
        stmt = stmt.order_by(Approval.title.asc())
    elif sort == "status":
        stmt = stmt.order_by(Approval.status.asc(), Approval.updated_at.desc())
    else:
        stmt = stmt.order_by(Approval.updated_at.desc())

    stmt = stmt.offset(offset).limit(limit)
    rows = (await db.execute(stmt)).all()

    items: List[ApprovalSummaryListItem] = []
    for apr, owner_name in rows:
        cur_res = await db.execute(
            select(ApprovalWorkflowStep)
            .where(
                ApprovalWorkflowStep.approval_id == apr.id,
                ApprovalWorkflowStep.status.in_(["current", "changes_requested"]),
            )
            .limit(1)
        )
        cur_step = cur_res.scalar_one_or_none()
        items.append(
            ApprovalSummaryListItem(
                id=apr.id,
                request_code=apr.request_code,
                organization_id=apr.organization_id,
                organization_name=org.name,
                title=apr.title,
                category_name=apr.category_name,
                event_type=apr.event_type,
                event_date=apr.event_date,
                venue=apr.venue,
                status=apr.status,
                finance_required=bool(apr.finance_required),
                post_event_report_required=bool(apr.post_event_report_required),
                post_event_report_status=apr.post_event_report_status or "not_required",
                owner_name=owner_name,
                current_reviewer=(
                    f"{cur_step.reviewer_name} ({cur_step.reviewer_role})"
                    if cur_step
                    else None
                ),
                submitted_at=apr.submitted_at,
                updated_at=apr.updated_at,
            )
        )
    return items


@router.post(
    "/organizations/{org_id}/approvals",
    response_model=ApprovalDetailOut,
    status_code=status.HTTP_201_CREATED,
)
async def create_approval(
    org_id: uuid.UUID,
    payload: ApprovalCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    membership = await require_org_member(
        org_id, current_user, db, required_permission="approvals:create"
    )
    org_res = await db.execute(select(Organization).where(Organization.id == org_id))
    org = org_res.scalar_one()

    selected_category: Optional[ApprovalCategory] = None
    if payload.category_id is not None:
        selected_category = (
            await db.execute(
                select(ApprovalCategory).where(
                    ApprovalCategory.id == payload.category_id,
                    ApprovalCategory.organization_id == org_id,
                )
            )
        ).scalar_one_or_none()
        if selected_category is None:
            raise HTTPException(
                status_code=400,
                detail="Selected approval category does not exist in this organization.",
            )

    request_code = f"MA-2026-{secrets.randbelow(8999) + 1000}"
    apr = Approval(
        request_code=request_code,
        organization_id=org_id,
        created_by=current_user.id,
        title=payload.title.strip(),
        category_id=selected_category.id if selected_category else None,
        category_name=selected_category.name if selected_category else None,
        event_type=payload.event_type.strip(),
        event_date=payload.event_date.strip(),
        venue=payload.venue.strip(),
        status="draft",
        finance_required=bool(payload.finance_required),
        post_event_report_required=bool(selected_category.post_event_report_required) if selected_category else False,
        post_event_report_status=(
            "pending_submission"
            if selected_category and selected_category.post_event_report_required
            else "not_required"
        ),
        post_event_reviewer_user_id=(
            selected_category.post_event_reviewer_user_id if selected_category else None
        ),
        post_event_reviewer_name=(
            selected_category.post_event_reviewer_name if selected_category else None
        ),
        post_event_reviewer_role=(
            selected_category.post_event_reviewer_role if selected_category else None
        ),
        summary_json=payload.summary_json,
        important_dates=payload.important_dates,
    )
    db.add(apr)
    await db.flush()

    if selected_category is not None:
        for layer in selected_category.layers:
            db.add(
                ApprovalWorkflowStep(
                    approval_id=apr.id,
                    step_order=int(layer["layer_order"]),
                    stage_type="approval",
                    reviewer_user_id=uuid.UUID(layer["approver_user_id"]),
                    reviewer_name=layer["approver_name"],
                    reviewer_role=f"{layer['layer_name']} ({layer['approver_role']})",
                    department=layer.get("department", "General"),
                    status="pending",
                )
            )
        if selected_category.post_event_report_required:
            pe_layers = list(selected_category.post_event_layers or [])
            if not pe_layers and selected_category.post_event_reviewer_user_id:
                pe_layers = [
                    {
                        "layer_order": 1,
                        "layer_name": "Post-Event Report Review",
                        "approver_user_id": str(selected_category.post_event_reviewer_user_id),
                        "approver_name": selected_category.post_event_reviewer_name or "Assigned Reviewer",
                        "approver_role": selected_category.post_event_reviewer_role or "Reviewer",
                        "department": "General",
                    }
                ]
            for pe_idx, pe_layer in enumerate(pe_layers, start=1):
                db.add(
                    ApprovalWorkflowStep(
                        approval_id=apr.id,
                        step_order=1000 + pe_idx,
                        stage_type="post_event_report",
                        reviewer_user_id=uuid.UUID(pe_layer["approver_user_id"]),
                        reviewer_name=pe_layer["approver_name"],
                        reviewer_role=f"{pe_layer['layer_name']} ({pe_layer['approver_role']})",
                        department=pe_layer.get("department", "General"),
                        status="pending",
                    )
                )
    elif payload.workflow_steps:
        for s in payload.workflow_steps:
            db.add(
                ApprovalWorkflowStep(
                    approval_id=apr.id,
                    step_order=s.step_order,
                    parallel_group=s.parallel_group,
                    is_parallel=s.is_parallel,
                    reviewer_user_id=s.reviewer_user_id,
                    reviewer_name=s.reviewer_name,
                    reviewer_role=s.reviewer_role,
                    department=s.department,
                    status="pending",
                )
            )
    else:
        for idx, role_name in enumerate(org.workflow_template, start=1):
            db.add(
                ApprovalWorkflowStep(
                    approval_id=apr.id,
                    step_order=idx,
                    reviewer_user_id=current_user.id if idx == 1 else None,
                    reviewer_name=current_user.full_name if idx == 1 else f"Assigned {role_name}",
                    reviewer_role=role_name,
                    department=current_user.department if idx == 1 else "Institutional Review",
                    status="pending",
                )
            )

    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="created",
            message=f"Created approval thread {request_code}.",
            is_formal_decision=False,
        )
    )
    if payload.submit_immediately:
        await check_and_record_approval_usage(org_id, db)
    await db.commit()

    if payload.submit_immediately:
        await submit_or_resubmit_approval(db, apr, current_user, membership.role, False)

    await db.refresh(apr)
    await redis_client.delete(f"org:{org_id}:metrics")
    return await _build_approval_detail(db, apr)


@router.get("/approvals/{approval_id}", response_model=ApprovalDetailOut)
async def get_approval_detail(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    perms = resolve_effective_permissions(membership)
    if (
        apr.status == "draft"
        and apr.created_by != current_user.id
        and "org:write" not in perms
        and "approvals:edit_any" not in perms
    ):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This approval is still a draft and has not been published yet.",
        )
    return await _build_approval_detail(db, apr)


@router.patch("/approvals/{approval_id}", response_model=ApprovalDetailOut)
async def update_approval(
    approval_id: uuid.UUID,
    payload: ApprovalUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    await _require_approval_edit_permission(apr, current_user, db)

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(apr, k, v)
    await db.commit()
    await db.refresh(apr)
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/submit", response_model=ApprovalDetailOut)
async def submit_approval(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await _require_approval_edit_permission(apr, current_user, db)
    if apr.submitted_at is None:
        await check_and_record_approval_usage(apr.organization_id, db)
    await submit_or_resubmit_approval(db, apr, current_user, membership.role, is_resubmit=False)
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/resubmit", response_model=ApprovalDetailOut)
async def resubmit_approval(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await _require_approval_edit_permission(apr, current_user, db)
    await submit_or_resubmit_approval(db, apr, current_user, membership.role, is_resubmit=True)
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/cancel", response_model=ApprovalDetailOut)
async def cancel_approval(
    approval_id: uuid.UUID,
    payload: Optional[CancelApprovalRequest] = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    if apr.created_by != current_user.id:
        raise HTTPException(
            status_code=403,
            detail="Only the approval owner can cancel this approval.",
        )
    if apr.status == "cancelled":
        raise HTTPException(status_code=400, detail="Approval is already cancelled.")
    if apr.status == "rejected":
        raise HTTPException(status_code=400, detail="Rejected approvals cannot be cancelled.")

    reason_text = payload.reason.strip() if payload and payload.reason else ""
    if apr.status == "approved" and not reason_text:
        raise HTTPException(
            status_code=400,
            detail="A cancellation reason is required for an approved request.",
        )

    apr.status = "cancelled"
    log_msg = (
        f"Cancelled by owner ({current_user.full_name}). Reason: {reason_text}"
        if reason_text
        else f"Cancelled by owner ({current_user.full_name})."
    )
    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="cancelled",
            message=log_msg,
            is_formal_decision=True,
        )
    )

    # Notify everyone linked to the approval flow (assigned reviewers & commenters)
    step_rows = (
        await db.execute(
            select(ApprovalWorkflowStep.reviewer_user_id).where(
                ApprovalWorkflowStep.approval_id == apr.id,
                ApprovalWorkflowStep.reviewer_user_id.is_not(None),
            )
        )
    ).scalars().all()
    commenter_rows = (
        await db.execute(
            select(Comment.author_id).where(Comment.approval_id == apr.id)
        )
    ).scalars().all()

    linked_user_ids = {uid for uid in [*step_rows, *commenter_rows] if uid and uid != current_user.id}
    notif_body = (
        f"{apr.request_code} ({apr.title}) was cancelled by {current_user.full_name}. Reason: {reason_text}"
        if reason_text
        else f"{apr.request_code} ({apr.title}) was cancelled by {current_user.full_name}."
    )
    for uid in linked_user_ids:
        db.add(
            Notification(
                user_id=uid,
                organization_id=apr.organization_id,
                title="Approval Cancelled by Owner",
                body=notif_body,
                link=f"/org/{apr.organization_id}/approvals/{apr.id}",
            )
        )

    await db.commit()
    if linked_user_ids:
        await send_expo_push_notification(
            db,
            linked_user_ids,
            "approval_changes",
            "Approval Cancelled by Owner",
            notif_body,
            {"approvalId": str(apr.id), "organizationId": str(apr.organization_id)},
        )
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/take-ownership", response_model=ApprovalDetailOut)
async def take_approval_ownership(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Allow an organization admin to take over ownership of an approval whose
    original owner account has been deleted/anonymised (e.g. so approved requests
    can still be cancelled if needed).
    """
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    perms = resolve_effective_permissions(membership)
    is_admin = (
        membership.access_category == "Admin"
        or "org:write" in perms
        or "org:delete" in perms
    )
    if not is_admin:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only an organization admin can take over approval ownership.",
        )

    owner_res = await db.execute(select(User).where(User.id == apr.created_by))
    owner = owner_res.scalar_one()
    if not (owner.is_deleted or not owner.is_active):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Cannot take over ownership while the current owner's account is active.",
        )

    apr.created_by = current_user.id
    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="ownership_transferred",
            message=f"Organization admin {current_user.full_name} took over ownership from Deleted user.",
            is_formal_decision=False,
        )
    )
    await db.commit()
    return await _build_approval_detail(db, apr)


@router.delete("/approvals/{approval_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_approval(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    perms = resolve_effective_permissions(membership)

    if apr.status == "approved":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Approved approvals are locked and cannot be deleted; only cancellation is permitted.",
        )

    if apr.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the approval owner who created this approval can delete it.",
        )
    if "approvals:delete_own" not in perms:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Missing required permission: approvals:delete_own",
        )

    docs = (
        await db.execute(
            select(ApprovalDocument).where(ApprovalDocument.approval_id == apr.id)
        )
    ).scalars().all()
    if docs:
        storage, _ = get_storage_backend()
        for doc in docs:
            try:
                storage.delete(doc.storage_key)
            except Exception:
                pass

    org_id = apr.organization_id
    db.add(
        AuditLog(
            organization_id=org_id,
            actor_user_id=current_user.id,
            action="approval.deleted",
            resource_type="approval",
            resource_id=str(apr.id),
            metadata_json={"request_code": apr.request_code, "title": apr.title},
        )
    )
    await db.delete(apr)
    await db.commit()
    await redis_client.delete(f"org:{org_id}:metrics")


@router.put("/approvals/{approval_id}/workflow", response_model=List[WorkflowStepOut])
async def configure_workflow(
    approval_id: uuid.UUID,
    steps: List[WorkflowStepInput],
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    await require_org_member(apr.organization_id, current_user, db, ORG_ADMIN_ROLES)
    if apr.status != "draft":
        raise HTTPException(status_code=400, detail="Workflow can only be replaced while in draft")

    existing = (
        await db.execute(
            select(ApprovalWorkflowStep).where(
                ApprovalWorkflowStep.approval_id == apr.id,
                ApprovalWorkflowStep.stage_type != "post_event_report",
            )
        )
    ).scalars().all()
    for row in existing:
        await db.delete(row)
    await db.flush()

    created: List[ApprovalWorkflowStep] = []
    for s in steps:
        row = ApprovalWorkflowStep(
            approval_id=apr.id,
            step_order=s.step_order,
            parallel_group=s.parallel_group,
            is_parallel=s.is_parallel,
            reviewer_user_id=s.reviewer_user_id,
            reviewer_name=s.reviewer_name,
            reviewer_role=s.reviewer_role,
            department=s.department,
            status="pending",
        )
        db.add(row)
        created.append(row)
    await db.commit()
    for r in created:
        await db.refresh(r)
    return [WorkflowStepOut.model_validate(r) for r in created]


def _verify_reviewer_passcode(user: User, passcode: str) -> None:
    if not user.reviewer_passcode_hash:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Please set your 6-digit reviewer passcode before reviewing approvals.",
        )
    if not verify_password(passcode, user.reviewer_passcode_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid 6-digit reviewer passcode.",
        )


@router.post("/approvals/{approval_id}/approve", response_model=ApprovalDetailOut)
async def approve_step(
    approval_id: uuid.UUID,
    payload: DecisionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _verify_reviewer_passcode(current_user, payload.passcode)
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    await record_workflow_decision(db, apr, current_user, membership, "approved", payload.comment)
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/reject", response_model=ApprovalDetailOut)
async def reject_step(
    approval_id: uuid.UUID,
    payload: DecisionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _verify_reviewer_passcode(current_user, payload.passcode)
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    await record_workflow_decision(db, apr, current_user, membership, "rejected", payload.comment)
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/request-changes", response_model=ApprovalDetailOut)
async def request_changes_step(
    approval_id: uuid.UUID,
    payload: DecisionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _verify_reviewer_passcode(current_user, payload.passcode)
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    await record_workflow_decision(
        db, apr, current_user, membership, "changes_requested", payload.comment
    )
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/reassign", response_model=WorkflowStepOut)
async def reassign_reviewer(
    approval_id: uuid.UUID,
    payload: ReassignReviewerRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db, ORG_ADMIN_ROLES)

    res = await db.execute(
        select(ApprovalWorkflowStep).where(
            ApprovalWorkflowStep.id == payload.step_id,
            ApprovalWorkflowStep.approval_id == apr.id,
        )
    )
    step = res.scalar_one_or_none()
    if step is None:
        raise HTTPException(status_code=404, detail="Workflow step not found")

    step.reviewer_user_id = payload.reviewer_user_id
    step.reviewer_name = payload.reviewer_name
    if payload.reviewer_role:
        step.reviewer_role = payload.reviewer_role
    if payload.department:
        step.department = payload.department

    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="assigned",
            message=f"Reassigned stage {step.step_order} ({step.reviewer_role}) to {step.reviewer_name}.",
            is_formal_decision=False,
        )
    )
    await db.commit()
    await db.refresh(step)
    return WorkflowStepOut.model_validate(step)


# ==============================================================================
# REQUIREMENTS
# ==============================================================================

@router.post(
    "/approvals/{approval_id}/requirements",
    response_model=RequirementOut,
    status_code=status.HTTP_201_CREATED,
)
async def add_requirement(
    approval_id: uuid.UUID,
    payload: RequirementCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    await _require_approval_edit_permission(apr, current_user, db)
    req = ExtractedRequirement(approval_id=apr.id, **payload.model_dump())
    db.add(req)
    await db.commit()
    await db.refresh(req)
    return RequirementOut.model_validate(req)


@router.patch("/approvals/{approval_id}/requirements/{req_id}", response_model=RequirementOut)
async def update_requirement(
    approval_id: uuid.UUID,
    req_id: uuid.UUID,
    payload: RequirementUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    await _require_approval_edit_permission(apr, current_user, db)
    res = await db.execute(
        select(ExtractedRequirement).where(
            ExtractedRequirement.id == req_id,
            ExtractedRequirement.approval_id == apr.id,
        )
    )
    req = res.scalar_one_or_none()
    if req is None:
        raise HTTPException(status_code=404, detail="Requirement not found")

    for k, v in payload.model_dump(exclude_unset=True).items():
        setattr(req, k, v)
    await db.commit()
    await db.refresh(req)
    return RequirementOut.model_validate(req)


# ==============================================================================
# COMMENTS & ACTIVITY
# ==============================================================================

@router.post(
    "/approvals/{approval_id}/comments",
    response_model=CommentOut,
    status_code=status.HTTP_201_CREATED,
)
async def post_comment(
    approval_id: uuid.UUID,
    payload: CommentCreateRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(
        apr.organization_id, current_user, db, required_permission="comments:write"
    )
    comment = Comment(
        approval_id=apr.id,
        author_id=current_user.id,
        parent_id=payload.parent_id,
        body=payload.body.strip(),
    )
    db.add(comment)
    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="commented",
            message=payload.body.strip(),
            is_formal_decision=False,
        )
    )
    await db.commit()
    await db.refresh(comment)
    await _notify_linked_users_push(
        db,
        apr,
        current_user.id,
        f"New comment on {apr.request_code}",
        f"{current_user.full_name}: {comment.body[:100]}",
    )
    return CommentOut(
        id=comment.id,
        approval_id=comment.approval_id,
        author_id=comment.author_id,
        author_name=current_user.full_name,
        parent_id=comment.parent_id,
        body=comment.body,
        created_at=comment.created_at,
    )


# ==============================================================================
# DOCUMENTS (AWS S3 + AES-256-GCM ENVELOPE ENCRYPTION)
# ==============================================================================

async def _notify_linked_users_push(
    db: AsyncSession,
    apr: Approval,
    exclude_user_id: uuid.UUID,
    title: str,
    body: str,
) -> None:
    step_uids = (
        await db.execute(
            select(ApprovalWorkflowStep.reviewer_user_id).where(
                ApprovalWorkflowStep.approval_id == apr.id,
                ApprovalWorkflowStep.reviewer_user_id.is_not(None),
            )
        )
    ).scalars().all()
    targets = {apr.created_by, *[uid for uid in step_uids if uid]} - {exclude_user_id}
    if targets:
        await send_expo_push_notification(
            db,
            targets,
            "approval_changes",
            title,
            body,
            {"approvalId": str(apr.id), "organizationId": str(apr.organization_id)},
        )


def _is_unset_value(val: Optional[str], placeholders: tuple[str, ...]) -> bool:
    if val is None:
        return True
    cleaned = str(val).strip()
    return not cleaned or cleaned in placeholders


async def _apply_non_overwriting_extraction(
    db: AsyncSession,
    apr: Approval,
    extraction: DocumentExtractionResult,
    actor: User,
    actor_role: str,
) -> None:
    ed = extraction.event_details
    if ed.title and _is_unset_value(apr.title, ("Untitled", "Untitled Approval")):
        apr.title = ed.title.strip()[:240]
    if ed.event_type and _is_unset_value(apr.event_type, ("Institutional Event",)):
        apr.event_type = ed.event_type.strip()[:100]
    if ed.event_date and _is_unset_value(apr.event_date, ("TBD", "Not specified")):
        apr.event_date = ed.event_date.strip()[:100]
    if ed.venue and _is_unset_value(apr.venue, ("Not specified",)):
        apr.venue = ed.venue.strip()[:200]

    summary = dict(apr.summary_json or {})
    sum_data = extraction.summary.model_dump()
    for key, val in sum_data.items():
        if not val:
            continue
        existing = summary.get(key)
        if existing is None or (isinstance(existing, str) and _is_unset_value(existing, ("Not specified",))) or (isinstance(existing, list) and len(existing) == 0):
            summary[key] = val
    apr.summary_json = summary

    if extraction.important_dates and not apr.important_dates:
        apr.important_dates = [d.model_dump() for d in extraction.important_dates]

    existing_reqs = (
        await db.execute(
            select(ExtractedRequirement).where(ExtractedRequirement.approval_id == apr.id)
        )
    ).scalars().all()
    existing_keys = {(r.category, r.label.strip().lower()) for r in existing_reqs}

    added_count = 0
    for req in extraction.requirements:
        key = (req.category, req.label.strip().lower())
        if key in existing_keys:
            continue
        existing_keys.add(key)
        db.add(
            ExtractedRequirement(
                approval_id=apr.id,
                category=req.category,
                label=req.label.strip()[:200],
                value=req.value.strip()[:1000],
                quantity=req.quantity,
                estimated_cost=req.estimated_cost,
                responsible_department=req.responsible_department,
                source_reference=req.source_reference or "Extracted by Gemini VLM",
                notes=req.notes,
            )
        )
        added_count += 1

    if added_count > 0 or extraction.model_used:
        db.add(
            ActivityLog(
                approval_id=apr.id,
                actor_id=actor.id,
                actor_name=actor.full_name,
                actor_role=actor_role,
                event_type="extracted",
                message=(
                    f"Auto-filled missing details and {added_count} requirements using "
                    f"{extraction.model_used or 'Gemini VLM'}."
                ),
                is_formal_decision=False,
            )
        )


@router.post("/approvals/extract-document", response_model=DocumentExtractionResult)
async def extract_document_preview(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    raw_bytes = await file.read()
    mime = file.content_type or "application/pdf"
    validate_upload_file(mime, len(raw_bytes))
    extracted = await extract_approval_document(raw_bytes, mime)
    if extracted is None:
        return DocumentExtractionResult()
    return extracted


@router.post(
    "/approvals/{approval_id}/documents",
    response_model=DocumentOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_approval_document(
    approval_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await _require_approval_edit_permission(apr, current_user, db)

    raw_bytes = await file.read()
    mime = file.content_type or "application/pdf"
    validate_upload_file(mime, len(raw_bytes))

    org_settings = (
        await db.execute(
            select(OrganizationSettings).where(
                OrganizationSettings.organization_id == apr.organization_id
            )
        )
    ).scalar_one_or_none()
    should_encrypt = org_settings.encrypt_confidential_documents if org_settings else True

    if should_encrypt:
        stored_bytes, wrapped_dek, sha256_hex = encrypt_document_envelope(raw_bytes)
    else:
        stored_bytes = raw_bytes
        wrapped_dek = None
        sha256_hex = compute_sha256_hex(raw_bytes)

    existing_docs = (
        await db.execute(
            select(ApprovalDocument).where(ApprovalDocument.approval_id == apr.id)
        )
    ).scalars().all()
    next_version = len(existing_docs) + 1

    storage, provider_name = get_storage_backend()
    safe_name = (file.filename or "document.pdf").replace(" ", "_")
    storage_key = f"orgs/{apr.organization_id}/approvals/{apr.id}/v{next_version}_{safe_name}"
    storage.put_bytes(storage_key, stored_bytes, mime)

    doc = ApprovalDocument(
        approval_id=apr.id,
        organization_id=apr.organization_id,
        uploaded_by=current_user.id,
        version=next_version,
        filename=file.filename or "document.pdf",
        mime_type=mime,
        size_bytes=len(raw_bytes),
        sha256_hash=sha256_hex,
        storage_provider=provider_name,
        storage_key=storage_key,
        is_encrypted=should_encrypt,
        wrapped_dek_b64=wrapped_dek,
    )
    db.add(doc)
    apr.current_version = next_version
    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="uploaded",
            message=f"Uploaded document v{next_version}: {doc.filename} (SHA-256: {sha256_hex[:12]}…).",
            is_formal_decision=False,
        )
    )
    await db.commit()
    await db.refresh(doc)

    extraction = await extract_approval_document(raw_bytes, mime)
    if extraction is not None:
        await _apply_non_overwriting_extraction(
            db, apr, extraction, current_user, membership.role
        )
        await db.commit()

    await _notify_linked_users_push(
        db,
        apr,
        current_user.id,
        f"Document uploaded to {apr.request_code}",
        f"{current_user.full_name} uploaded {doc.filename} (v{doc.version}).",
    )
    out = DocumentOut.model_validate(doc)
    out.extraction = extraction
    return out


@router.get("/approvals/{approval_id}/documents/{doc_id}/download")
async def download_approval_document(
    approval_id: uuid.UUID,
    doc_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    await require_org_member(apr.organization_id, current_user, db)

    res = await db.execute(
        select(ApprovalDocument).where(
            ApprovalDocument.id == doc_id,
            ApprovalDocument.approval_id == apr.id,
        )
    )
    doc = res.scalar_one_or_none()
    if doc is None:
        raise HTTPException(status_code=404, detail="Document not found")

    storage, _ = get_storage_backend()
    settings = get_settings()

    if not doc.is_encrypted and doc.storage_provider == "s3":
        presigned = storage.get_presigned_download_url(
            doc.storage_key, doc.filename, settings.S3_PRESIGNED_URL_EXPIRY
        )
        if presigned:
            return {"presigned_url": presigned}

    try:
        raw_stored = storage.get_bytes(doc.storage_key)
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Document file could not be found in storage.",
        )
    except Exception as exc:
        raise HTTPException(
            status_code=status.HTTP_502_BAD_GATEWAY,
            detail=f"Failed to retrieve document from storage: {exc}",
        )

    plaintext = (
        decrypt_document_envelope(raw_stored, doc.wrapped_dek_b64)
        if doc.is_encrypted and doc.wrapped_dek_b64
        else raw_stored
    )
    ascii_name = doc.filename.encode("ascii", "ignore").decode("ascii").replace('"', "") or "document"
    from urllib.parse import quote
    encoded_name = quote(doc.filename)
    return Response(
        content=plaintext,
        media_type=doc.mime_type,
        headers={
            "Content-Disposition": f'inline; filename="{ascii_name}"; filename*=UTF-8\'\'{encoded_name}'
        },
    )


@router.get("/approvals/{approval_id}/export-pdf")
async def export_approval_pdf(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    """
    Export a single PDF containing the original uploaded document, any additional
    attachments, and a final section with each reviewer's saved signature and comments.
    Restricted to the approval owner, reviewers of the approval, or organization admins.
    """
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    perms = resolve_effective_permissions(membership)

    is_owner = apr.created_by == current_user.id
    is_admin = (
        membership.access_category == "Admin"
        or "org:write" in perms
        or "org:delete" in perms
    )
    step_reviewer = (
        await db.execute(
            select(ApprovalWorkflowStep.id).where(
                ApprovalWorkflowStep.approval_id == apr.id,
                ApprovalWorkflowStep.reviewer_user_id == current_user.id,
            )
        )
    ).first()
    decision_reviewer = (
        await db.execute(
            select(ApprovalDecision.id).where(
                ApprovalDecision.approval_id == apr.id,
                ApprovalDecision.reviewer_id == current_user.id,
            )
        )
    ).first()
    is_reviewer = step_reviewer is not None or decision_reviewer is not None

    if not (is_owner or is_admin or is_reviewer):
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the approval owner, reviewers of this approval, or an organization admin can export.",
        )

    pdf_bytes = await build_approval_export_pdf(db, apr)
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={
            "Content-Disposition": f'attachment; filename="{apr.request_code}_export.pdf"',
            "Cache-Control": "no-store",
        },
    )


@router.post(
    "/approvals/{approval_id}/post-event-report/upload",
    response_model=DocumentOut,
    status_code=status.HTTP_201_CREATED,
)
async def upload_post_event_report(
    approval_id: uuid.UUID,
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    if apr.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the approval owner can upload the post-event report.",
        )
    if not apr.post_event_report_required:
        raise HTTPException(status_code=400, detail="Post-event report is not required for this approval.")
    if apr.status != "approved":
        raise HTTPException(status_code=400, detail="Post-event report upload opens only after the approval is approved.")
    if not _is_post_event_report_active(apr):
        raise HTTPException(
            status_code=400,
            detail=f"Post-event report upload activates on the event date ({apr.event_date}).",
        )
    if apr.post_event_report_status not in ("pending_submission", "changes_requested"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot upload post-event report while status is '{apr.post_event_report_status}'.",
        )

    raw_bytes = await file.read()
    mime = file.content_type or "application/pdf"
    validate_upload_file(mime, len(raw_bytes))

    org_settings = (
        await db.execute(
            select(OrganizationSettings).where(
                OrganizationSettings.organization_id == apr.organization_id
            )
        )
    ).scalar_one_or_none()
    should_encrypt = org_settings.encrypt_confidential_documents if org_settings else True

    if should_encrypt:
        stored_bytes, wrapped_dek, sha256_hex = encrypt_document_envelope(raw_bytes)
    else:
        stored_bytes = raw_bytes
        wrapped_dek = None
        sha256_hex = compute_sha256_hex(raw_bytes)

    existing_docs = (
        await db.execute(
            select(ApprovalDocument).where(ApprovalDocument.approval_id == apr.id)
        )
    ).scalars().all()
    next_version = len(existing_docs) + 1

    storage, provider_name = get_storage_backend()
    safe_name = (file.filename or "post_event_report.pdf").replace(" ", "_")
    storage_key = f"orgs/{apr.organization_id}/approvals/{apr.id}/report_v{next_version}_{safe_name}"
    storage.put_bytes(storage_key, stored_bytes, mime)

    doc = ApprovalDocument(
        approval_id=apr.id,
        organization_id=apr.organization_id,
        uploaded_by=current_user.id,
        version=next_version,
        doc_type="post_event_report",
        filename=file.filename or "post_event_report.pdf",
        mime_type=mime,
        size_bytes=len(raw_bytes),
        sha256_hash=sha256_hex,
        storage_provider=provider_name,
        storage_key=storage_key,
        is_encrypted=should_encrypt,
        wrapped_dek_b64=wrapped_dek,
    )
    db.add(doc)
    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="post_event_report_uploaded",
            message=f"Uploaded post-event report: {doc.filename}.",
            is_formal_decision=False,
        )
    )
    await db.commit()
    await db.refresh(doc)
    return DocumentOut.model_validate(doc)


@router.post(
    "/approvals/{approval_id}/post-event-report/bills/upload",
    response_model=List[DocumentOut],
    status_code=status.HTTP_201_CREATED,
)
async def upload_post_event_finance_bills(
    approval_id: uuid.UUID,
    files: List[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    if apr.created_by != current_user.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the approval owner can upload finance bills or receipts.",
        )
    if not apr.finance_required:
        raise HTTPException(status_code=400, detail="Finance verification is not enabled for this approval.")
    if not apr.post_event_report_required:
        raise HTTPException(status_code=400, detail="Post-event report is not required for this approval.")
    if apr.status != "approved":
        raise HTTPException(status_code=400, detail="Finance bill upload opens only after the approval is approved.")
    if not _is_post_event_report_active(apr):
        raise HTTPException(
            status_code=400,
            detail=f"Finance bill upload activates on the event date ({apr.event_date}).",
        )
    if apr.post_event_report_status not in ("pending_submission", "changes_requested"):
        raise HTTPException(
            status_code=400,
            detail=f"Cannot upload finance bills while status is '{apr.post_event_report_status}'.",
        )
    if not files:
        raise HTTPException(status_code=400, detail="Please attach at least one bill or receipt.")

    org_settings = (
        await db.execute(
            select(OrganizationSettings).where(
                OrganizationSettings.organization_id == apr.organization_id
            )
        )
    ).scalar_one_or_none()
    should_encrypt = org_settings.encrypt_confidential_documents if org_settings else True

    existing_docs = (
        await db.execute(
            select(ApprovalDocument).where(ApprovalDocument.approval_id == apr.id)
        )
    ).scalars().all()
    next_version = len(existing_docs) + 1
    storage, provider_name = get_storage_backend()

    created_docs: List[ApprovalDocument] = []
    for file in files:
        raw_bytes = await file.read()
        fname = file.filename or "receipt.pdf"
        mime = file.content_type or "application/octet-stream"
        validate_finance_bill_file(mime, fname, len(raw_bytes))

        if should_encrypt:
            stored_bytes, wrapped_dek, sha256_hex = encrypt_document_envelope(raw_bytes)
        else:
            stored_bytes = raw_bytes
            wrapped_dek = None
            sha256_hex = compute_sha256_hex(raw_bytes)

        safe_name = fname.replace(" ", "_")
        storage_key = f"orgs/{apr.organization_id}/approvals/{apr.id}/bill_v{next_version}_{safe_name}"
        storage.put_bytes(storage_key, stored_bytes, mime)

        doc = ApprovalDocument(
            approval_id=apr.id,
            organization_id=apr.organization_id,
            uploaded_by=current_user.id,
            version=next_version,
            doc_type="finance_bill",
            filename=fname,
            mime_type=mime,
            size_bytes=len(raw_bytes),
            sha256_hash=sha256_hex,
            storage_provider=provider_name,
            storage_key=storage_key,
            is_encrypted=should_encrypt,
            wrapped_dek_b64=wrapped_dek,
        )
        db.add(doc)
        created_docs.append(doc)
        next_version += 1

    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="finance_bills_uploaded",
            message=f"Uploaded {len(created_docs)} finance bill(s)/receipt(s) for verification.",
            is_formal_decision=False,
        )
    )
    await db.commit()
    for d in created_docs:
        await db.refresh(d)
    return [DocumentOut.model_validate(d) for d in created_docs]


@router.delete(
    "/approvals/{approval_id}/post-event-report/bills/{doc_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
async def delete_post_event_finance_bill(
    approval_id: uuid.UUID,
    doc_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    await require_org_member(apr.organization_id, current_user, db)
    if apr.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Only the approval owner can remove bills.")
    if apr.post_event_report_status not in ("pending_submission", "changes_requested"):
        raise HTTPException(status_code=400, detail="Bills cannot be removed after submission.")
    doc = (
        await db.execute(
            select(ApprovalDocument).where(
                ApprovalDocument.id == doc_id,
                ApprovalDocument.approval_id == apr.id,
                ApprovalDocument.doc_type == "finance_bill",
            )
        )
    ).scalar_one_or_none()
    if doc is None:
        raise HTTPException(status_code=404, detail="Bill or receipt not found.")
    await db.delete(doc)
    await db.commit()
    return None


@router.post(
    "/approvals/{approval_id}/post-event-report/submit",
    response_model=ApprovalDetailOut,
)
async def submit_post_event_report(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    if apr.created_by != current_user.id:
        raise HTTPException(status_code=403, detail="Only the approval owner can submit the post-event report.")
    if not apr.post_event_report_required or apr.status != "approved" or not _is_post_event_report_active(apr):
        raise HTTPException(status_code=400, detail="Post-event report submission is not active yet.")
    if apr.post_event_report_status not in ("pending_submission", "changes_requested"):
        raise HTTPException(status_code=400, detail="Post-event report has already been submitted.")

    has_report = (
        await db.execute(
            select(ApprovalDocument.id).where(
                ApprovalDocument.approval_id == apr.id,
                ApprovalDocument.doc_type == "post_event_report",
            ).limit(1)
        )
    ).scalar_one_or_none()
    if has_report is None:
        raise HTTPException(status_code=400, detail="Please upload the post-event report document before submitting.")

    if apr.finance_required:
        has_bill = (
            await db.execute(
                select(ApprovalDocument.id).where(
                    ApprovalDocument.approval_id == apr.id,
                    ApprovalDocument.doc_type == "finance_bill",
                ).limit(1)
            )
        ).scalar_one_or_none()
        if has_bill is None:
            raise HTTPException(
                status_code=400,
                detail="Please upload at least one bill or receipt for finance verification before submitting.",
            )

    pe_steps = list(
        (
            await db.execute(
                select(ApprovalWorkflowStep)
                .where(
                    ApprovalWorkflowStep.approval_id == apr.id,
                    ApprovalWorkflowStep.stage_type == "post_event_report",
                )
                .order_by(ApprovalWorkflowStep.step_order.asc())
            )
        )
        .scalars()
        .all()
    )
    if not pe_steps and apr.post_event_reviewer_user_id is not None:
        fallback_step = ApprovalWorkflowStep(
            approval_id=apr.id,
            step_order=1001,
            stage_type="post_event_report",
            reviewer_user_id=apr.post_event_reviewer_user_id,
            reviewer_name=apr.post_event_reviewer_name or "Assigned Reviewer",
            reviewer_role=apr.post_event_reviewer_role or "Post-Event Reviewer",
            department="General",
            status="current",
        )
        db.add(fallback_step)
        await db.flush()
        pe_steps = [fallback_step]

    first_reviewer_id: Optional[uuid.UUID] = apr.post_event_reviewer_user_id
    first_reviewer_name: Optional[str] = apr.post_event_reviewer_name
    if pe_steps:
        for idx, s in enumerate(pe_steps):
            s.status = "current" if idx == 0 else "pending"
            s.decided_at = None
            s.comment = None
        first_step = pe_steps[0]
        first_reviewer_id = first_step.reviewer_user_id
        first_reviewer_name = first_step.reviewer_name
        apr.post_event_reviewer_user_id = first_step.reviewer_user_id
        apr.post_event_reviewer_name = first_step.reviewer_name
        apr.post_event_reviewer_role = first_step.reviewer_role

    apr.post_event_report_status = "under_review"
    apr.post_event_report_comment = None
    db.add(
        ActivityLog(
            approval_id=apr.id,
            actor_id=current_user.id,
            actor_name=current_user.full_name,
            actor_role=membership.role,
            event_type="post_event_report_submitted",
            message=f"Submitted post-event report to {first_reviewer_name or 'reviewer'} for review.",
            is_formal_decision=True,
        )
    )
    if first_reviewer_id:
        db.add(
            Notification(
                user_id=first_reviewer_id,
                organization_id=apr.organization_id,
                title=f"Post-Event Report Ready: {apr.request_code}",
                body=f"{current_user.full_name} submitted the post-event report for {apr.title}.",
                link=f"/org/{apr.organization_id}/approvals/{apr.id}",
            )
        )
    await db.commit()
    if first_reviewer_id:
        await send_expo_push_notification(
            db,
            [first_reviewer_id],
            "approval_changes",
            f"Post-Event Report Ready: {apr.request_code}",
            f"{current_user.full_name} submitted the post-event report for {apr.title}.",
            {"approvalId": str(apr.id), "organizationId": str(apr.organization_id)},
        )
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/post-event-report/approve", response_model=ApprovalDetailOut)
async def approve_post_event_report(
    approval_id: uuid.UUID,
    payload: DecisionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _verify_reviewer_passcode(current_user, payload.passcode)
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    await record_post_event_report_decision(db, apr, current_user, membership, "approved", payload.comment)
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/post-event-report/reject", response_model=ApprovalDetailOut)
async def reject_post_event_report(
    approval_id: uuid.UUID,
    payload: DecisionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _verify_reviewer_passcode(current_user, payload.passcode)
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    await record_post_event_report_decision(db, apr, current_user, membership, "rejected", payload.comment)
    return await _build_approval_detail(db, apr)


@router.post("/approvals/{approval_id}/post-event-report/request-changes", response_model=ApprovalDetailOut)
async def request_changes_post_event_report(
    approval_id: uuid.UUID,
    payload: DecisionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    _verify_reviewer_passcode(current_user, payload.passcode)
    apr = await _load_approval_or_404(db, approval_id)
    membership = await require_org_member(apr.organization_id, current_user, db)
    await record_post_event_report_decision(
        db, apr, current_user, membership, "changes_requested", payload.comment
    )
    return await _build_approval_detail(db, apr)
