import uuid
from datetime import datetime, timedelta, timezone
from urllib.parse import urlencode

import httpx
from fastapi import APIRouter, Body, Depends, HTTPException, Request, Response, status
from fastapi.responses import RedirectResponse
import jwt
from sqlalchemy import func, select
from sqlalchemy.exc import IntegrityError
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
from app.modules.auth.otp_service import hash_email_otp, issue_email_verification_otp
from app.modules.auth.schemas import (
    ForgotPasswordRequest,
    LoginRequest,
    OAuthExchangeRequest,
    RefreshRequest,
    RegisterRequest,
    ResetPasswordRequest,
    TokenPairResponse,
    UserPublic,
    VerifyEmailOtpRequest,
    VerifyEmailRequest,
)
from app.modules.notifications.models import AuditLog
from app.modules.users.models import AuthToken, EmailVerificationOtp, User, UserSession

router = APIRouter(prefix="/auth", tags=["Authentication"])

ACCESS_COOKIE_NAME = "ma_access_token"
REFRESH_COOKIE_NAME = "ma_refresh_token"


def _is_https_request(request: Request) -> bool:
    settings = get_settings()
    return (
        request.url.scheme == "https"
        or request.headers.get("x-forwarded-proto", "").lower() == "https"
        or settings.APP_BASE_URL.startswith("https://")
    )


def _set_auth_cookies(
    response: Response,
    request: Request,
    access_token: str,
    refresh_token: str,
) -> None:
    settings = get_settings()
    is_secure = _is_https_request(request)
    samesite = "none" if is_secure else "lax"
    refresh_max_age = settings.REFRESH_TOKEN_EXPIRE_DAYS * 24 * 60 * 60

    response.set_cookie(
        key=ACCESS_COOKIE_NAME,
        value=access_token,
        httponly=True,
        secure=is_secure,
        samesite=samesite,
        max_age=settings.ACCESS_TOKEN_EXPIRE_MINUTES * 60,
        path="/",
    )
    response.set_cookie(
        key=REFRESH_COOKIE_NAME,
        value=refresh_token,
        httponly=True,
        secure=is_secure,
        samesite=samesite,
        max_age=refresh_max_age,
        path="/",
    )


def _clear_auth_cookies(response: Response, request: Request) -> None:
    is_secure = _is_https_request(request)
    samesite = "none" if is_secure else "lax"
    response.delete_cookie(ACCESS_COOKIE_NAME, path="/", samesite=samesite, secure=is_secure)
    response.delete_cookie(REFRESH_COOKIE_NAME, path="/", samesite=samesite, secure=is_secure)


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
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    await _rate_limit_auth(request, "register")
    today = datetime.now(timezone.utc).date()
    dob = payload.date_of_birth
    age = today.year - dob.year - ((today.month, today.day) < (dob.month, dob.day))
    if age < 18:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must be 18 or older to consent.",
        )
    if not payload.accepted_terms:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="You must confirm that you are 18+ and agree to the Terms of Service and Privacy Policy.",
        )

    email_norm = payload.email.strip().lower()

    existing = await db.execute(select(User).where(func.lower(User.email) == email_norm))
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
        date_of_birth=payload.date_of_birth,
        tos_accepted_at=datetime.now(timezone.utc),
    )
    db.add(user)
    try:
        await db.flush()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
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

    outbox = await issue_email_verification_otp(db, user, user.email)

    db.add(
        AuditLog(
            actor_user_id=user.id,
            action="auth.register",
            resource_type="user",
            resource_id=str(user.id),
            ip_address=request.client.host if request.client else None,
        )
    )

    try:
        await db.commit()
    except IntegrityError:
        await db.rollback()
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="An account with this email already exists",
        )
    await db.refresh(user)
    await dispatch_outbox_item(db, outbox)
    await db.commit()

    access_tok = create_access_token(str(user.id), user.email)
    _set_auth_cookies(response, request, access_tok, refresh_tok)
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


