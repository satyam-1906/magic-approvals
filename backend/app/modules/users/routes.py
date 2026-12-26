import io
from datetime import date, datetime, timezone

from fastapi import APIRouter, Depends, File, HTTPException, Response, UploadFile, status
from PIL import Image
from pydantic import BaseModel, EmailStr, Field
from sqlalchemy import delete, func, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.permissions import get_current_user
from app.core.security import hash_password, verify_password
from app.integrations.aws_s3.service import get_storage_backend
from app.integrations.cloudinary.service import upload_public_media
from app.integrations.resend.service import dispatch_outbox_item
from app.modules.auth.otp_service import issue_email_verification_otp
from app.modules.auth.schemas import UserPublic
from app.modules.notifications.models import Notification, NotificationOutbox
from app.modules.notifications.push_service import resolve_notification_prefs
from app.modules.organizations.models import Invitation, OrganizationMembership
from app.modules.users.deletion_service import (
    check_account_deletion_eligibility,
    request_account_deletion,
)
from app.modules.users.models import AuthToken, DevicePushToken, User, UserSession, utcnow

router = APIRouter(prefix="/users", tags=["Users"])


class UpdateProfileRequest(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=160)
    department: str | None = Field(default=None, max_length=160)
    email: EmailStr | None = None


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


class ChangePasswordRequest(BaseModel):
    current_password: str = Field(min_length=1, max_length=128)
    new_password: str = Field(min_length=8, max_length=128)


class SetReviewerPasscodeRequest(BaseModel):
    passcode: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class VerifyPasswordForPasscodeResetRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)


class ResetReviewerPasscodeRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)
    new_passcode: str = Field(min_length=6, max_length=6, pattern=r"^\d{6}$")


class CompleteDobRequest(BaseModel):
    date_of_birth: date
    accepted_terms: bool = False


class CompleteDobResponse(BaseModel):
    status: str
    deleted: bool
    message: str
    user: UserPublic | None = None


class SoloAdminOrgOut(BaseModel):
    id: str
    name: str
    short_code: str


class DeleteAccountCheckOut(BaseModel):
    can_delete: bool
    has_password: bool
    solo_admin_organizations: list[SoloAdminOrgOut]


class DeleteAccountRequest(BaseModel):
    password: str = Field(min_length=1, max_length=128)


class DeleteAccountResponse(BaseModel):
    status: str
    account_id: str
    destruction_date: str
    retention_days: int
    message: str


@router.get("/me", response_model=UserPublic)
async def get_me(current_user: User = Depends(get_current_user)):
    return UserPublic.model_validate(current_user)


@router.post("/me/reviewer-passcode", response_model=UserPublic)
async def set_initial_reviewer_passcode(
    payload: SetReviewerPasscodeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.reviewer_passcode_hash:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reviewer passcode is already set. Use reset passcode instead.",
        )
    current_user.reviewer_passcode_hash = hash_password(payload.passcode)
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.post("/me/reviewer-passcode/verify-password")
async def verify_password_for_passcode_reset(
    payload: VerifyPasswordForPasscodeResetRequest,
    current_user: User = Depends(get_current_user),
):
    if not current_user.has_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please set an account password first before resetting your reviewer passcode.",
        )
    if not verify_password(payload.password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect account password.",
        )
    return {"verified": True}


@router.post("/me/reviewer-passcode/reset", response_model=UserPublic)
async def reset_reviewer_passcode(
    payload: ResetReviewerPasscodeRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.has_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Please set an account password first before resetting your reviewer passcode.",
        )
    if not verify_password(payload.password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Incorrect account password.",
        )
    current_user.reviewer_passcode_hash = hash_password(payload.new_passcode)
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

    outbox = None
    if payload.email is not None:
        new_email = str(payload.email).strip().lower()
        if new_email != current_user.email.lower():
            existing = await db.execute(
                select(User.id).where(
                    func.lower(User.email) == new_email,
                    User.id != current_user.id,
                )
            )
            if existing.scalar_one_or_none() is not None:
                raise HTTPException(
                    status_code=status.HTTP_409_CONFLICT,
                    detail="An account with this email already exists",
                )
            current_user.email = new_email
            current_user.is_email_verified = False
            outbox = await issue_email_verification_otp(db, current_user, new_email)

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    if outbox is not None:
        await dispatch_outbox_item(db, outbox)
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


