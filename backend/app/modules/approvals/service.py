import uuid
from datetime import datetime, timezone
from typing import List, Optional

from fastapi import HTTPException, status
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.permissions import (
    ORG_ADMIN_ROLES,
    ORG_REVIEWER_ROLES,
    resolve_effective_permissions,
)
from app.core.redis import redis_client
from app.core.security import compute_sha256_hex, sign_decision_payload
from app.integrations.resend.service import dispatch_outbox_item, enqueue_email
from app.modules.notifications.push_service import send_expo_push_notification
from app.modules.approvals.models import (
    ActivityLog,
    Approval,
    ApprovalDecision,
    ApprovalDocument,
    ApprovalWorkflowStep,
)
from app.modules.notifications.models import AuditLog, Notification
from app.modules.organizations.models import OrganizationMembership
from app.modules.signatures.models import DigitalSignature, PublicKeyRecord
from app.modules.users.models import User


async def _get_or_create_public_key(db: AsyncSession, public_key_pem: str) -> PublicKeyRecord:
    fp = compute_sha256_hex(public_key_pem.encode("utf-8"))
    res = await db.execute(
        select(PublicKeyRecord).where(PublicKeyRecord.key_fingerprint == fp)
    )
    rec = res.scalar_one_or_none()
    if rec is None:
        rec = PublicKeyRecord(
            key_fingerprint=fp,
            algorithm="RSA-PSS-3072-SHA256",
            public_key_pem=public_key_pem,
        )
        db.add(rec)
        await db.flush()
    return rec


async def _latest_document_hash(db: AsyncSession, approval: Approval) -> str:
    res = await db.execute(
        select(ApprovalDocument)
        .where(ApprovalDocument.approval_id == approval.id)
        .order_by(ApprovalDocument.version.desc())
        .limit(1)
    )
    doc = res.scalar_one_or_none()
    if doc is not None:
        return doc.sha256_hash
    # Deterministic fallback hash of approval metadata when no file uploaded yet
    return compute_sha256_hex(
        f"{approval.id}:{approval.request_code}:v{approval.current_version}".encode("utf-8")
    )


async def submit_or_resubmit_approval(
    db: AsyncSession,
    approval: Approval,
    actor: User,
    actor_role: str,
    is_resubmit: bool = False,
) -> Approval:
    if is_resubmit:
        if approval.status != "changes_requested":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only requests with changes_requested status can be resubmitted",
            )
        approval.current_version += 1
    else:
        if approval.status != "draft":
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Only draft requests can be submitted",
            )
        approval.submitted_at = datetime.now(timezone.utc)

    steps_res = await db.execute(
        select(ApprovalWorkflowStep)
        .where(ApprovalWorkflowStep.approval_id == approval.id)
        .order_by(ApprovalWorkflowStep.step_order.asc(), ApprovalWorkflowStep.parallel_group.asc())
    )
    steps = list(steps_res.scalars().all())
    if not steps:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Configure at least one workflow step before submitting",
        )

    if is_resubmit:
        # Reset changes_requested step back to current
        found_reset = False
        for s in steps:
            if s.status == "changes_requested":
                s.status = "current"
                s.decided_at = None
                found_reset = True
        if not found_reset:
            steps[0].status = "current"
    else:
        first_order = steps[0].step_order
        for s in steps:
            s.status = "current" if s.step_order == first_order else "pending"

    approval.status = "under_review"
    event_type = "resubmitted" if is_resubmit else "submitted"
    msg = (
        f"Resubmitted request (v{approval.current_version}) for review."
        if is_resubmit
        else "Submitted approval request into institutional workflow."
    )
    db.add(
        ActivityLog(
            approval_id=approval.id,
            actor_id=actor.id,
            actor_name=actor.full_name,
            actor_role=actor_role,
            event_type=event_type,
            message=msg,
            is_formal_decision=True,
        )
    )
    db.add(
        AuditLog(
            organization_id=approval.organization_id,
            actor_user_id=actor.id,
            action=f"approval.{event_type}",
            resource_type="approval",
            resource_id=str(approval.id),
        )
    )

    # Notify assigned current reviewers via outbox
    outbox_items = []
    for s in steps:
        if s.status == "current" and s.reviewer_user_id:
            u_res = await db.execute(select(User).where(User.id == s.reviewer_user_id))
            rev = u_res.scalar_one_or_none()
            if rev:
                db.add(
                    Notification(
                        user_id=rev.id,
                        organization_id=approval.organization_id,
                        title=f"Review assigned: {approval.title}",
                        body=f"{actor.full_name} {event_type} {approval.request_code}.",
                        link=f"/org/{approval.organization_id}/approvals/{approval.id}",
                    )
                )
                outbox_items.append(
                    await enqueue_email(
                        db,
                        recipient_email=rev.email,
                        template_name="approval_resubmitted" if is_resubmit else "approval_submitted",
                        subject=f"Action required: {approval.title} ({approval.request_code})",
                        payload={
                            "title": f"{approval.title} awaits your review",
                            "body": f"{actor.full_name} {event_type} {approval.request_code} for stage: {s.reviewer_role}.",
                        },
                    )
                )

    await db.commit()
    for item in outbox_items:
        await dispatch_outbox_item(db, item)
    await db.commit()
    reviewer_ids = [s.reviewer_user_id for s in steps if s.status == "current" and s.reviewer_user_id]
    if reviewer_ids:
        await send_expo_push_notification(
            db,
            reviewer_ids,
            "approval_changes" if is_resubmit else "new_approvals",
            f"{'Resubmitted' if is_resubmit else 'New Approval'}: {approval.title}",
            f"{actor.full_name} {event_type} {approval.request_code} for your review.",
            {"approvalId": str(approval.id), "organizationId": str(approval.organization_id)},
        )
    await redis_client.delete(f"org:{approval.organization_id}:metrics")
    return approval