@router.post("/send-verification-otp")
async def send_verification_otp(
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _rate_limit_auth(request, "send-otp")
    if current_user.is_email_verified:
        return {"message": "Email is already verified"}
    outbox = await issue_email_verification_otp(db, current_user, current_user.email)
    await db.commit()
    await dispatch_outbox_item(db, outbox)
    await db.commit()
    return {"message": f"Verification code sent to {current_user.email}"}


@router.post("/verify-email-otp", response_model=UserPublic)
async def verify_email_otp(
    payload: VerifyEmailOtpRequest,
    request: Request,
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    await _rate_limit_auth(request, "verify-otp")
    now = datetime.now(timezone.utc)
    email_norm = current_user.email.strip().lower()

    res = await db.execute(
        select(EmailVerificationOtp)
        .where(
            EmailVerificationOtp.user_id == current_user.id,
            EmailVerificationOtp.email == email_norm,
            EmailVerificationOtp.used_at.is_(None),
        )
        .order_by(EmailVerificationOtp.created_at.desc())
        .limit(1)
    )
    record = res.scalar_one_or_none()
    if (
        record is None
        or record.attempts >= 5
        or record.expires_at.replace(tzinfo=timezone.utc) < now
    ):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Verification code is invalid or expired. Please request a new code.",
        )

    expected_hash = hash_email_otp(str(current_user.id), email_norm, payload.otp)
    if expected_hash != record.otp_hash:
        record.attempts += 1
        await db.commit()
        remaining = max(0, 5 - record.attempts)
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Invalid verification code. {remaining} attempt(s) remaining.",
        )

    record.used_at = now
    current_user.is_email_verified = True
    await db.commit()
    await db.refresh(current_user)
    return UserPublic.model_validate(current_user)


@router.post("/login", response_model=TokenPairResponse)
async def login(
    payload: LoginRequest,
    request: Request,
    response: Response,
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
    _set_auth_cookies(response, request, access_tok, refresh_tok)
    return TokenPairResponse(
        access_token=access_tok,
        refresh_token=refresh_tok,
        user=UserPublic.model_validate(user),
    )


@router.post("/refresh", response_model=TokenPairResponse)
async def refresh_tokens(
    request: Request,
    response: Response,
    payload: RefreshRequest | None = Body(default=None),
    db: AsyncSession = Depends(get_db),
):
    raw_refresh = (
        payload.refresh_token
        if payload and payload.refresh_token
        else request.cookies.get(REFRESH_COOKIE_NAME)
    )
    if not raw_refresh:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Refresh token missing",
        )
    try:
        decoded = decode_refresh_token(raw_refresh)
        user_id = uuid.UUID(decoded["sub"])
        session_id = uuid.UUID(decoded["sid"])
    except (jwt.PyJWTError, KeyError, ValueError):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or expired refresh token",
        )

    tok_hash = hash_token(raw_refresh)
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

    new_access = create_access_token(str(user.id), user.email)
    _set_auth_cookies(response, request, new_access, new_refresh)
    return TokenPairResponse(
        access_token=new_access,
        refresh_token=new_refresh,
        user=UserPublic.model_validate(user),
    )


@router.post("/logout")
async def logout(
    request: Request,
    response: Response,
    payload: RefreshRequest | None = Body(default=None),
    current_user: User = Depends(get_current_user),
    db: AsyncSession = Depends(get_db),
):
    raw_refresh = (
        payload.refresh_token
        if payload and payload.refresh_token
        else request.cookies.get(REFRESH_COOKIE_NAME)
    )
    if raw_refresh:
        tok_hash = hash_token(raw_refresh)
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
    _clear_auth_cookies(response, request)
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
                "action_url": f"{settings.FRONTEND_URL.rstrip('/')}/reset-password?token={raw_reset}",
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
    user.has_password = True
    record.used_at = now
    await db.commit()
    return {"message": "Password updated successfully"}


def _oauth_callback_url(request: Request) -> str:
    url = str(request.url_for("google_callback"))
    if _is_https_request(request) and url.startswith("http://"):
        url = "https://" + url[len("http://"):]
    return url


@router.get("/google/login")
async def google_login(request: Request):
    settings = get_settings()
    if not settings.OAUTH_WEB_CLIENT_ID or not settings.OAUTH_WEB_CLIENT_SECRET:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Google OAuth is not configured on the server.",
        )

    state = jwt.encode(
        {
            "purpose": "google_oauth_state",
            "exp": int((datetime.now(timezone.utc) + timedelta(minutes=10)).timestamp()),
        },
        settings.ACCESS_TOKEN_SECRET,
        algorithm="HS256",
    )
    params = urlencode(
        {
            "client_id": settings.OAUTH_WEB_CLIENT_ID,
            "redirect_uri": _oauth_callback_url(request),
            "response_type": "code",
            "scope": "openid email profile",
            "state": state,
            "access_type": "offline",
            "prompt": "select_account",
        }
    )
    return RedirectResponse(f"https://accounts.google.com/o/oauth2/v2/auth?{params}")


