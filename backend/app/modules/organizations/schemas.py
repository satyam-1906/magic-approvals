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
    department: str
    status: str
    joined_at: datetime


class MemberUpdateRequest(BaseModel):
    role: Optional[str] = Field(default=None, max_length=64)
    department: Optional[str] = Field(default=None, max_length=160)
    status: Optional[str] = Field(default=None, max_length=32)


class InviteMemberRequest(BaseModel):
    email: EmailStr
    role: str = Field(default="Student Member", max_length=64)
    department: str = Field(default="General", max_length=160)


class InvitationOut(BaseModel):
    id: uuid.UUID
    organization_id: uuid.UUID
    email: EmailStr
    role: str
    department: str
    expires_at: datetime
    accepted_at: Optional[datetime] = None

    model_config = {"from_attributes": True}
