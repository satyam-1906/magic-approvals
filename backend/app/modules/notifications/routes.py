import uuid
from datetime import datetime
from typing import List, Optional

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.permissions import get_current_user
from app.modules.notifications.models import Notification
from app.modules.notifications.push_service import send_expo_push_notification
from app.modules.users.models import DevicePushToken, User

router = APIRouter(prefix="/notifications", tags=["Notifications"])


class NotificationOut(BaseModel):
    id: uuid.UUID
    organization_id: Optional[uuid.UUID] = None
    title: str
    body: str
    link: Optional[str] = None
    is_read: bool
    created_at: datetime

    model_config = {"from_attributes": True}


@router.get("", response_model=List[NotificationOut])
async def list_notifications(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    rows = (
        await db.execute(
            select(Notification)
            .where(Notification.user_id == current_user.id)
            .order_by(Notification.created_at.desc())
            .limit(50)
        )
    ).scalars().all()
    return [NotificationOut.model_validate(r) for r in rows]


@router.patch("/{notification_id}/read", response_model=NotificationOut)
async def mark_notification_read(
    notification_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    row = (
        await db.execute(
            select(Notification).where(
                Notification.id == notification_id,
                Notification.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    if row is None:
        raise HTTPException(status_code=404, detail="Notification not found")
    row.is_read = True
    await db.commit()
    await db.refresh(row)
    return NotificationOut.model_validate(row)


@router.post("/mark-all-read", status_code=status.HTTP_200_OK)
async def mark_all_notifications_read(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await db.execute(
        update(Notification)
        .where(Notification.user_id == current_user.id, Notification.is_read.is_(False))
        .values(is_read=True)
    )
    await db.commit()
    return {"status": "ok"}


class DeviceTokenRequest(BaseModel):
    expo_push_token: str = Field(min_length=10, max_length=255)
    platform: str = Field(default="android", max_length=32)


@router.post("/device-token", status_code=status.HTTP_200_OK)
async def register_device_token(
    payload: DeviceTokenRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    token_str = payload.expo_push_token.strip()
    existing = (
        await db.execute(
            select(DevicePushToken).where(DevicePushToken.expo_push_token == token_str)
        )
    ).scalar_one_or_none()
    if existing is None:
        db.add(
            DevicePushToken(
                user_id=current_user.id,
                expo_push_token=token_str,
                platform=payload.platform.strip() or "android",
                is_active=True,
            )
        )
    else:
        existing.user_id = current_user.id
        existing.platform = payload.platform.strip() or existing.platform
        existing.is_active = True
    await db.commit()
    return {"status": "registered"}


@router.delete("/device-token", status_code=status.HTTP_200_OK)
async def unregister_device_token(
    payload: DeviceTokenRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    existing = (
        await db.execute(
            select(DevicePushToken).where(
                DevicePushToken.expo_push_token == payload.expo_push_token.strip(),
                DevicePushToken.user_id == current_user.id,
            )
        )
    ).scalar_one_or_none()
    if existing is not None:
        existing.is_active = False
        await db.commit()
    return {"status": "unregistered"}


@router.post("/test-push", status_code=status.HTTP_200_OK)
async def send_test_push(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    tokens = (
        await db.execute(
            select(DevicePushToken).where(
                DevicePushToken.user_id == current_user.id,
                DevicePushToken.is_active.is_(True),
            )
        )
    ).scalars().all()
    if not tokens:
        return {
            "status": "no_token",
            "detail": "No active push token registered for this account yet.",
            "sent": 0,
            "errors": [],
        }

    result = await send_expo_push_notification(
        db,
        [current_user.id],
        "approval_changes",
        "Magic Approvals Test Notification",
        "Background push notifications are working on your device.",
        {"category": "approval_changes"},
        bypass_preference_check=True,
    )
    return {"status": "sent" if result["sent"] > 0 else "error", **result}
