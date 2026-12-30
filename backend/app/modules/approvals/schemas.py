import uuid
from datetime import datetime
from typing import Any, Dict, List, Optional

from pydantic import BaseModel, Field

from app.modules.approvals.extraction_schemas import DocumentExtractionResult


class WorkflowStepInput(BaseModel):
    step_order: int = Field(ge=1)
    parallel_group: int = Field(default=0, ge=0)
    is_parallel: bool = False
    reviewer_user_id: Optional[uuid.UUID] = None
    reviewer_name: str = Field(min_length=2, max_length=160)
    reviewer_role: str = Field(min_length=2, max_length=80)
    department: str = Field(default="General", max_length=160)


class ApprovalCreateRequest(BaseModel):
    title: str = Field(min_length=3, max_length=240)
    category_id: Optional[uuid.UUID] = None
    event_type: str = Field(default="Institutional Event", max_length=100)
    event_date: str = Field(default="TBD", max_length=100)
    venue: str = Field(default="Not specified", max_length=200)
    summary_json: Dict[str, Any] = Field(default_factory=dict)
    important_dates: List[Dict[str, str]] = Field(default_factory=list)
    workflow_steps: Optional[List[WorkflowStepInput]] = None
    finance_required: bool = False
    submit_immediately: bool = False


class ApprovalUpdateRequest(BaseModel):
    title: Optional[str] = Field(default=None, min_length=3, max_length=240)
    event_type: Optional[str] = Field(default=None, max_length=100)
    event_date: Optional[str] = Field(default=None, max_length=100)
    venue: Optional[str] = Field(default=None, max_length=200)
    summary_json: Optional[Dict[str, Any]] = None
    important_dates: Optional[List[Dict[str, str]]] = None


class DecisionRequest(BaseModel):
    comment: Optional[str] = Field(default=None, max_length=2000)
    passcode: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class CancelApprovalRequest(BaseModel):
    reason: str = Field(min_length=1, max_length=2000)


class VerificationChallengeCreateRequest(BaseModel):
    decision: str = Field(pattern="^(approved|rejected|changes_requested)$")
    comment: Optional[str] = Field(default=None, max_length=2000)


class VerificationChallengeCompleteRequest(BaseModel):
    verification_method: str = Field(default="biometric_or_passcode", max_length=64)


class ReassignReviewerRequest(BaseModel):
    step_id: uuid.UUID
    reviewer_user_id: Optional[uuid.UUID] = None
    reviewer_name: str = Field(min_length=2, max_length=160)
    reviewer_role: Optional[str] = Field(default=None, max_length=80)
    department: Optional[str] = Field(default=None, max_length=160)


class RequirementCreateRequest(BaseModel):
    category: str = Field(pattern="^(logistical|financial|administrative)$")
    label: str = Field(min_length=2, max_length=200)
    value: str = Field(min_length=1, max_length=1000)
    quantity: Optional[str] = Field(default=None, max_length=80)
    estimated_cost: Optional[float] = Field(default=None, ge=0)
    approved_cost: Optional[float] = Field(default=None, ge=0)
    responsible_department: Optional[str] = Field(default=None, max_length=160)
    status: str = Field(
        default="identified",
        pattern="^(identified|needs_confirmation|satisfied|blocked)$",
    )
    source_reference: str = Field(default="Not specified", max_length=120)
    notes: Optional[str] = Field(default=None, max_length=1000)


class RequirementUpdateRequest(BaseModel):
    label: Optional[str] = Field(default=None, max_length=200)
    value: Optional[str] = Field(default=None, max_length=1000)
    quantity: Optional[str] = Field(default=None, max_length=80)
    estimated_cost: Optional[float] = Field(default=None, ge=0)
    approved_cost: Optional[float] = Field(default=None, ge=0)
    responsible_department: Optional[str] = Field(default=None, max_length=160)
    status: Optional[str] = Field(
        default=None,
        pattern="^(identified|needs_confirmation|satisfied|blocked)$",
    )
    source_reference: Optional[str] = Field(default=None, max_length=120)
    notes: Optional[str] = Field(default=None, max_length=1000)


class CommentCreateRequest(BaseModel):
    body: str = Field(min_length=1, max_length=4000)
    parent_id: Optional[uuid.UUID] = None


