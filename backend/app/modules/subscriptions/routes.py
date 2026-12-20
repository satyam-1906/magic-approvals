from typing import List, Optional

from fastapi import APIRouter, Depends, Header, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.permissions import get_current_user
from app.modules.subscriptions import service
from app.modules.subscriptions.schemas import (
    AccountUsageOut,
    CancelSubscriptionRequest,
    ChangePlanRequest,
    CheckoutRequest,
    CheckoutResponse,
    InvoiceOut,
    PaymentOut,
    PlanOut,
    SubscriptionOut,
    VerifyCheckoutRequest,
)
from app.modules.subscriptions.webhook_service import process_razorpay_webhook
from app.modules.users.models import User

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])


@router.get("/plans", response_model=List[PlanOut])
async def list_plans(response: Response):
    response.headers["Cache-Control"] = "public, max-age=3600"
    return service.list_available_plans()


@router.get("/me", response_model=SubscriptionOut)
async def get_my_subscription(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.get_current_subscription_view(current_user, db)


@router.get("/usage", response_model=AccountUsageOut)
async def get_my_usage(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.get_account_usage_view(current_user, db)


@router.post("/checkout", response_model=CheckoutResponse)
async def checkout_subscription(
    payload: CheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.initiate_checkout(current_user, payload.tier_id.strip().lower(), db)


@router.post("/verify", response_model=SubscriptionOut)
async def verify_subscription_checkout(
    payload: VerifyCheckoutRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.verify_checkout(current_user, payload, db)


@router.post("/cancel", response_model=SubscriptionOut)
async def cancel_subscription(
    payload: CancelSubscriptionRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.cancel_user_subscription(current_user, payload, db)


@router.post("/change-plan")
async def change_subscription_plan(
    payload: ChangePlanRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.change_subscription_plan(current_user, payload, db)


@router.get("/payments", response_model=List[PaymentOut])
async def get_payment_history(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.list_payments(current_user, db)


@router.get("/invoices", response_model=List[InvoiceOut])
async def get_invoices(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await service.list_invoices(current_user, db)


@router.post("/webhook")
async def razorpay_webhook(
    request: Request,
    x_razorpay_signature: str = Header(default=""),
    x_razorpay_event_id: Optional[str] = Header(default=None),
    db: AsyncSession = Depends(get_db),
):
    raw_body = await request.body()
    return await process_razorpay_webhook(
        raw_body=raw_body,
        signature=x_razorpay_signature,
        header_event_id=x_razorpay_event_id,
        db=db,
    )
