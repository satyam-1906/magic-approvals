import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, EmailStr, Field


class OrganizationCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=180)
    short_code: Optional[str] = Field(default=None, max_length=16)
    institution: str = Field(
        default="National Institute of Engineering & Technology", max_length=200
    )
    org_type: str = Field(default="Student Club", max_length=64)
    description: str = Field(default="", max_length=1000)


class OrganizationUpdateRequest(BaseModel):
    name: Optional[str] = Field(default=None, min_length=2, max_length=180)
    institution: Optional[str] = Field(default=None, max_length=200)
    description: Optional[str] = Field(default=None, max_length=1000)
    workflow_template: Optional[List[str]] = None


class OrganizationOut(BaseModel):
    id: uuid.UUID
    name: str
    short_code: str
    institution: str
    org_type: str
    description: str
    logo_url: Optional[str] = None
    workflow_template: List[str]
    current_user_role: str = "Member"
    current_user_permissions: List[str] = Field(default_factory=list)
    member_count: int = 1
    created_at: datetime


class OrganizationSettingsOut(BaseModel):
    organization_id: uuid.UUID
    require_digital_signature_on_approve: bool
    encrypt_confidential_documents: bool
    allow_parallel_steps: bool
    notification_preferences: dict

    model_config = {"from_attributes": True}


class OrganizationSettingsUpdate(BaseModel):
    require_digital_signature_on_approve: Optional[bool] = None
    encrypt_confidential_documents: Optional[bool] = None
    allow_parallel_steps: Optional[bool] = None
    notification_preferences: Optional[dict] = None


class MemberOut(BaseModel):
    id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    email: EmailStr
    role: str
    access_category: str = "Member"
    permissions: List[str] = Field(default_factory=list)
    department: str
    status: str
    joined_at: datetime


class MemberUpdateRequest(BaseModel):
    role: Optional[str] = Field(default=None, max_length=64)
    access_category: Optional[str] = Field(default=None, max_length=64)
    permissions: Optional[List[str]] = None
    department: Optional[str] = Field(default=None, max_length=160)
    status: Optional[str] = Field(default=None, max_length=32)


class InviteMemberRequest(BaseModel):
    email: EmailStr
    role: str = Field(min_length=2, max_length=64)
    access_category: str = Field(default="Member", max_length=64)
    permissions: Optional[List[str]] = None
    department: str = Field(default="General", max_length=160)
    save_as_category: bool = False
    category_name: Optional[str] = Field(default=None, max_length=80)
    category_description: Optional[str] = Field(default=None, max_length=300)


class BulkInviteMemberRequest(BaseModel):
    emails: List[EmailStr] = Field(min_length=1, max_length=50)
    role: str = Field(min_length=2, max_length=64)
    access_category: str = Field(default="Member", max_length=64)
    permissions: Optional[List[str]] = None
    department: str = Field(default="General", max_length=160)
    save_as_category: bool = False
    category_name: Optional[str] = Field(default=None, max_length=80)
    category_description: Optional[str] = Field(default=None, max_length=300)


class AccessCategoryCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=80)
    description: str = Field(default="", max_length=300)
    permissions: List[str] = Field(default_factory=list)


class AccessCategoryOut(BaseModel):
    id: Optional[uuid.UUID] = None
    name: str
    description: str
    permissions: List[str]
    is_builtin: bool = False


class AccessCatalogResponse(BaseModel):
    catalog: List[dict]
    categories: List[AccessCategoryOut]


class InvitationOut(BaseModel):
    id: uuid.UUID
    organization_id: uuid.UUID
    organization_name: Optional[str] = None
    organization_short_code: Optional[str] = None
    invited_by_name: Optional[str] = None
    email: EmailStr
    role: str
    access_category: str
    permissions: List[str]
    department: str
    status: str = "pending"
    expires_at: datetime
    accepted_at: Optional[datetime] = None
    rejected_at: Optional[datetime] = None
    created_at: Optional[datetime] = None

    model_config = {"from_attributes": True}


class InvitationRespondRequest(BaseModel):
    action: str = Field(pattern="^(accept|reject)$")


class ApprovalCategoryLayerInput(BaseModel):
    layer_name: str = Field(min_length=2, max_length=100)
    approver_user_id: uuid.UUID


class ApprovalCategoryLayerOut(BaseModel):
    layer_order: int
    layer_name: str
    approver_user_id: uuid.UUID
    approver_name: str
    approver_role: str
    department: str


class ApprovalCategoryCreateRequest(BaseModel):
    name: str = Field(min_length=2, max_length=120)
    layers: List[ApprovalCategoryLayerInput] = Field(min_length=1)
    post_event_report_required: bool = False
    post_event_layers: List[ApprovalCategoryLayerInput] = Field(default_factory=list)
    post_event_reviewer_user_id: Optional[uuid.UUID] = None


class ApprovalCategoryOut(BaseModel):
    id: uuid.UUID
    organization_id: uuid.UUID
    name: str
    layers: List[ApprovalCategoryLayerOut]
    post_event_report_required: bool = False
    post_event_layers: List[ApprovalCategoryLayerOut] = Field(default_factory=list)
    post_event_reviewer_user_id: Optional[uuid.UUID] = None
    post_event_reviewer_name: Optional[str] = None
    post_event_reviewer_role: Optional[str] = None
    created_at: datetime