async def record_post_event_report_decision(
    db: AsyncSession,
    approval: Approval,
    actor: User,
    membership: OrganizationMembership,
    decision: str,
    comment: Optional[str],
) -> Approval:
    if not approval.post_event_report_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This approval does not require a post-event report.",
        )
    if approval.status != "approved" or approval.post_event_report_status != "under_review":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Post-event report is not currently awaiting review.",
        )
    if approval.post_event_reviewer_user_id != actor.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the designated post-event report reviewer can decide on this report.",
        )
    if decision in ("rejected", "changes_requested") and not (comment or "").strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A comment is required when rejecting or requesting changes on a post-event report.",
        )

    now = datetime.now(timezone.utc)
    clean_comment = comment.strip() if comment else None

    if decision == "approved":
        approval.post_event_report_status = "completed"
        approval.status = "completed"
        approval.post_event_report_comment = clean_comment
        # Record RSA-PSS signature against the latest post-event report document
        doc_res = await db.execute(
            select(ApprovalDocument)
            .where(
                ApprovalDocument.approval_id == approval.id,
                ApprovalDocument.doc_type == "post_event_report",
            )
            .order_by(ApprovalDocument.version.desc())
            .limit(1)
        )
        pe_doc = doc_res.scalar_one_or_none()
        doc_hash = pe_doc.sha256_hash if pe_doc else await _latest_document_hash(db, approval)
        signed_iso = now.isoformat()
        sig_payload = {
            "approval_id": str(approval.id),
            "organization_id": str(approval.organization_id),
            "document_hash": doc_hash,
            "document_version": approval.current_version,
            "reviewer_id": str(actor.id),
            "decision": "post_event_report_approved",
            "timestamp": signed_iso,
        }
        sig_b64, payload_hash, pub_pem = sign_decision_payload(sig_payload)
        pub_record = await _get_or_create_public_key(db, pub_pem)
        # Attach to any workflow step / decision row if present
        first_dec = (
            await db.execute(
                select(ApprovalDecision)
                .where(ApprovalDecision.approval_id == approval.id)
                .order_by(ApprovalDecision.created_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
        if first_dec is not None:
            db.add(
                DigitalSignature(
                    approval_id=approval.id,
                    organization_id=approval.organization_id,
                    decision_id=first_dec.id,
                    signer_id=actor.id,
                    public_key_id=pub_record.id,
                    document_hash=doc_hash,
                    document_version=approval.current_version,
                    decision_value="post_event_report_approved",
                    signed_at_iso=signed_iso,
                    payload_sha256=payload_hash,
                    signature_b64=sig_b64,
                )
            )
        log_msg = f"Approved post-event report; approval marked Completed.{f' Note: {clean_comment}' if clean_comment else ''}"
    elif decision == "changes_requested":
        approval.post_event_report_status = "changes_requested"
        approval.post_event_report_comment = clean_comment
        log_msg = f"Requested changes on post-event report: {clean_comment}"
    else:
        approval.post_event_report_status = "rejected"
        approval.post_event_report_comment = clean_comment
        log_msg = f"Rejected post-event report: {clean_comment}"

    db.add(
        ActivityLog(
            approval_id=approval.id,
            actor_id=actor.id,
            actor_name=actor.full_name,
            actor_role=membership.role,
            event_type=f"post_event_report_{decision}",
            message=log_msg,
            is_formal_decision=True,
        )
    )

    owner_res = await db.execute(select(User).where(User.id == approval.created_by))
    owner = owner_res.scalar_one_or_none()
    if owner is not None:
        db.add(
            Notification(
                user_id=owner.id,
                organization_id=approval.organization_id,
                title=f"Post-Event Report: {decision.replace('_', ' ').title()}",
                body=log_msg,
                link=f"/org/{approval.organization_id}/approvals/{approval.id}",
            )
        )

    await db.commit()
    if owner is not None and owner.id != actor.id:
        await send_expo_push_notification(
            db,
            [owner.id],
            "approval_changes",
            f"{approval.request_code}: Post-Event Report {decision.replace('_', ' ').title()}",
            log_msg,
            {"approvalId": str(approval.id), "organizationId": str(approval.organization_id)},
        )
    await redis_client.delete(f"org:{approval.organization_id}:metrics")
    return approval


async def record_workflow_decision(
    db: AsyncSession,
    approval: Approval,
    actor: User,
    membership: OrganizationMembership,
    decision: str,
    comment: Optional[str],
) -> Approval:
    if approval.status not in ("submitted", "under_review"):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Cannot record a decision when approval status is '{approval.status}'",
        )

    steps_res = await db.execute(
        select(ApprovalWorkflowStep)
        .where(ApprovalWorkflowStep.approval_id == approval.id)
        .order_by(ApprovalWorkflowStep.step_order.asc(), ApprovalWorkflowStep.parallel_group.asc())
    )
    steps: List[ApprovalWorkflowStep] = list(steps_res.scalars().all())
    current_steps = [s for s in steps if s.status == "current"]

    if not current_steps:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No active workflow stage is awaiting a decision",
        )

    perms = resolve_effective_permissions(membership)

    # Find the matching current step authorized for this actor
    target_step: Optional[ApprovalWorkflowStep] = None
    for s in current_steps:
        is_own_first_step = s.step_order == 1 and approval.created_by == actor.id
        if is_own_first_step and (
            "approvals:approve_own_first" in perms or "approvals:review" in perms
        ):
            target_step = s
            break
        if s.reviewer_user_id == actor.id and "approvals:review" in perms:
            target_step = s
            break
    if target_step is None and "approvals:review" in perms:
        for s in current_steps:
            if s.reviewer_user_id is None and (
                membership.role == s.reviewer_role
                or membership.role in ORG_ADMIN_ROLES
            ):
                target_step = s
                break
    if target_step is None and "approvals:review" in perms:
        target_step = current_steps[0]

    if target_step is None:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="You are not assigned or authorized to review this workflow stage",
        )

    # Prevent duplicate decisions for the same step & document version
    dup_res = await db.execute(
        select(ApprovalDecision).where(
            ApprovalDecision.step_id == target_step.id,
            ApprovalDecision.reviewer_id == actor.id,
            ApprovalDecision.document_version == approval.current_version,
        )
    )
    if dup_res.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Duplicate decision prevented: you have already decided this stage for the current version",
        )

    now = datetime.now(timezone.utc)
    clean_comment = comment.strip() if comment else None

    target_step.status = decision
    target_step.decided_at = now
    target_step.comment = clean_comment
    if target_step.reviewer_user_id is None:
        target_step.reviewer_user_id = actor.id
        target_step.reviewer_name = actor.full_name

    decision_row = ApprovalDecision(
        approval_id=approval.id,
        step_id=target_step.id,
        reviewer_id=actor.id,
        decision=decision,
        comment=clean_comment,
        document_version=approval.current_version,
    )
    db.add(decision_row)
    await db.flush()

    # Cryptographic RSA-PSS SHA-256 signature on approval
    if decision == "approved":
        doc_hash = await _latest_document_hash(db, approval)
        signed_iso = now.isoformat()
        sig_payload = {
            "approval_id": str(approval.id),
            "organization_id": str(approval.organization_id),
            "document_hash": doc_hash,
            "document_version": approval.current_version,
            "reviewer_id": str(actor.id),
            "decision": decision,
            "timestamp": signed_iso,
        }
        sig_b64, payload_hash, pub_pem = sign_decision_payload(sig_payload)
        pub_record = await _get_or_create_public_key(db, pub_pem)
        db.add(
            DigitalSignature(
                approval_id=approval.id,
                organization_id=approval.organization_id,
                decision_id=decision_row.id,
                signer_id=actor.id,
                public_key_id=pub_record.id,
                document_hash=doc_hash,
                document_version=approval.current_version,
                decision_value=decision,
                signed_at_iso=signed_iso,
                payload_sha256=payload_hash,
                signature_b64=sig_b64,
            )
        )

    # Advance workflow state
    if decision == "rejected":
        approval.status = "rejected"
    elif decision == "changes_requested":
        approval.status = "changes_requested"
    else:
        same_order_remaining = [
            s
            for s in steps
            if s.step_order == target_step.step_order and s.status != "approved"
        ]
        if not same_order_remaining:
            next_orders = sorted(
                {s.step_order for s in steps if s.step_order > target_step.step_order}
            )
            if next_orders:
                next_order = next_orders[0]
                for s in steps:
                    if s.step_order == next_order:
                        s.status = "current"
                approval.status = "under_review"
            else:
                approval.status = "approved"

    label = (
        f"Approved stage {target_step.step_order} ({target_step.reviewer_role})."
        if decision == "approved"
        else f"Requested changes at stage {target_step.step_order} ({target_step.reviewer_role})."
        if decision == "changes_requested"
        else f"Rejected request at stage {target_step.step_order} ({target_step.reviewer_role})."
    )
    if clean_comment:
        label = f'{label} Note: "{clean_comment}"'

    db.add(
        ActivityLog(
            approval_id=approval.id,
            actor_id=actor.id,
            actor_name=actor.full_name,
            actor_role=target_step.reviewer_role,
            event_type=decision,
            message=label,
            is_formal_decision=True,
        )
    )
    db.add(
        AuditLog(
            organization_id=approval.organization_id,
            actor_user_id=actor.id,
            action=f"approval.{decision}",
            resource_type="approval",
            resource_id=str(approval.id),
            metadata_json={"step_id": str(target_step.id), "version": approval.current_version},
        )
    )

    # Notify request owner
    owner_res = await db.execute(select(User).where(User.id == approval.created_by))
    owner = owner_res.scalar_one_or_none()
    outbox = None
    if owner is not None:
        db.add(
            Notification(
                user_id=owner.id,
                organization_id=approval.organization_id,
                title=f"{approval.request_code}: {decision.replace('_', ' ').title()}",
                body=label,
                link=f"/org/{approval.organization_id}/approvals/{approval.id}",
            )
        )
        outbox = await enqueue_email(
            db,
            recipient_email=owner.email,
            template_name="changes_requested" if decision == "changes_requested" else "approval_decision",
            subject=f"Update on {approval.title} ({approval.request_code})",
            payload={"title": f"{approval.title} — {decision.replace('_', ' ').title()}", "body": label},
        )

    await db.commit()
    if outbox is not None:
        await dispatch_outbox_item(db, outbox)
        await db.commit()
    if owner is not None and owner.id != actor.id:
        await send_expo_push_notification(
            db,
            [owner.id],
            "approval_changes",
            f"{approval.request_code}: {decision.replace('_', ' ').title()}",
            label,
            {"approvalId": str(approval.id), "organizationId": str(approval.organization_id)},
        )
    await redis_client.delete(f"org:{approval.organization_id}:metrics")
    return approval


