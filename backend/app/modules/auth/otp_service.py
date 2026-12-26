import secrets
from datetime import datetime, timedelta, timezone

from sqlalchemy import update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.security import hash_token
from app.integrations.resend.service import enqueue_email
from app.modules.notifications.models import NotificationOutbox
from app.modules.users.models import EmailVerificationOtp, User

OTP_EXPIRY_MINUTES = 10


def hash_email_otp(user_id: str, email: str, otp: str) -> str:
    return hash_token(f"{user_id}:{email.strip().lower()}:{otp.strip()}")


async def issue_email_verification_otp(
    db: AsyncSession,
    user: User,
    target_email: str,
) -> NotificationOutbox:
    """
    Invalidate prior unused OTPs for this user, create a fresh 6-digit OTP
    valid for 10 minutes, and enqueue the verification email.
    """
    now = datetime.now(timezone.utc)
    email_norm = target_email.strip().lower()

    await db.execute(
        update(EmailVerificationOtp)
        .where(
            EmailVerificationOtp.user_id == user.id,
            EmailVerificationOtp.used_at.is_(None),
        )
        .values(used_at=now)
    )

    otp_code = f"{secrets.randbelow(1_000_000):06d}"
    db.add(
        EmailVerificationOtp(
            user_id=user.id,
            email=email_norm,
            otp_hash=hash_email_otp(str(user.id), email_norm, otp_code),
            expires_at=now + timedelta(minutes=OTP_EXPIRY_MINUTES),
        )
    )

    return await enqueue_email(
        db,
        recipient_email=email_norm,
        template_name="email_verify_otp",
        subject="Your Magic Approvals verification code",
        payload={
            "title": "Verify your email address",
            "body": (
                f"Hello {user.full_name}, your 6-digit Magic Approvals verification code is: "
                f"{otp_code}. This code expires in {OTP_EXPIRY_MINUTES} minutes."
            ),
        },
    )
