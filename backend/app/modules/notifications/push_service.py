import logging
import uuid
from typing import Any, Dict, Iterable, List, Optional

import httpx
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.users.models import DevicePushToken, User

logger = logging.getLogger(__name__)

EXPO_PUSH_URL = "https://exp.host/--/api/v2/push/send"

DEFAULT_NOTIFICATION_PREFS: Dict[str, bool] = {
    "invitations": True,
    "approval_changes": True,
    "new_approvals": True,
    "biometric_verification": True,
}


def resolve_notification_prefs(raw: Optional[dict]) -> Dict[str, bool]:
    prefs = dict(DEFAULT_NOTIFICATION_PREFS)
    if isinstance(raw, dict):
        for key in DEFAULT_NOTIFICATION_PREFS:
            if key in raw and isinstance(raw[key], bool):
                prefs[key] = raw[key]
    return prefs


async def send_expo_push_notification(
    db: AsyncSession,
    user_ids: Iterable[uuid.UUID],
    category: str,
    title: str,
    body: str,
    data: Optional[Dict[str, Any]] = None,
    bypass_preference_check: bool = False,
) -> Dict[str, Any]:
    """
    Sends push notifications via Expo Push API to active device tokens for users
    who have the given notification category enabled in their preferences.
    Failures are logged and never roll back business transactions.
    """
    unique_ids = list({uid for uid in user_ids if uid is not None})
    if not unique_ids:
        return {"sent": 0, "errors": [], "tickets": []}

    try:
        users = (
            await db.execute(select(User).where(User.id.in_(unique_ids), User.is_active.is_(True)))
        ).scalars().all()
        eligible_ids = [
            u.id
            for u in users
            if bypass_preference_check
            or resolve_notification_prefs(u.notification_preferences).get(category, True)
        ]
        if not eligible_ids:
            return {"sent": 0, "errors": [], "tickets": []}

        tokens = (
            await db.execute(
                select(DevicePushToken).where(
                    DevicePushToken.user_id.in_(eligible_ids),
                    DevicePushToken.is_active.is_(True),
                )
            )
        ).scalars().all()
        if not tokens:
            return {"sent": 0, "errors": [], "tickets": []}

        messages: List[Dict[str, Any]] = [
            {
                "to": t.expo_push_token,
                "sound": "default",
                "priority": "high",
                "channelId": "default",
                "title": title,
                "body": body,
                "data": {"category": category, **(data or {})},
            }
            for t in tokens
        ]

        async with httpx.AsyncClient(timeout=8.0) as client:
            resp = await client.post(
                EXPO_PUSH_URL,
                json=messages,
                headers={"Accept": "application/json", "Content-Type": "application/json"},
            )
            if resp.status_code >= 400:
                logger.warning("Expo push API returned %s: %s", resp.status_code, resp.text)
                return {"sent": 0, "errors": [f"HTTP {resp.status_code}: {resp.text}"], "tickets": []}

            payload = resp.json()
            tickets = payload.get("data", []) if isinstance(payload, dict) else []
            errors: List[str] = []
            deactivated = False
            for idx, ticket in enumerate(tickets):
                if isinstance(ticket, dict) and ticket.get("status") == "error":
                    msg = ticket.get("message") or "Unknown Expo push error"
                    err_code = (ticket.get("details") or {}).get("error")
                    logger.warning("Expo push ticket error (%s): %s", err_code, msg)
                    errors.append(f"{err_code or 'error'}: {msg}")
                    if err_code == "DeviceNotRegistered" and idx < len(tokens):
                        tokens[idx].is_active = False
                        deactivated = True
            if deactivated:
                await db.commit()
            return {"sent": len(tokens) - len(errors), "errors": errors, "tickets": tickets}
    except Exception as exc:
        logger.warning("Expo push delivery skipped due to error: %s", exc)
        return {"sent": 0, "errors": [str(exc)], "tickets": []}
