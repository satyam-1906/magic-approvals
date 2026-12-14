import logging
from datetime import datetime, timezone
from typing import Any, Dict

import resend
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.modules.notifications.models import NotificationOutbox

logger = logging.getLogger(__name__)


def render_email_html(template_name: str, payload: Dict[str, Any]) -> str:
    title = payload.get("title", "Magic Approvals Notification")
    body = payload.get("body", "")
    action_url = payload.get("action_url", "")
    action_label = payload.get("action_label", "Open Magic Approvals")

    button_html = ""
    if action_url:
        button_html = f"""
        <p style="margin:24px 0;">
          <a href="{action_url}"
             style="background:#3457D5;color:#ffffff;text-decoration:none;padding:10px 18px;border-radius:8px;font-weight:600;font-size:14px;display:inline-block;">
            {action_label}
          </a>
        </p>
        """

    return f"""
    <div style="font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:560px;margin:0 auto;padding:24px;color:#17212B;background:#FFFFFF;border:1px solid #E4EAF0;border-radius:12px;">
      <div style="font-size:12px;font-weight:600;color:#3457D5;letter-spacing:0.04em;text-transform:uppercase;">
        Magic Approvals · {template_name.replace('_', ' ')}
      </div>
      <h2 style="margin:12px 0 8px;font-size:20px;line-height:1.3;">{title}</h2>
      <p style="font-size:14px;line-height:1.6;color:#526170;">{body}</p>
      {button_html}
      <hr style="border:none;border-top:1px solid #E4EAF0;margin:24px 0 12px;" />
      <p style="font-size:12px;color:#7C8996;">
        Institutional Approval Workflow Platform · Automated notification
      </p>
    </div>
    """


async def enqueue_email(
    db: AsyncSession,
    recipient_email: str,
    template_name: str,
    subject: str,
    payload: Dict[str, Any],
) -> NotificationOutbox:
    item = NotificationOutbox(
        recipient_email=recipient_email,
        template_name=template_name,
        subject=subject,
        payload_json=payload,
        status="pending",
    )
    db.add(item)
    return item


async def dispatch_outbox_item(db: AsyncSession, item: NotificationOutbox) -> None:
    """Best-effort Resend delivery; never raises to break an approval transaction."""
    settings = get_settings()
    item.attempts += 1

    if not settings.RESEND_API_KEY:
        item.status = "sent"
        item.provider_message_id = "dev-local-noop"
        item.sent_at = datetime.now(timezone.utc)
        logger.info(
            "Resend not configured; simulated email '%s' to %s",
            item.subject,
            item.recipient_email,
        )
        return

    try:
        resend.api_key = settings.RESEND_API_KEY
        html = render_email_html(item.template_name, item.payload_json)
        resp = resend.Emails.send(
            {
                "from": settings.RESEND_FROM_EMAIL,
                "to": [item.recipient_email],
                "subject": item.subject,
                "html": html,
            }
        )
        item.status = "sent"
        item.provider_message_id = resp.get("id") if isinstance(resp, dict) else str(resp)
        item.sent_at = datetime.now(timezone.utc)
    except Exception as exc:
        item.status = "failed"
        item.last_error = str(exc)[:500]
        logger.warning("Resend delivery failed (outbox %s): %s", item.id, exc)