@router.post("/me/signature", response_model=UserPublic)
async def upload_signature_image(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    allowed_types = {"image/png", "image/jpeg", "image/jpg", "image/webp"}
    if (file.content_type or "").lower() not in allowed_types:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Signature must be a PNG, JPEG, or WebP image.",
        )
    raw = await file.read()
    if not raw or len(raw) > 5 * 1024 * 1024:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Signature image must be between 1 byte and 5 MB.",
        )
    try:
        img = Image.open(io.BytesIO(raw))
        img.verify()
        img = Image.open(io.BytesIO(raw)).convert("RGBA")
        out_buf = io.BytesIO()
        img.save(out_buf, format="PNG")
        png_bytes = out_buf.getvalue()
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid image file for signature.",
        )

    storage, _ = get_storage_backend()
    key = f"signatures/{current_user.id}.png"
    storage.put_bytes(key, png_bytes, "image/png")
    current_user.signature_image_key = key
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.get("/me/signature-image")
async def get_signature_image(
    current_user: User = Depends(get_current_user),
):
    if not current_user.signature_image_key:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No signature image uploaded.",
        )
    storage, _ = get_storage_backend()
    try:
        data = storage.get_bytes(current_user.signature_image_key)
    except FileNotFoundError:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Signature image not found.",
        )
    return Response(
        content=data,
        media_type="image/png",
        headers={"Cache-Control": "no-store"},
    )


@router.delete("/me/signature", response_model=UserPublic)
async def delete_signature_image(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if current_user.signature_image_key:
        storage, _ = get_storage_backend()
        try:
            storage.delete(current_user.signature_image_key)
        except Exception:
            pass
        current_user.signature_image_key = None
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
    if current_user.has_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Password is already set. Use change password to update it.",
        )
    current_user.password_hash = hash_password(payload.new_password)
    current_user.has_password = True
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.post("/me/change-password", response_model=UserPublic)
async def change_password_for_user(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    if not current_user.has_password:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="No password is set for this account yet. Please set a password first.",
        )
    if not verify_password(payload.current_password, current_user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Current password is incorrect.",
        )
    current_user.password_hash = hash_password(payload.new_password)
    current_user.has_password = True
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.post("/me/complete-dob", response_model=CompleteDobResponse)
async def complete_dob_for_oauth_user(
    payload: CompleteDobRequest,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    today = datetime.now(timezone.utc).date()
    dob = payload.date_of_birth
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))

    if age < 18:
        email_lower = current_user.email.lower()
        await db.execute(delete(AuthToken).where(AuthToken.user_id == current_user.id))
        await db.execute(delete(UserSession).where(UserSession.user_id == current_user.id))
        await db.execute(delete(DevicePushToken).where(DevicePushToken.user_id == current_user.id))
        await db.execute(delete(Notification).where(Notification.user_id == current_user.id))
        await db.execute(
            delete(NotificationOutbox).where(func.lower(NotificationOutbox.recipient_email) == email_lower)
        )
        await db.execute(
            delete(OrganizationMembership).where(OrganizationMembership.user_id == current_user.id)
        )
        await db.execute(delete(Invitation).where(func.lower(Invitation.email) == email_lower))
        await db.delete(current_user)
        await db.commit()

        settings = get_settings()
        secure_cookie = settings.APP_ENV.lower() == "production"
        for cookie_name in ("ma_refresh_token", "ma_access_token"):
            response.delete_cookie(
                key=cookie_name,
                path="/",
                httponly=True,
                secure=secure_cookie,
                samesite="lax",
            )
        return CompleteDobResponse(
            status="rejected_underage",
            deleted=True,
            message="You are under 18 and cannot consent. Your account has been removed.",
        )

    if not payload.accepted_terms:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must confirm that you are 18+ and agree to the Terms of Service and Privacy Policy.",
        )

    current_user.date_of_birth = payload.date_of_birth
    current_user.tos_accepted_at = utcnow()
    await db.commit()
    await db.refresh(current_user)
    return CompleteDobResponse(
        status="verified",
        deleted=False,
        message="Date of birth verified.",
        user=UserPublic.model_validate(current_user),
    )


@router.get("/me/delete-account/check", response_model=DeleteAccountCheckOut)
async def check_delete_account(
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    return await check_account_deletion_eligibility(current_user, db)


@router.post("/me/delete-account", response_model=DeleteAccountResponse)
async def delete_account(
    payload: DeleteAccountRequest,
    response: Response,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    entry = await request_account_deletion(current_user, payload.password, db)
    settings = get_settings()
    secure_cookie = settings.APP_ENV.lower() == "production"
    for cookie_name in ("ma_refresh_token", "ma_access_token"):
        response.delete_cookie(
            key=cookie_name,
            path="/",
            httponly=True,
            secure=secure_cookie,
            samesite="lax",
        )
    return DeleteAccountResponse(
        status="anonymised",
        account_id=str(entry.account_id),
        destruction_date=entry.destruction_date.isoformat(),
        retention_days=180,
        message=(
            "Your account has been anonymised and signed out. Your legal retention record will be "
            f"destroyed on {entry.destruction_date.strftime('%d %b %Y')}."
        ),
    )
