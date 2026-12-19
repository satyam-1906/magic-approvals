import io
import uuid

import pytest
from httpx import ASGITransport, AsyncClient
from PIL import Image
from pypdf import PdfReader
from reportlab.pdfgen import canvas

from app.core.database import AsyncSessionLocal, Base, engine
from app.main import app
from app.modules.organizations.models import OrganizationMembership


def _make_png_bytes(color: tuple[int, int, int] = (20, 40, 180)) -> bytes:
    buf = io.BytesIO()
    img = Image.new("RGB", (210, 90), color)
    img.save(buf, format="PNG")
    return buf.getvalue()


def _make_pdf_bytes(text: str) -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    c.drawString(72, 720, text)
    c.showPage()
    c.save()
    return buf.getvalue()


@pytest.mark.asyncio
async def test_signature_upload_and_approval_pdf_export():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)

    suffix = uuid.uuid4().hex[:8]
    password = "StrongPassword123!"

    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://test") as client:
        # Register Owner, Reviewer 1 (uploads signature), Reviewer 2 (no signature), and Regular Member (forbidden)
        users = {}
        for key, name in [
            ("owner", "Owner User"),
            ("rev1", "Reviewer One"),
            ("rev2", "Reviewer Two"),
            ("outsider_member", "Regular Member"),
        ]:
            res = await client.post(
                "/api/v1/auth/register",
                json={
                    "email": f"{key}_{suffix}@example.com",
                    "full_name": name,
                    "password": password,
                    "department": "CSE",
                    "date_of_birth": "1999-05-15",
                    "accepted_terms": True,
                },
            )
            assert res.status_code == 201, res.text
            users[key] = res.json()

        owner_h = {"Authorization": f"Bearer {users['owner']['access_token']}"}
        rev1_h = {"Authorization": f"Bearer {users['rev1']['access_token']}"}
        rev2_h = {"Authorization": f"Bearer {users['rev2']['access_token']}"}
        mem_h = {"Authorization": f"Bearer {users['outsider_member']['access_token']}"}

        # 1. Reviewer 1 uploads, previews, replaces, and verifies signature image
        sig_png = _make_png_bytes()
        up_sig = await client.post(
            "/api/v1/users/me/signature",
            headers=rev1_h,
            files={"file": ("sig.png", sig_png, "image/png")},
        )
        assert up_sig.status_code == 200, up_sig.text
        assert up_sig.json()["has_signature_image"] is True

        prev_sig = await client.get("/api/v1/users/me/signature-image", headers=rev1_h)
        assert prev_sig.status_code == 200
        assert prev_sig.headers["content-type"].startswith("image/png")

        # 2. Owner creates org and adds rev1, rev2, and regular member
        org_res = await client.post(
            "/api/v1/organizations",
            headers=owner_h,
            json={
                "name": f"Export Org {suffix}",
                "short_code": f"EX{suffix[:4].upper()}",
                "institution": "Test Institute",
                "org_type": "Student Club",
                "description": "Export test",
            },
        )
        assert org_res.status_code == 201
        org_id = uuid.UUID(org_res.json()["id"])

        async with AsyncSessionLocal() as db:
            for key, cat, perms in [
                ("rev1", "Verifier", ["org:read", "approvals:read", "approvals:review", "comments:read", "comments:write"]),
                ("rev2", "Verifier", ["org:read", "approvals:read", "approvals:review", "comments:read", "comments:write"]),
                ("outsider_member", "Member", ["org:read", "approvals:read", "approvals:create"]),
            ]:
                db.add(
                    OrganizationMembership(
                        organization_id=org_id,
                        user_id=uuid.UUID(users[key]["user"]["id"]),
                        role=cat,
                        access_category=cat,
                        permissions=perms,
                        department="CSE",
                        status="Active",
                    )
                )
            await db.commit()

        # 3. Create approval with 2-layer workflow
        apr_res = await client.post(
            f"/api/v1/organizations/{org_id}/approvals",
            headers=owner_h,
            json={
                "title": "Annual Symposium Export Test",
                "event_type": "Symposium",
                "event_date": "28 Feb 2026",
                "venue": "Main Auditorium",
                "submit_immediately": False,
                "workflow_steps": [
                    {
                        "step_order": 1,
                        "reviewer_user_id": users["rev1"]["user"]["id"],
                        "reviewer_name": "Reviewer One",
                        "reviewer_role": "Faculty Coordinator",
                        "department": "CSE",
                    },
                    {
                        "step_order": 2,
                        "reviewer_user_id": users["rev2"]["user"]["id"],
                        "reviewer_name": "Reviewer Two",
                        "reviewer_role": "Dean",
                        "department": "Admin",
                    },
                ],
            },
        )
        assert apr_res.status_code == 201, apr_res.text
        apr_id = apr_res.json()["id"]

        # 4. Upload original PDF + image attachment
        orig_pdf = _make_pdf_bytes("ORIGINAL PROPOSAL DOCUMENT PAGE 1")
        up1 = await client.post(
            f"/api/v1/approvals/{apr_id}/documents",
            headers=owner_h,
            files={"file": ("proposal.pdf", orig_pdf, "application/pdf")},
        )
        assert up1.status_code == 201, up1.text

        att_png = _make_png_bytes((200, 60, 40))
        up2 = await client.post(
            f"/api/v1/approvals/{apr_id}/documents",
            headers=owner_h,
            files={"file": ("budget_chart.png", att_png, "image/png")},
        )
        assert up2.status_code == 201, up2.text

        # Submit & both reviewers approve
        sub = await client.post(f"/api/v1/approvals/{apr_id}/submit", headers=owner_h)
        assert sub.status_code == 200

        a1 = await client.post(
            f"/api/v1/approvals/{apr_id}/approve",
            headers=rev1_h,
            json={"comment": "Looks great from Faculty Coordinator."},
        )
        assert a1.status_code == 200

        a2 = await client.post(
            f"/api/v1/approvals/{apr_id}/approve",
            headers=rev2_h,
            json={"comment": "Approved by Dean without uploaded signature."},
        )
        assert a2.status_code == 200

        # 5. Non-reviewer non-admin member is forbidden (403)
        forb = await client.get(f"/api/v1/approvals/{apr_id}/export-pdf", headers=mem_h)
        assert forb.status_code == 403

        # 6. Owner and Reviewer can export single combined PDF
        exp_owner = await client.get(f"/api/v1/approvals/{apr_id}/export-pdf", headers=owner_h)
        assert exp_owner.status_code == 200
        assert exp_owner.headers["content-type"] == "application/pdf"

        exp_rev = await client.get(f"/api/v1/approvals/{apr_id}/export-pdf", headers=rev1_h)
        assert exp_rev.status_code == 200

        reader = PdfReader(io.BytesIO(exp_owner.content))
        # Page 1: original PDF, Page 2: image attachment, Page 3: Reviewer Signatures & Comments
        assert len(reader.pages) == 3
        p1_text = reader.pages[0].extract_text() or ""
        p3_text = reader.pages[2].extract_text() or ""
        assert "ORIGINAL PROPOSAL DOCUMENT PAGE 1" in p1_text
        assert "Looks great from Faculty Coordinator." in p3_text
        assert "Approved by Dean without uploaded signature." in p3_text
        assert "Signature not uploaded" in p3_text

        # 7. Delete signature works cleanly
        del_sig = await client.delete("/api/v1/users/me/signature", headers=rev1_h)
        assert del_sig.status_code == 200
        assert del_sig.json()["has_signature_image"] is False
