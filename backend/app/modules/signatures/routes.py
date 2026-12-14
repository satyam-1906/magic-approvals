import uuid
from typing import List

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.permissions import get_current_user, require_org_member
from app.core.security import verify_decision_signature
from app.modules.approvals.models import Approval, ApprovalDocument
from app.modules.approvals.schemas import SignatureOut
from app.modules.signatures.models import DigitalSignature, PublicKeyRecord
from app.modules.users.models import User

router = APIRouter(tags=["Digital Signatures"])


class SignatureVerificationOut(BaseModel):
    signature_id: uuid.UUID
    is_signature_valid: bool
    is_document_hash_matching: bool
    algorithm: str
    signed_document_hash: str
    current_document_hash: str
    disclaimer: str = (
        "Cryptographic verification confirms payload integrity and key authenticity "
        "in this system; legal recognition depends on applicable institutional and statutory rules."
    )


@router.get("/approvals/{approval_id}/signatures", response_model=List[SignatureOut])
async def list_approval_signatures(
    approval_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    apr = (
        await db.execute(select(Approval).where(Approval.id == approval_id))
    ).scalar_one_or_none()
    if apr is None:
        raise HTTPException(status_code=404, detail="Approval not found")
    await require_org_member(apr.organization_id, current_user, db)

    rows = (
        await db.execute(
            select(DigitalSignature, User.full_name)
            .join(User, User.id == DigitalSignature.signer_id)
            .where(DigitalSignature.approval_id == approval_id)
            .order_by(DigitalSignature.created_at.asc())
        )
    ).all()

    return [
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
        for s, signer_name in rows
    ]


@router.get("/signatures/{signature_id}/verify", response_model=SignatureVerificationOut)
async def verify_signature(
    signature_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    sig = (
        await db.execute(
            select(DigitalSignature).where(DigitalSignature.id == signature_id)
        )
    ).scalar_one_or_none()
    if sig is None:
        raise HTTPException(status_code=404, detail="Signature not found")

    await require_org_member(sig.organization_id, current_user, db)

    pub = (
        await db.execute(
            select(PublicKeyRecord).where(PublicKeyRecord.id == sig.public_key_id)
        )
    ).scalar_one()

    payload = {
        "approval_id": str(sig.approval_id),
        "organization_id": str(sig.organization_id),
        "document_hash": sig.document_hash,
        "document_version": sig.document_version,
        "reviewer_id": str(sig.signer_id),
        "decision": sig.decision_value,
        "timestamp": sig.signed_at_iso,
    }
    is_sig_valid = verify_decision_signature(
        payload, sig.signature_b64, pub.public_key_pem
    )

    latest_doc = (
        await db.execute(
            select(ApprovalDocument)
            .where(ApprovalDocument.approval_id == sig.approval_id)
            .order_by(ApprovalDocument.version.desc())
            .limit(1)
        )
    ).scalar_one_or_none()

    current_hash = latest_doc.sha256_hash if latest_doc else sig.document_hash
    is_doc_matching = current_hash == sig.document_hash

    return SignatureVerificationOut(
        signature_id=sig.id,
        is_signature_valid=is_sig_valid,
        is_document_hash_matching=is_doc_matching,
        algorithm=sig.algorithm,
        signed_document_hash=sig.document_hash,
        current_document_hash=current_hash,
    )
