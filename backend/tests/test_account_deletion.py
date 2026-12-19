from datetime import timedelta
import uuid

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app
from app.modules.approvals.models import ActivityLog, Approval, ApprovalWorkflowStep
from app.modules.notifications.models import NotificationOutbox
from app.modules.organizations.models import Organization, OrganizationMembership
from app.modules.users.deletion_service import purge_expired_legal_retention_records
from app.modules.users.models import LegalRetentionRecord, User, utcnow


@pytest.mark.asyncio
async def test_anonymise_tombstone_legal_retention_and_admin_takeover():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    suffix = uuid.uuid4().hex[:8]
    owner_email = f"owner_{suffix}@example.com"
    admin2_email = f"admin2_{suffix}@example.com"
    password = "StrongPassword123!"

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register owner & second admin user
        r1 = await client.post(
            "/api/v1/auth/register",
            json={
                "email": owner_email,
                "full_name": "Original Owner",
                "password": password,
                "department": "CSE",
                "date_of_birth": "2000-01-15",
                "accepted_terms": True,
            },
        )
        assert r1.status_code == 201, r1.text
        owner_token = r1.json()["access_token"]
        owner_id = uuid.UUID(r1.json()["user"]["id"])

        r2 = await client.post(
            "/api/v1/auth/register",
            json={
                "email": admin2_email,
                "full_name": "Second Admin",
                "password": password,
                "department": "CSE",
                "date_of_birth": "2000-01-15",
                "accepted_terms": True,
            },
        )
        assert r2.status_code == 201, r2.text
        admin2_token = r2.json()["access_token"]
        admin2_id = uuid.UUID(r2.json()["user"]["id"])

        headers = {"Authorization": f"Bearer {owner_token}"}
        admin2_headers = {"Authorization": f"Bearer {admin2_token}"}

        # 2. Owner creates an organization
        org_res = await client.post(
            "/api/v1/organizations",
            headers=headers,
            json={
                "name": f"Delete Test Org {suffix}",
                "short_code": f"DT{suffix[:4].upper()}",
                "institution": "Test Institute",
                "org_type": "Student Club",
                "description": "Test org",
            },
        )
        assert org_res.status_code == 201, org_res.text
        org_id = uuid.UUID(org_res.json()["id"])

        # 3. Solo admin check must block deletion
        chk = await client.get("/api/v1/users/me/delete-account/check", headers=headers)
        assert chk.status_code == 200
        assert chk.json()["can_delete"] is False

        bad_del = await client.post(
            "/api/v1/users/me/delete-account",
            headers=headers,
            json={"password": password},
        )
        assert bad_del.status_code == 400

        # 4. Add second user as Admin and create an approved approval owned by owner_id
        async with AsyncSessionLocal() as db:
            db.add(
                OrganizationMembership(
                    organization_id=org_id,
                    user_id=admin2_id,
                    role="Co-Admin",
                    access_category="Admin",
                    permissions=["org:read", "org:write", "org:delete", "team:read", "team:write"],
                    department="CSE",
                    status="Active",
                )
            )
            apr = Approval(
                request_code=f"MA-DEL-{suffix[:6].upper()}",
                organization_id=org_id,
                created_by=owner_id,
                title="Approved Tech Event",
                event_type="Symposium",
                event_date="28 Feb 2026",
                venue="Main Hall",
                status="approved",
                summary_json={"overview": "Test"},
                important_dates=[],
            )
            db.add(apr)
            await db.flush()
            apr_id = apr.id

            db.add(
                ApprovalWorkflowStep(
                    approval_id=apr_id,
                    step_order=1,
                    parallel_group=0,
                    is_parallel=False,
                    reviewer_user_id=owner_id,
                    reviewer_name="Original Owner",
                    reviewer_role="Administrator",
                    department="CSE",
                    status="approved",
                )
            )
            db.add(
                ActivityLog(
                    approval_id=apr_id,
                    actor_id=owner_id,
                    actor_name="Original Owner",
                    actor_role="Administrator",
                    event_type="created",
                    message="Created approval",
                )
            )
            db.add(
                NotificationOutbox(
                    recipient_email=owner_email,
                    template_name="test",
                    subject="Queued email",
                    payload_json={},
                    status="pending",
                )
            )
            await db.commit()

        # 5. Confirm account deletion -> immediate anonymisation + 180-day legal copy
        ok_del = await client.post(
            "/api/v1/users/me/delete-account",
            headers=headers,
            json={"password": password},
        )
        assert ok_del.status_code == 200, ok_del.text
        assert ok_del.json()["status"] == "anonymised"
        assert ok_del.json()["retention_days"] == 180

        # 6. Original email can register again immediately because tombstone uses placeholder email
        re_reg = await client.post(
            "/api/v1/auth/register",
            json={
                "email": owner_email,
                "full_name": "Re-registered User",
                "password": password,
                "department": "CSE",
                "date_of_birth": "2000-01-15",
                "accepted_terms": True,
            },
        )
        assert re_reg.status_code == 201, re_reg.text

        # 7. Admin takes over ownership of the deleted owner's approved approval & can cancel it
        detail_before = await client.get(f"/api/v1/approvals/{apr_id}", headers=admin2_headers)
        assert detail_before.status_code == 200
        assert detail_before.json()["owner_deleted"] is True
        assert detail_before.json()["owner_name"] == "Deleted user"

        takeover = await client.post(
            f"/api/v1/approvals/{apr_id}/take-ownership",
            headers=admin2_headers,
        )
        assert takeover.status_code == 200, takeover.text
        assert takeover.json()["created_by"] == str(admin2_id)
        assert takeover.json()["owner_deleted"] is False

        cancel_res = await client.post(
            f"/api/v1/approvals/{apr_id}/cancel",
            headers=admin2_headers,
            json={"reason": "Cancelled by new admin owner"},
        )
        assert cancel_res.status_code == 200
        assert cancel_res.json()["status"] == "cancelled"

    # 8. Verify tombstone user row, text anonymisation, outbox removal, and 180-day legal copy purge
    async with AsyncSessionLocal() as db:
        tombstone = (await db.execute(select(User).where(User.id == owner_id))).scalar_one()
        assert tombstone.is_deleted is True
        assert tombstone.is_active is False
        assert tombstone.email == f"deleted_{owner_id}@deleted.local"
        assert tombstone.full_name == "Deleted user"
        assert tombstone.department == ""
        assert tombstone.password_hash == ""

        step = (
            await db.execute(
                select(ApprovalWorkflowStep).where(ApprovalWorkflowStep.approval_id == apr_id)
            )
        ).scalar_one()
        assert step.reviewer_name == "Deleted user"

        log = (
            await db.execute(
                select(ActivityLog).where(
                    ActivityLog.approval_id == apr_id,
                    ActivityLog.actor_id == owner_id,
                )
            )
        ).scalar_one()
        assert log.actor_name == "Deleted user"
        assert log.actor_role == "Deleted user"

        outbox_rows = (
            await db.execute(
                select(NotificationOutbox).where(
                    NotificationOutbox.recipient_email == owner_email,
                    NotificationOutbox.template_name == "test",
                )
            )
        ).scalars().all()
        assert len(outbox_rows) == 0

        legal = (
            await db.execute(
                select(LegalRetentionRecord).where(LegalRetentionRecord.account_id == owner_id)
            )
        ).scalar_one()
        assert legal.original_email == owner_email

        # Before 180 days: legal copy still exists
        res_early = await purge_expired_legal_retention_records(db, as_of=utcnow() + timedelta(days=150))
        assert res_early["destroyed_count"] == 0

        # At/after 180 days: legal copy is destroyed, tombstone row remains
        res_due = await purge_expired_legal_retention_records(db, as_of=utcnow() + timedelta(days=181))
        assert res_due["destroyed_count"] == 1
        assert str(owner_id) in res_due["destroyed_account_ids"]

        legal_after = (
            await db.execute(
                select(LegalRetentionRecord).where(LegalRetentionRecord.account_id == owner_id)
            )
        ).scalar_one_or_none()
        assert legal_after is None

        tombstone_after = (await db.execute(select(User).where(User.id == owner_id))).scalar_one_or_none()
        assert tombstone_after is not None


