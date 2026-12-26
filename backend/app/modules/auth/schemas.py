import uuid
from datetime import date, datetime
from typing import Optional

from pydantic import BaseModel, EmailStr, Field, computed_field


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=160)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    department: str = Field(default="General", max_length=160)
    date_of_birth: date
    accepted_terms: bool = False


class LoginRequest(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class RefreshRequest(BaseModel):
    refresh_token: Optional[str] = None


class VerifyEmailRequest(BaseModel):
    token: str


class VerifyEmailOtpRequest(BaseModel):
    otp: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class ForgotPasswordRequest(BaseModel):
    email: EmailStr


class ResetPasswordRequest(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


class OAuthExchangeRequest(BaseModel):
    code: str


class UserPublic(BaseModel):
    id: uuid.UUID
    email: EmailStr
    full_name: str
    department: str
    avatar_url: Optional[str] = None
    is_email_verified: bool
    has_password: bool = True
    date_of_birth: Optional[date] = None
    signature_image_key: Optional[str] = Field(default=None, exclude=True)
    reviewer_passcode_hash: Optional[str] = Field(default=None, exclude=True)
    created_at: datetime

    @computed_field
    @property
    def has_signature_image(self) -> bool:
        return bool(self.signature_image_key)

    @computed_field
    @property
    def has_reviewer_passcode(self) -> bool:
        return bool(self.reviewer_passcode_hash)

    model_config = {"from_attributes": True}


class TokenPairResponse(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"
    user: UserPublic