async def record_post_event_report_decision(
    db: AsyncSession,
    approval: Approval,
    actor: User,
    membership: OrganizationMembership,
    decision: str,
    comment: Optional[str],
) -> Approval:
    if not approval.post_event_report_required:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="This approval does not require a post-event report.",
        )
    if approval.status != "approved" or approval.post_event_report_status != "under_review":
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Post-event report is not currently awaiting review.",
        )
    if approval.post_event_reviewer_user_id != actor.id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only the designated post-event report reviewer can decide on this report.",
        )
    if decision in ("rejected", "changes_requested") and not (comment or "").strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="A comment is required when rejecting or requesting changes on a post-event report.",
        )

    now = datetime.now(timezone.utc)
    clean_comment = comment.strip() if comment else None

    if decision == "approved":
        approval.post_event_report_status = "completed"
        approval.status = "completed"
        approval.post_event_report_comment = clean_comment
        # Record RSA-PSS signature against the latest post-event report document
        doc_res = await db.execute(
            select(ApprovalDocument)
            .where(
                ApprovalDocument.approval_id == approval.id,
                ApprovalDocument.doc_type == "post_event_report",
            )
            .order_by(ApprovalDocument.version.desc())
            .limit(1)
        )
        pe_doc = doc_res.scalar_one_or_none()
        doc_hash = pe_doc.sha256_hash if pe_doc else await _latest_document_hash(db, approval)
        signed_iso = now.isoformat()
        sig_payload = {
            "approval_id": str(approval.id),
            "organization_id": str(approval.organization_id),
            "document_hash": doc_hash,
            "document_version": approval.current_version,
            "reviewer_id": str(actor.id),
            "decision": "post_event_report_approved",
            "timestamp": signed_iso,
        }
        sig_b64, payload_hash, pub_pem = sign_decision_payload(sig_payload)
        pub_record = await _get_or_create_public_key(db, pub_pem)
        # Attach to any workflow step / decision row if present
        first_dec = (
            await db.execute(
                select(ApprovalDecision)
                .where(ApprovalDecision.approval_id == approval.id)
                .order_by(ApprovalDecision.created_at.desc())
                .limit(1)
            )
        ).scalar_one_or_none()
        if first_dec is not None:
            db.add(
                DigitalSignature(
                    approval_id=approval.id,
                    organization_id=approval.organization_id,
                    decision_id=first_dec.id,
                    signer_id=actor.id,
                    public_key_id=pub_record.id,
                    document_hash=doc_hash,
                    document_version=approval.current_version,
                    decision_value="post_event_report_approved",
                    signed_at_iso=signed_iso,
                    payload_sha256=payload_hash,
                    signature_b64=sig_b64,
                )
            )
        log_msg = f"Approved post-event report; approval marked Completed.{f' Note: {clean_comment}' if clean_comment else ''}"
    elif decision == "changes_requested":
        approval.post_event_report_status = "changes_requested"
        approval.post_event_report_comment = clean_comment
        log_msg = f"Requested changes on post-event report: {clean_comment}"
    else:
        approval.post_event_report_status = "rejected"
        approval.post_event_report_comment = clean_comment
        log_msg = f"Rejected post-event report: {clean_comment}"

    db.add(
        ActivityLog(
            approval_id=approval.id,
            actor_id=actor.id,
            actor_name=actor.full_name,
            actor_role=membership.role,
            event_type=f"post_event_report_{decision}",
            message=log_msg,
            is_formal_decision=True,
        )
    )

    owner_res = await db.execute(select(User).where(User.id == approval.created_by))
    owner = owner_res.scalar_one_or_none()
    if owner is not None:
        db.add(
            Notification(
                user_id=owner.id,
                organization_id=approval.organization_id,
                title=f"Post-Event Report: {decision.replace('_', ' ').title()}",
                body=log_msg,
                link=f"/org/{approval.organization_id}/approvals/{approval.id}",
            )
        )

    await db.commit()
    if owner is not None and owner.id != actor.id:
        await send_expo_push_notification(
            db,
            [owner.id],
            "approval_changes",
            f"{approval.request_code}: Post-Event Report {decision.replace('_', ' ').title()}",
            log_msg,
            {"approvalId": str(approval.id), "organizationId": str(approval.organization_id)},
        )
    await redis_client.delete(f"org:{approval.organization_id}:metrics")
    return approval