@router.get("/google/callback", name="google_callback")
async def google_callback(
    request: Request,
    code: str | None = None,
    state: str | None = None,
    error: str | None = None,
    db: AsyncSession = Depends(get_db),
):
    settings = get_settings()
    frontend_login = f"{settings.FRONTEND_URL.rstrip('/')}/login"

    if error or not code or not state:
        return RedirectResponse(f"{frontend_login}?oauth_error=Google+sign-in+was+cancelled.")

    try:
        decoded = jwt.decode(
            state,
            settings.ACCESS_TOKEN_SECRET,
            algorithms=["HS256"],
        )
        if decoded.get("purpose") != "google_oauth_state":
            raise ValueError("Invalid OAuth state")
    except Exception:
        return RedirectResponse(f"{frontend_login}?oauth_error=Invalid+or+expired+OAuth+state.")

    async with httpx.AsyncClient(timeout=15.0) as client:
        token_resp = await client.post(
            "https://oauth2.googleapis.com/token",
            data={
                "code": code,
                "client_id": settings.OAUTH_WEB_CLIENT_ID,
                "client_secret": settings.OAUTH_WEB_CLIENT_SECRET,
                "redirect_uri": _oauth_callback_url(request),
                "grant_type": "authorization_code",
            },
        )
        if token_resp.status_code >= 400:
            return RedirectResponse(f"{frontend_login}?oauth_error=Google+token+exchange+failed.")
        token_data = token_resp.json()
        google_access = token_data.get("access_token")
        if not google_access:
            return RedirectResponse(f"{frontend_login}?oauth_error=Missing+Google+access+token.")

        info_resp = await client.get(
            "https://www.googleapis.com/oauth2/v2/userinfo",
            headers={"Authorization": f"Bearer {google_access}"},
        )
        if info_resp.status_code >= 400:
            return RedirectResponse(f"{frontend_login}?oauth_error=Unable+to+fetch+Google+profile.")
        info = info_resp.json()

    email_norm = (info.get("email") or "").strip().lower()
    if not email_norm:
        return RedirectResponse(f"{frontend_login}?oauth_error=Google+account+has+no+email.")

    res = await db.execute(select(User).where(User.email == email_norm))
    user = res.scalar_one_or_none()
    if user is None:
        user = User(
            email=email_norm,
            full_name=(info.get("name") or email_norm.split("@")[0]).strip()[:160],
            password_hash=hash_password(generate_random_token(32)),
            department="General",
            avatar_url=info.get("picture"),
            is_email_verified=True,
            has_password=False,
        )
        db.add(user)
        await db.flush()
        db.add(
            AuditLog(
                actor_user_id=user.id,
                action="auth.register_google",
                resource_type="user",
                resource_id=str(user.id),
                ip_address=request.client.host if request.client else None,
            )
        )
    else:
        if not user.is_active:
            return RedirectResponse(f"{frontend_login}?oauth_error=Account+is+disabled.")
        user.is_email_verified = True
        if not user.avatar_url and info.get("picture"):
            user.avatar_url = info.get("picture")
        db.add(
            AuditLog(
                actor_user_id=user.id,
                action="auth.login_google",
                resource_type="user",
                resource_id=str(user.id),
                ip_address=request.client.host if request.client else None,
            )
        )

    raw_exchange = generate_random_token()
    db.add(
        AuthToken(
            user_id=user.id,
            purpose="oauth_exchange",
            token_hash=hash_token(raw_exchange),
            expires_at=datetime.now(timezone.utc) + timedelta(minutes=5),
        )
    )
    await db.commit()
    return RedirectResponse(f"{frontend_login}?oauth_code={raw_exchange}")


@router.post("/google/exchange", response_model=TokenPairResponse)
async def google_exchange(
    payload: OAuthExchangeRequest,
    request: Request,
    response: Response,
    db: AsyncSession = Depends(get_db),
):
    tok_hash = hash_token(payload.code)
    rec = (
        await db.execute(
            select(AuthToken).where(
                AuthToken.token_hash == tok_hash,
                AuthToken.purpose == "oauth_exchange",
            )
        )
    ).scalar_one_or_none()
    now = datetime.now(timezone.utc)
    if rec is None or rec.used_at is not None or rec.expires_at.replace(tzinfo=timezone.utc) < now:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="OAuth exchange code is invalid or expired.",
        )

    user = (await db.execute(select(User).where(User.id == rec.user_id))).scalar_one()
    rec.used_at = now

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
    await db.commit()
    await db.refresh(user)

    access_tok = create_access_token(str(user.id), user.email)
    _set_auth_cookies(response, request, access_tok, refresh_tok)
    return TokenPairResponse(
        access_token=access_tok,
        refresh_token=refresh_tok,
        user=UserPublic.model_validate(user),
    )
