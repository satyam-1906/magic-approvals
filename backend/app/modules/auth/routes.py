import uuid
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Request, status
import jwt
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.database import get_db
from app.core.permissions import get_current_user
from app.core.redis import redis_client
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_refresh_token,
    generate_random_token,
    hash_password,
    hash_token,
    verify_password,
)
from app.integrations.resend.service import dispatch_outbox_item, enqueue_email
from app.modules.auth.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenPairResponse,
    UserPublic,
    VerifyEmailRequest,
)
from app.modules.notifications.models import AuditLog
from app.modules.users.models import AuthToken, User, UserSession

router = APIRouter(prefix="/auth", tags=["Authentication"])


async def _rate_limit_auth(request: Request, action: str) -> None:
    settings = get_settings()
    if not settings.RATE_LIMIT_ENABLED:
        return
    ip = request.client.host if request.client else "unknown"
    allowed = await redis_client.check_rate_limit(
        f"rl:auth:{action}:{ip}", settings.RATE_LIMIT_PER_MINUTE
    )
    if not allowed:
        raise HTTPException(
            status_code=status.HTTP_429_TOO_MANY_REQUESTS,
            detail="Too many authentication attempts. Please try again shortly.",
        )


@router.post("/register", response_model=TokenPairResponse, status_code=status.HTTP_201_CREATED)
async def register(
    payload: RegisterRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    await _rate_limit_auth(request, "register")
    email_norm = payload.email.strip().lower()

    existing = await db.execute(select(User).where(User.email == email_norm))
    if existing.scalar_one_or_none() is not None:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )

    user = User(
        email=email_norm,
        full_name=payload.full_name.strip(),
        password_hash=hash_password(payload.password),
        department=payload.department.strip() or "General",
        is_email_verified=False,
    )
    db.add(user)
    await db.flush()

    raw_verify = generate_random_token()
    db.add(
        AuthToken(
            user_id=user.id,
            purpose="email_verify",
            token_hash=hash_token(raw_verify),
            expires_at=datetime.now(timezone.utc) + timedelta(hours=24),
        )
    )

    session_id = uuid.uuid4()
    refresh_tok, refresh_exp = create_refresh_token(str(user.id), str(session_id))
    db.add(
        UserSession(
            id=session_id,
            user_id=user.id,
            refresh_token_hash=hash_token(refresh_tok),
            user_agent=request.headers.get("user-agent"),
            ip_address=request.client.host if request.client else None,
            expires_at=refresh_exp,
        )
    )

    settings = get_settings()
    outbox = await enqueue_email(
        db,
        recipient_email=user.email,
        template_name="email_verify",
        subject="Verify your Magic Approvals account",
        payload={
            "title": "Confirm your email address",
            "body": f"Welcome to Magic Approvals, {user.full_name}. Verify your email to activate institutional notifications.",
            "action_url": f"{settings.FRONTEND_URL}/verify-email?token={raw_verify}",
            "action_label": "Verify Email",
        },
    )

    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="auth.register",
            resource_type="user",
            resource_id=str(user.id),
            ip_address=request.client.host if request.client else None,
        )
    )

    await db.commit()
    await db.refresh(user)
    await dispatch_outbox_item(db, outbox)
    await db.commit()

    access_tok = create_access_token(str(user.id), user.email)
    return TokenPairResponse(
        access_token=access_tok,
        refresh_token=refresh_tok,
        user=UserPublic.model_validate(user),
    )


@router.post("/verify-email")
async def verify_email(payload: VerifyEmailRequest, db: AsyncSession = Depends(get_db)):
    tok_hash = hash_token(payload.token)
    res = await db.execute(
        select(AuthToken).where(
            AuthToken.token_hash == tok_hash,
            AuthToken.purpose == "email_verify",
        )
    )
    record = res.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if record is None or record.used_at is not None or record.expires_at.replace(tzinfo=timezone.utc) < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification token is invalid or expired",
        )

    user_res = await db.execute(select(User).where(User.id == record.user_id))
    user = user_res.scalar_one()
    user.is_email_verified = True
    record.used_at = now
    await db.commit()
    return {"message": "Email verified successfully"}