@pytest.mark.asyncio
async def test_underage_registration_and_oauth_dob_rejection():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    suffix = uuid.uuid4().hex[:8]
    underage_email = f"minor_{suffix}@example.com"
    oauth_minor_email = f"oauth_minor_{suffix}@example.com"
    oauth_adult_email = f"oauth_adult_{suffix}@example.com"
    password = "StrongPassword123!"

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Under-18 registration must be rejected and no account created
        r_minor = await client.post(
            "/api/v1/auth/register",
            json={
                "email": underage_email,
                "full_name": "Minor User",
                "password": password,
                "department": "CSE",
                "date_of_birth": "2015-05-10",
                "accepted_terms": True,
            },
        )
        assert r_minor.status_code == 400
        assert "18" in r_minor.json()["detail"]

        async with AsyncSessionLocal() as db:
            minor_row = (
                await db.execute(select(User).where(User.email == underage_email))
            ).scalar_one_or_none()
            assert minor_row is None

        # 2. Simulate OAuth signup user (date_of_birth=None, has_password=False)
        from app.core.security import create_access_token, hash_password

        async with AsyncSessionLocal() as db:
            u_minor = User(
                email=oauth_minor_email,
                full_name="OAuth Minor",
                password_hash=hash_password(password),
                department="General",
                is_email_verified=True,
                has_password=False,
                date_of_birth=None,
            )
            u_adult = User(
                email=oauth_adult_email,
                full_name="OAuth Adult",
                password_hash=hash_password(password),
                department="General",
                is_email_verified=True,
                has_password=False,
                date_of_birth=None,
            )
            db.add(u_minor)
            db.add(u_adult)
            await db.commit()
            await db.refresh(u_minor)
            await db.refresh(u_adult)
            minor_id = u_minor.id
            adult_id = u_adult.id

        minor_token = create_access_token(str(minor_id), oauth_minor_email)
        adult_token = create_access_token(str(adult_id), oauth_adult_email)

        # 3. OAuth minor submits under-18 DOB -> deleted=True and account is instantly removed
        res_minor_dob = await client.post(
            "/api/v1/users/me/complete-dob",
            headers={"Authorization": f"Bearer {minor_token}"},
            json={"date_of_birth": "2014-06-01", "accepted_terms": True},
        )
        assert res_minor_dob.status_code == 200, res_minor_dob.text
        assert res_minor_dob.json()["deleted"] is True
        assert "under 18" in res_minor_dob.json()["message"].lower()

        async with AsyncSessionLocal() as db:
            deleted_oauth = (
                await db.execute(select(User).where(User.id == minor_id))
            ).scalar_one_or_none()
            assert deleted_oauth is None

        # 4. OAuth adult submits 18+ DOB -> verified and saved
        res_adult_dob = await client.post(
            "/api/v1/users/me/complete-dob",
            headers={"Authorization": f"Bearer {adult_token}"},
            json={"date_of_birth": "1999-04-20", "accepted_terms": True},
        )
        assert res_adult_dob.status_code == 200, res_adult_dob.text
        assert res_adult_dob.json()["deleted"] is False
        assert res_adult_dob.json()["user"]["date_of_birth"] == "1999-04-20"