class WorkflowStepOut(BaseModel):
    id: uuid.UUID
    step_order: int
    parallel_group: int
    is_parallel: bool
    reviewer_user_id: Optional[uuid.UUID] = None
    reviewer_name: str
    reviewer_role: str
    department: str
    status: str
    decided_at: Optional[datetime] = None
    comment: Optional[str] = None

    model_config = {"from_attributes": True}


class RequirementOut(BaseModel):
    id: uuid.UUID
    approval_id: uuid.UUID
    category: str
    label: str
    value: str
    quantity: Optional[str] = None
    estimated_cost: Optional[float] = None
    approved_cost: Optional[float] = None
    responsible_department: Optional[str] = None
    status: str
    source_reference: str
    notes: Optional[str] = None
    updated_at: datetime

    model_config = {"from_attributes": True}


class DocumentOut(BaseModel):
    id: uuid.UUID
    approval_id: uuid.UUID
    version: int
    doc_type: str = "proposal"
    filename: str
    mime_type: str
    size_bytes: int
    sha256_hash: str
    storage_provider: str
    is_encrypted: bool
    created_at: datetime
    extraction: Optional[DocumentExtractionResult] = None

    model_config = {"from_attributes": True}


class CommentOut(BaseModel):
    id: uuid.UUID
    approval_id: uuid.UUID
    author_id: uuid.UUID
    author_name: str
    parent_id: Optional[uuid.UUID] = None
    body: str
    created_at: datetime


class ActivityOut(BaseModel):
    id: uuid.UUID
    actor_name: str
    actor_role: str
    event_type: str
    message: str
    is_formal_decision: bool
    created_at: datetime

    model_config = {"from_attributes": True}


class SignatureOut(BaseModel):
    id: uuid.UUID
    approval_id: uuid.UUID
    signer_id: uuid.UUID
    signer_name: str
    document_hash: str
    document_version: int
    decision_value: str
    signed_at_iso: str
    payload_sha256: str
    algorithm: str
    created_at: datetime


class ApprovalSummaryListItem(BaseModel):
    id: uuid.UUID
    request_code: str
    organization_id: uuid.UUID
    organization_name: str
    title: str
    category_name: Optional[str] = None
    event_type: str
    event_date: str
    venue: str
    status: str
    owner_name: str
    current_reviewer: Optional[str] = None
    finance_required: bool = False
    post_event_report_required: bool = False
    post_event_report_status: str = "not_required"
    submitted_at: Optional[datetime] = None
    updated_at: datetime


class ApprovalDetailOut(BaseModel):
    id: uuid.UUID
    request_code: str
    organization_id: uuid.UUID
    organization_name: str
    created_by: uuid.UUID
    owner_name: str
    owner_deleted: bool = False
    title: str
    category_name: Optional[str] = None
    event_type: str
    event_date: str
    venue: str
    status: str
    finance_required: bool = False
    post_event_report_required: bool = False
    post_event_report_status: str = "not_required"
    post_event_report_active: bool = False
    post_event_reviewer_user_id: Optional[uuid.UUID] = None
    post_event_reviewer_name: Optional[str] = None
    post_event_reviewer_role: Optional[str] = None
    post_event_report_comment: Optional[str] = None
    summary_json: Dict[str, Any]
    important_dates: List[Dict[str, str]]
    current_version: int
    submitted_at: Optional[datetime] = None
    created_at: datetime
    updated_at: datetime
    steps: List[WorkflowStepOut]
    post_event_steps: List[WorkflowStepOut] = Field(default_factory=list)
    requirements: List[RequirementOut]
    documents: List[DocumentOut]
    comments: List[CommentOut]
    activity: List[ActivityOut]
    signatures: List[SignatureOut]


class VerificationChallengeOut(BaseModel):
    id: uuid.UUID
    approval_id: uuid.UUID
    approval_title: str
    request_code: str
    organization_id: uuid.UUID
    organization_name: str
    user_id: uuid.UUID
    decision: str
    comment: Optional[str] = None
    status: str
    verification_method: Optional[str] = None
    expires_at: datetime
    completed_at: Optional[datetime] = None
    created_at: datetime
    approval: Optional[ApprovalDetailOut] = None
