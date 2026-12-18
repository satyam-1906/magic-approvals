import asyncio
import uuid

import pytest
from httpx import ASGITransport, AsyncClient
from sqlalchemy import select

from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app
from app.modules.organizations.models import Organization, OrganizationMembership
from app.modules.users.deletion_service import process_account_deletion_queue
from app.modules.users.models import AccountDeletionQueue, User


@pytest.mark.asyncio
async def test_delete_account_solo_admin_transfer_and_worker_cascade():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    suffix = uuid.uuid4().hex[:8]
    owner_email = f"owner_{suffix}@example.com"
    admin2_email = f"admin2_{suffix}@example.com"
    password = "StrongPassword123!"

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # 1. Register owner & second user
        r1 = await client.post(
            "/api/v1/auth/register",
            json={
                "email": owner_email,
                "full_name": "Original Owner",
                "password": password,
                "department": "CSE",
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
            },
        )
        assert r2.status_code == 201, r2.text
        admin2_id = uuid.UUID(r2.json()["user"]["id"])

        headers = {"Authorization": f"Bearer {owner_token}"}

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
        assert len(chk.json()["solo_admin_organizations"]) == 1

        bad_del = await client.post(
            "/api/v1/users/me/delete-account",
            headers=headers,
            json={"password": password},
        )
        assert bad_del.status_code == 400

        # 4. Add second user as Admin in the org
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
            await db.commit()

        # 5. Now eligibility check passes
        chk2 = await client.get("/api/v1/users/me/delete-account/check", headers=headers)
        assert chk2.status_code == 200
        assert chk2.json()["can_delete"] is True

        # 6. Wrong password fails
        wrong_pw = await client.post(
            "/api/v1/users/me/delete-account",
            headers=headers,
            json={"password": "WrongPassword999"},
        )
        assert wrong_pw.status_code == 401

        # 7. Correct password schedules deletion, transfers ownership, removes membership
        ok_del = await client.post(
            "/api/v1/users/me/delete-account",
            headers=headers,
            json={"password": password},
        )
        assert ok_del.status_code == 200, ok_del.text
        assert ok_del.json()["timer_days"] == 90

    # Verify DB state after scheduling
    async with AsyncSessionLocal() as db:
        org = (await db.execute(select(Organization).where(Organization.id == org_id))).scalar_one()
        assert org.created_by == admin2_id

        old_membership = (
            await db.execute(
                select(OrganizationMembership).where(
                    OrganizationMembership.organization_id == org_id,
                    OrganizationMembership.user_id == owner_id,
                )
            )
        ).scalar_one_or_none()
        assert old_membership is None

        queue_row = (
            await db.execute(
                select(AccountDeletionQueue).where(AccountDeletionQueue.account_id == owner_id)
            )
        ).scalar_one()
        assert queue_row.timer == 90

        # 8. Simulate 89 daily runs -> timer becomes 1, account still exists
        for _ in range(89):
            res = await process_account_deletion_queue(db)
            assert res["deleted_count"] == 0

        queue_row_1 = (
            await db.execute(
                select(AccountDeletionQueue).where(AccountDeletionQueue.account_id == owner_id)
            )
        ).scalar_one()
        assert queue_row_1.timer == 1

        # 9. 90th run -> timer hits 0, account and queue entry are deleted cleanly
        res90 = await process_account_deletion_queue(db)
        assert res90["deleted_count"] == 1
        assert str(owner_id) in res90["deleted_ids"]

        deleted_user = (
            await db.execute(select(User).where(User.id == owner_id))
        ).scalar_one_or_none()
        assert deleted_user is None

        # Organization and new owner remain intact
        surviving_org = (
            await db.execute(select(Organization).where(Organization.id == org_id))
        ).scalar_one_or_none()
        assert surviving_org is not None
        assert surviving_org.created_by == admin2_id
