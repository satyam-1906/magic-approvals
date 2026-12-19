import hashlib
import hmac
import json
import uuid
from datetime import datetime, timedelta, timezone
from unittest.mock import patch

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from app.core.config import get_settings
from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app
from app.modules.subscriptions.entitlements import TIERS, ist_year_month
from app.modules.subscriptions.models import (
    SubscriptionPayment,
    SubscriptionUsage,
    UserSubscription,
)


def _sign_checkout(payment_id: str, sub_id: str, secret: str) -> str:
    return hmac.new(
        secret.encode("utf-8"),
        f"{payment_id}|{sub_id}".encode("utf-8"),
        hashlib.sha256,
    ).hexdigest()


def _sign_webhook(raw_body: bytes, secret: str) -> str:
    return hmac.new(secret.encode("utf-8"), raw_body, hashlib.sha256).hexdigest()


@pytest.mark.asyncio
async def test_subscription_limits_razorpay_checkout_and_webhooks(monkeypatch):
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    settings = get_settings()
    monkeypatch.setattr(settings, "RAZORPAY_KEY_ID", "rzp_test_key123")
    monkeypatch.setattr(settings, "RAZORPAY_KEY_SECRET", "rzp_test_secret_123456")
    monkeypatch.setattr(settings, "RAZORPAY_WEBHOOK_SECRET", "whsec_test_123456")
    monkeypatch.setattr(settings, "RAZORPAY_MODE", "test")
    monkeypatch.setattr(settings, "RAZORPAY_PLAN_STARTER", "plan_starter_test")
    monkeypatch.setattr(settings, "RAZORPAY_PLAN_GROWTH", "plan_growth_test")
    monkeypatch.setattr(settings, "RAZORPAY_PLAN_INSTITUTION", "plan_inst_test")
    monkeypatch.setattr(settings, "RAZORPAY_PLAN_TEST", "plan_5inr_test")

    suffix = uuid.uuid4().hex[:8]
    password = "StrongPassword123!"
    transport = ASGITransport(app=app)

    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register -> defaults to Free tier
        reg = await client.post(
            "/api/v1/auth/register",
            json={
                "email": f"sub_{suffix}@example.com",
                "full_name": "Sub Owner",
                "password": password,
                "department": "CSE",
                "date_of_birth": "1998-03-15",
                "accepted_terms": True,
            },
        )
        assert reg.status_code == 201, reg.text
        token = reg.json()["access_token"]
        user_id = uuid.UUID(reg.json()["user"]["id"])
        headers = {"Authorization": f"Bearer {token}"}

        me_sub = await client.get("/api/v1/subscriptions/me", headers=headers)
        assert me_sub.status_code == 200
        assert me_sub.json()["tier_id"] == "free"

        # Plans in test mode include ₹5 Test tier
        plans = await client.get("/api/v1/subscriptions/plans")
        assert plans.status_code == 200
        tier_ids = [p["tier_id"] for p in plans.json()]
        assert {"free", "starter", "growth", "institution", "test"}.issubset(set(tier_ids))

        # 2. Free org limit = 1
        org1 = await client.post(
            "/api/v1/organizations",
            headers=headers,
            json={
                "name": f"Sub Org 1 {suffix}",
                "short_code": f"S1{suffix[:4].upper()}",
                "institution": "Test Inst",
                "org_type": "Student Club",
                "description": "First org",
            },
        )
        assert org1.status_code == 201, org1.text
        org1_id = uuid.UUID(org1.json()["id"])

        org2_blocked = await client.post(
            "/api/v1/organizations",
            headers=headers,
            json={
                "name": f"Sub Org 2 {suffix}",
                "short_code": f"S2{suffix[:4].upper()}",
                "institution": "Test Inst",
                "org_type": "Student Club",
                "description": "Second org",
            },
        )
        assert org2_blocked.status_code == 403
        assert org2_blocked.json()["detail"]["code"] == "SUBSCRIPTION_LIMIT_REACHED"
        assert org2_blocked.json()["detail"]["resource"] == "organizations"

        # 3. Free workflow limit = 3
        for i in range(3):
            wf = await client.post(
                f"/api/v1/organizations/{org1_id}/approval-categories",
                headers=headers,
                json={
                    "name": f"Flow {i} {suffix}",
                    "layers": [
                        {
                            "layer_name": "Stage 1",
                            "approver_user_id": str(user_id),
                        }
                    ],
                },
            )
            assert wf.status_code == 201, wf.text

        wf_blocked = await client.post(
            f"/api/v1/organizations/{org1_id}/approval-categories",
            headers=headers,
            json={
                "name": f"Flow Blocked {suffix}",
                "layers": [{"layer_name": "Stage 1", "approver_user_id": str(user_id)}],
            },
        )
        assert wf_blocked.status_code == 403
        assert wf_blocked.json()["detail"]["resource"] == "workflows"

        # 4. Free member limit = 10 (1 owner + 9 pending invites = 10; 10th invite blocked)
        bulk_9 = await client.post(
            f"/api/v1/organizations/{org1_id}/invitations/bulk",
            headers=headers,
            json={
                "emails": [f"m{i}_{suffix}@example.com" for i in range(9)],
                "role": "Member",
                "access_category": "Member",
                "department": "CSE",
            },
        )
        assert bulk_9.status_code == 201, bulk_9.text

        inv_blocked = await client.post(
            f"/api/v1/organizations/{org1_id}/invitations",
            headers=headers,
            json={
                "email": f"m_over_{suffix}@example.com",
                "role": "Member",
                "access_category": "Member",
                "department": "CSE",
            },
        )
        assert inv_blocked.status_code == 403
        assert inv_blocked.json()["detail"]["resource"] == "members"

        # 5. Monthly approval limit (30 on Free): drafts don't consume; 30th succeeds, 31st blocks
        year, month = ist_year_month()
        async with AsyncSessionLocal() as db:
            db.add(
                SubscriptionUsage(
                    organization_id=org1_id,
                    period_year=year,
                    period_month=month,
                    approval_requests_used=29,
                )
            )
            await db.commit()

        # Draft creation does not consume allowance
        draft_apr = await client.post(
            f"/api/v1/organizations/{org1_id}/approvals",
            headers=headers,
            json={
                "title": "Draft Event",
                "event_type": "Workshop",
                "event_date": "28 Feb 2026",
                "venue": "Lab",
                "submit_immediately": False,
            },
        )
        assert draft_apr.status_code == 201

        # 30th submission succeeds
        sub_30 = await client.post(
            f"/api/v1/organizations/{org1_id}/approvals",
            headers=headers,
            json={
                "title": "30th Event",
                "event_type": "Workshop",
                "event_date": "28 Feb 2026",
                "venue": "Lab",
                "submit_immediately": True,
            },
        )
        assert sub_30.status_code == 201, sub_30.text

        # 31st submission blocked
        sub_31 = await client.post(
            f"/api/v1/organizations/{org1_id}/approvals",
            headers=headers,
            json={
                "title": "31st Event",
                "event_type": "Workshop",
                "event_date": "28 Feb 2026",
                "venue": "Lab",
                "submit_immediately": True,
            },
        )
        assert sub_31.status_code == 403
        assert sub_31.json()["detail"]["resource"] == "monthly_approvals"

        # 6. Live mode rejects Test tier
        monkeypatch.setattr(settings, "RAZORPAY_MODE", "live")
        monkeypatch.setattr(settings, "RAZORPAY_LIVE_PURCHASES_ENABLED", True)
        test_in_live = await client.post(
            "/api/v1/subscriptions/checkout",
            headers=headers,
            json={"tier_id": "test"},
        )
        assert test_in_live.status_code == 403
        monkeypatch.setattr(settings, "RAZORPAY_MODE", "test")

        # 7. Checkout + invalid signature rejection + valid verification (mocked Razorpay)
        fake_sub_id = f"sub_rzp_{suffix}"
        fake_pay_id = f"pay_rzp_{suffix}"
        with (
            patch(
                "app.modules.subscriptions.razorpay_service.create_razorpay_subscription",
                return_value={"id": fake_sub_id, "status": "created", "short_url": "https://rzp.io/i/test"},
            ),
            patch(
                "app.modules.subscriptions.razorpay_service.fetch_razorpay_subscription",
                return_value={
                    "id": fake_sub_id,
                    "status": "active",
                    "plan_id": "plan_growth_test",
                    "current_start": int(datetime.now(timezone.utc).timestamp()),
                    "current_end": int((datetime.now(timezone.utc) + timedelta(days=30)).timestamp()),
                    "charge_at": int((datetime.now(timezone.utc) + timedelta(days=30)).timestamp()),
                },
            ),
            patch(
                "app.modules.subscriptions.razorpay_service.fetch_razorpay_payment",
                return_value={
                    "id": fake_pay_id,
                    "amount": 149900,
                    "currency": "INR",
                    "status": "captured",
                    "method": "upi",
                    "invoice_id": f"inv_{suffix}",
                },
            ),
        ):
            chk = await client.post(
                "/api/v1/subscriptions/checkout",
                headers=headers,
                json={"tier_id": "growth"},
            )
            assert chk.status_code == 200, chk.text
            assert chk.json()["razorpay_subscription_id"] == fake_sub_id
            assert chk.json()["amount_paise"] == TIERS["growth"].amount_paise

            bad_verify = await client.post(
                "/api/v1/subscriptions/verify",
                headers=headers,
                json={
                    "razorpay_payment_id": fake_pay_id,
                    "razorpay_subscription_id": fake_sub_id,
                    "razorpay_signature": "invalid_sig_0000",
                },
            )
            assert bad_verify.status_code == 400

            good_sig = _sign_checkout(fake_pay_id, fake_sub_id, "rzp_test_secret_123456")
            ok_verify = await client.post(
                "/api/v1/subscriptions/verify",
                headers=headers,
                json={
                    "razorpay_payment_id": fake_pay_id,
                    "razorpay_subscription_id": fake_sub_id,
                    "razorpay_signature": good_sig,
                },
            )
            assert ok_verify.status_code == 200, ok_verify.text
            assert ok_verify.json()["tier_id"] == "growth"
            assert ok_verify.json()["status"] == "active"

        # Growth plan unlocks creating a 2nd organization
        org2_ok = await client.post(
            "/api/v1/organizations",
            headers=headers,
            json={
                "name": f"Sub Org 2 {suffix}",
                "short_code": f"S2{suffix[:4].upper()}",
                "institution": "Test Inst",
                "org_type": "Student Club",
                "description": "Second org unlocked",
            },
        )
        assert org2_ok.status_code == 201, org2_ok.text

        # 8. Webhook signature verification + idempotent processing
        wh_payload = json.dumps(
            {
                "event": "subscription.charged",
                "payload": {
                    "subscription": {
                        "entity": {
                            "id": fake_sub_id,
                            "plan_id": "plan_growth_test",
                            "status": "active",
                        }
                    },
                    "payment": {
                        "entity": {
                            "id": f"pay_wh_{suffix}",
                            "subscription_id": fake_sub_id,
                            "amount": 149900,
                            "currency": "INR",
                            "status": "captured",
                            "method": "card",
                        }
                    },
                },
            }
        ).encode("utf-8")

        bad_wh = await client.post(
            "/api/v1/subscriptions/webhook",
            content=wh_payload,
            headers={"X-Razorpay-Signature": "bad_wh_sig", "X-Razorpay-Event-Id": f"evt_{suffix}"},
        )
        assert bad_wh.status_code == 400

        wh_sig = _sign_webhook(wh_payload, "whsec_test_123456")
        ok_wh1 = await client.post(
            "/api/v1/subscriptions/webhook",
            content=wh_payload,
            headers={"X-Razorpay-Signature": wh_sig, "X-Razorpay-Event-Id": f"evt_{suffix}"},
        )
        assert ok_wh1.status_code == 200
        assert ok_wh1.json()["status"] == "processed"

        # Duplicate webhook returns duplicate without double-recording payment
        ok_wh2 = await client.post(
            "/api/v1/subscriptions/webhook",
            content=wh_payload,
            headers={"X-Razorpay-Signature": wh_sig, "X-Razorpay-Event-Id": f"evt_{suffix}"},
        )
        assert ok_wh2.status_code == 200
        assert ok_wh2.json()["status"] == "duplicate"

        # 9. End-of-cycle cancellation preserves Growth entitlements until period end
        with patch(
            "app.modules.subscriptions.razorpay_service.cancel_razorpay_subscription",
            return_value={"id": fake_sub_id, "status": "active"},
        ):
            cancel_res = await client.post(
                "/api/v1/subscriptions/cancel",
                headers=headers,
                json={"cancel_at_cycle_end": True},
            )
            assert cancel_res.status_code == 200
            assert cancel_res.json()["cancel_at_cycle_end"] is True
            assert cancel_res.json()["tier_id"] == "growth"

        # Payment history shows both verified checkout payment and webhook charged payment
        pays = await client.get("/api/v1/subscriptions/payments", headers=headers)
        assert pays.status_code == 200
        assert len(pays.json()) == 2
