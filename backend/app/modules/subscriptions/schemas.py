import uuid
from datetime import datetime
from typing import List, Optional

from pydantic import BaseModel, Field


class PlanOut(BaseModel):
    tier_id: str
    display_name: str
    price_inr: int
    amount_paise: int
    currency: str = "INR"
    billing_interval: str = "monthly"
    organizations_limit: int
    members_per_org_limit: int
    workflows_per_org_limit: Optional[int] = None
    monthly_approvals_per_org_limit: int
    recommended: bool = False
    test_mode_only: bool = False


class SubscriptionOut(BaseModel):
    id: Optional[uuid.UUID] = None
    tier_id: str
    display_name: str
    status: str
    billing_interval: str = "monthly"
    amount_paise: int
    price_inr: int
    currency: str = "INR"
    razorpay_subscription_id: Optional[str] = None
    current_period_start: Optional[datetime] = None
    current_period_end: Optional[datetime] = None
    next_billing_at: Optional[datetime] = None
    activated_at: Optional[datetime] = None
    cancelled_at: Optional[datetime] = None
    cancel_at_cycle_end: bool = False
    scheduled_tier_id: Optional[str] = None
    grace_until: Optional[datetime] = None
    payment_method: Optional[str] = None
    is_entitled: bool = True
    razorpay_mode: str = "test"
    live_purchases_enabled: bool = False


class OrgUsageOut(BaseModel):
    organization_id: uuid.UUID
    organization_name: str
    short_code: str
    is_owner: bool
    owner_tier_id: str
    owner_tier_name: str
    members_used: int
    members_limit: int
    workflows_used: int
    workflows_limit: Optional[int] = None
    monthly_approvals_used: int
    monthly_approvals_limit: int
    period_year: int
    period_month: int


class AccountUsageOut(BaseModel):
    tier_id: str
    display_name: str
    organizations_owned: int
    organizations_limit: int
    organizations: List[OrgUsageOut]


class CheckoutRequest(BaseModel):
    tier_id: str = Field(min_length=2, max_length=32)


class CheckoutResponse(BaseModel):
    subscription_id: uuid.UUID
    razorpay_subscription_id: str
    razorpay_key_id: str
    tier_id: str
    display_name: str
    amount_paise: int
    currency: str = "INR"
    prefill_name: str
    prefill_email: str
    mode: str


class VerifyCheckoutRequest(BaseModel):
    razorpay_payment_id: str = Field(min_length=4, max_length=128)
    razorpay_subscription_id: str = Field(min_length=4, max_length=128)
    razorpay_signature: str = Field(min_length=8, max_length=256)


class ChangePlanRequest(BaseModel):
    tier_id: str = Field(min_length=2, max_length=32)
    apply_at_cycle_end: bool = True


class CancelSubscriptionRequest(BaseModel):
    cancel_at_cycle_end: bool = True


class PaymentOut(BaseModel):
    id: uuid.UUID
    subscription_id: Optional[uuid.UUID] = None
    razorpay_payment_id: str
    razorpay_invoice_id: Optional[str] = None
    amount_paise: int
    currency: str
    status: str
    payment_method: Optional[str] = None
    invoice_url: Optional[str] = None
    paid_at: Optional[datetime] = None
    created_at: datetime

    model_config = {"from_attributes": True}


class InvoiceOut(BaseModel):
    invoice_id: str
    razorpay_payment_id: str
    amount_paise: int
    currency: str
    status: str
    invoice_url: Optional[str] = None
    issued_at: Optional[datetime] = None