@router.post("/login", response_model=TokenPairResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    await _rate_limit_auth(request, "login")
    email_norm = payload.email.strip().lower()
    res = await db.execute(select(User).where(User.email == email_norm))
    user = res.scalar_one_or_none()

    if user is None or not verify_password(payload.password, user.password_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Account is deactivated",
        )

    session_id = uuid.uuid4()
    refresh_tok, refresh_exp = create_refresh_token(str(user.id), str(session_id))
    db.add(
        UserSession(
            id=session_id,
            user_id=user.id,
            refresh_token_hash=hash_token(refresh_tok),
            user_agent=request.headers.get("user-agent"),
            ip_address=request.client.host if request.client else None,
            expires_at=refresh_exp,
        )
    )
    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="auth.login",
            resource_type="session",
            resource_id=str(session_id),
            ip_address=request.client.host if request.client else None,
        )
    )
    await db.commit()

    access_tok = create_access_token(str(user.id), user.email)
    return TokenPairResponse(
        access_token=access_tok,
        refresh_token=refresh_tok,
        user=UserPublic.model_validate(user),
    )


@router.post("/refresh", response_model=TokenPairResponse)
async def refresh_tokens(
    payload: RefreshRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    try:
        decoded = decode_refresh_token(payload.refresh_token)
        user_id = uuid.UUID(decoded["sub"])
        session_id = uuid.UUID(decoded["sid"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    tok_hash = hash_token(payload.refresh_token)
    sess_res = await db.execute(
        select(UserSession).where(
            UserSession.id == session_id,
            UserSession.user_id == user_id,
            UserSession.refresh_token_hash == tok_hash,
        )
    )
    session = sess_res.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if (
        session is None
        or session.revoked_at is not None
        or session.expires_at.replace(tzinfo=timezone.utc) < now
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Session expired or revoked",
        )

    user_res = await db.execute(select(User).where(User.id == user_id))
    user = user_res.scalar_one()

    # Rotate refresh token
    new_refresh, new_exp = create_refresh_token(str(user.id), str(session.id))
    session.refresh_token_hash = hash_token(new_refresh)
    session.expires_at = new_exp
    await db.commit()

    return TokenPairResponse(
        access_token=create_access_token(str(user.id), user.email),
        refresh_token=new_refresh,
        user=UserPublic.model_validate(user),
    )


@router.post("/logout")
async def logout(
    payload: RefreshRequest,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    tok_hash = hash_token(payload.refresh_token)
    res = await db.execute(
        select(UserSession).where(
            UserSession.user_id == current_user.id,
            UserSession.refresh_token_hash == tok_hash,
        )
    )
    session = res.scalar_one_or_none()
    if session is not None:
        session.revoked_at = datetime.now(timezone.utc)
        await db.commit()
    return {"message": "Signed out successfully"}


@router.post("/forgot-password")
async def forgot_password(
    payload: ForgotPasswordRequest,
    request: Request,
    db: AsyncSession = Depends(get_db),
):
    await _rate_limit_auth(request, "forgot-password")
    email_norm = payload.email.strip().lower()
    res = await db.execute(select(User).where(User.email == email_norm))
    user = res.scalar_one_or_none()
    if user is not None:
        raw_reset = generate_random_token()
        db.add(
            AuthToken(
                user_id=user.id,
                purpose="password_reset",
                token_hash=hash_token(raw_reset),
                expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
            )
        )
        settings = get_settings()
        outbox = await enqueue_email(
            db,
            recipient_email=user.email,
            template_name="password_reset",
            subject="Reset your Magic Approvals password",
            payload={
                "title": "Password reset requested",
                "body": "Use the link below within 60 minutes to set a new password.",
                "action_url": f"{settings.FRONTEND_URL}/reset-password?token={raw_reset}",
                "action_label": "Reset Password",
            },
        )
        await db.commit()
        await dispatch_outbox_item(db, outbox)
        await db.commit()

    return {"message": "If an account exists for that email, a reset link has been sent."}


@router.post("/reset-password")
async def reset_password(payload: ResetPasswordRequest, db: AsyncSession = Depends(get_db)):
    tok_hash = hash_token(payload.token)
    res = await db.execute(
        select(AuthToken).where(
            AuthToken.token_hash == tok_hash,
            AuthToken.purpose == "password_reset",
        )
    )
    record = res.scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if record is None or record.used_at is not None or record.expires_at.replace(tzinfo=timezone.utc) < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Reset token is invalid or expired",
        )

    user_res = await db.execute(select(User).where(User.id == record.user_id))
    user = user_res.scalar_one()
    user.password_hash = hash_password(payload.new_password)
    record.used_at = now
    await db.commit()
    return {"message": "Password updated successfully"}
