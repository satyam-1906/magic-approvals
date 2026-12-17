from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.database import get_db
from app.core.permissions import get_current_user
from app.core.security import hash_password
from app.integrations.cloudinary.service import upload_public_media
from app.modules.auth.schemas import UserPublic
from app.modules.notifications.push_service import resolve_notification_prefs
from app.modules.users.models import User

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateProfileRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=160)
    department: str | None = Field(default=None, max_length=160)


class NotificationPreferencesOut(BaseModel):
    invitations: bool = True
    approval_changes: bool = True
    new_approvals: bool = True
    biometric_verification: bool = True


class NotificationPreferencesUpdate(BaseModel):
    invitations: bool | None = None
    approval_changes: bool | None = None
    new_approvals: bool | None = None
    biometric_verification: bool | None = None


class SetPasswordRequest(BaseModel):
    new_password: str = Field(min_length=8, max_length=128)


@router.get("/me", response_model=UserPublic)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserPublic.model_validate(current_user)


@router.get("/me/notification-preferences", response_model=NotificationPreferencesOut)
async def get_notification_preferences(current_user: User = Depends(get_current_user)):
    return NotificationPreferencesOut(**resolve_notification_prefs(current_user.notification_preferences))


@router.patch("/me/notification-preferences", response_model=NotificationPreferencesOut)
async def update_notification_preferences(
    payload: NotificationPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prefs = resolve_notification_prefs(current_user.notification_preferences)
    for k, v in payload.model_dump(exclude_none=True).items():
        prefs[k] = v
    current_user.notification_preferences = prefs
    await db.commit()
    await db.refresh(current_user)
    return NotificationPreferencesOut(**prefs)


@router.post("/me/set-password", response_model=UserPublic)
async def set_password_for_oauth_user(
    payload: SetPasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    current_user.password_hash = hash_password(payload.new_password)
    current_user.has_password = True
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.patch("/me", response_model=UserPublic)
async def update_me(
    payload: UpdateProfileRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if payload.full_name is not None:
        current_user.full_name = payload.full_name.strip()
    if payload.department is not None:
        current_user.department = payload.department.strip()
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.get("/me/notification-preferences", response_model=NotificationPreferencesOut)
async def get_notification_preferences(current_user: User = Depends(get_current_user)):
    return NotificationPreferencesOut(**resolve_notification_prefs(current_user.notification_preferences))


@router.patch("/me/notification-preferences", response_model=NotificationPreferencesOut)
async def update_notification_preferences(
    payload: NotificationPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prefs = resolve_notification_prefs(current_user.notification_preferences)
    for k, v in payload.model_dump(exclude_none=True).items():
        prefs[k] = v
    current_user.notification_preferences = prefs
    await db.commit()
    await db.refresh(current_user)
    return NotificationPreferencesOut(**prefs)


@router.post("/me/set-password", response_model=UserPublic)
async def set_password_for_oauth_user(
    payload: SetPasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    current_user.password_hash = hash_password(payload.new_password)
    current_user.has_password = True
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.post("/me/avatar", response_model=UserPublic)
async def upload_avatar(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    content = await file.read()
    url = upload_public_media(content, folder="avatars", public_id=str(current_user.id))
    if url:
        current_user.avatar_url = url
        await db.commit()
        await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.get("/me/notification-preferences", response_model=NotificationPreferencesOut)
async def get_notification_preferences(current_user: User = Depends(get_current_user)):
    return NotificationPreferencesOut(**resolve_notification_prefs(current_user.notification_preferences))


@router.patch("/me/notification-preferences", response_model=NotificationPreferencesOut)
async def update_notification_preferences(
    payload: NotificationPreferencesUpdate,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    prefs = resolve_notification_prefs(current_user.notification_preferences)
    for k, v in payload.model_dump(exclude_none=True).items():
        prefs[k] = v
    current_user.notification_preferences = prefs
    await db.commit()
    await db.refresh(current_user)
    return NotificationPreferencesOut(**prefs)


@router.post("/me/set-password", response_model=UserPublic)
async def set_password_for_oauth_user(
    payload: SetPasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    current_user.password_hash = hash_password(payload.new_password)
    current_user.has_password = True
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)
