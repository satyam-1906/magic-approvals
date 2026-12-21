from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, EmailStr, Field


class ContactSubmissionRequest(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=120)
    work_email: EmailStr
    organization_name: str = Field(..., min_length=2, max_length=180)
    organization_type: str = Field(..., min_length=2, max_length=80)
    subject_category: str = Field(..., min_length=2, max_length=120)
    message: str = Field(..., min_length=10, max_length=4000)
    # Honeypot field: must stay empty for legitimate human submissions
    website: str = Field(default="", max_length=200)


class ContactSubmissionResponse(BaseModel):
    id: UUID
    status: str
    message: str
    created_at: datetime
