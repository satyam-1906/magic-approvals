import io

import pytest


@pytest.mark.asyncio
async def test_full_auth_workflow_documents_and_signatures(client):
    # 1. Register User A (Admin / Reviewer) and User B (External Org)
    reg_a = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Dr. Meera Kulkarni",
            "email": "meera@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "Student Affairs",
        },
    )
    assert reg_a.status_code == 201
    data_a = reg_a.json()
    token_a = data_a["access_token"]
    refresh_a = data_a["refresh_token"]
    user_a_id = data_a["user"]["id"]

    # Duplicate email rejected
    dup_a = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Duplicate",
            "email": "meera@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert dup_a.status_code == 409

    # Login works with Argon2id
    login_a = await client.post(
        "/api/v1/auth/login",
        json={"email": "meera@institute.edu.in", "password": "StrongPassword123!"},
    )
    assert login_a.status_code == 200

    # Refresh token rotation
    ref_res = await client.post(
        "/api/v1/auth/refresh", json={"refresh_token": refresh_a}
    )
    assert ref_res.status_code == 200
    token_a = ref_res.json()["access_token"]

    reg_b = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Outsider User",
            "email": "outsider@other.edu.in",
            "password": "StrongPassword123!",
            "department": "Mechanical",
        },
    )
    assert reg_b.status_code == 201
    token_b = reg_b.json()["access_token"]

    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    # 2. Create Organization under User A
    org_res = await client.post(
        "/api/v1/organizations",
        headers=headers_a,
        json={
            "name": "ACM Student Chapter",
            "short_code": "ACM",
            "org_type": "Student Club",
            "description": "Technical student chapter",
        },
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    # Multi-tenancy: User B cannot access Org A
    iso_res = await client.get(f"/api/v1/organizations/{org_id}", headers=headers_b)
    assert iso_res.status_code == 403

    # 3. Create Approval with 2-step workflow (Step 1: User A)
    apr_res = await client.post(
        f"/api/v1/organizations/{org_id}/approvals",
        headers=headers_a,
        json={
            "title": "Annual Tech Symposium 2026",
            "event_type": "Technical Symposium",
            "event_date": "24-25 Jan 2026",
            "venue": "Main Auditorium",
            "workflow_steps": [
                {
                    "step_order": 1,
                    "reviewer_user_id": user_a_id,
                    "reviewer_name": "Dr. Meera Kulkarni",
                    "reviewer_role": "Dean Administration",
                    "department": "Student Affairs",
                }
            ],
        },
    )
    assert apr_res.status_code == 201
    apr_id = apr_res.json()["id"]
    assert apr_res.json()["status"] == "draft"

    # 4. Upload encrypted PDF document
    pdf_bytes = b"%PDF-1.4\n%Sample symposium proposal content\n%%EOF"
    doc_res = await client.post(
        f"/api/v1/approvals/{apr_id}/documents",
        headers=headers_a,
        files={"file": ("proposal.pdf", io.BytesIO(pdf_bytes), "application/pdf")},
    )
    assert doc_res.status_code == 201
    doc_data = doc_res.json()
    assert doc_data["is_encrypted"] is True
    doc_id = doc_data["id"]

    # Download & decrypt document round-trip
    dl_res = await client.get(
        f"/api/v1/approvals/{apr_id}/documents/{doc_id}/download",
        headers=headers_a,
    )
    assert dl_res.status_code == 200
    assert dl_res.content == pdf_bytes

    # 5. Add Requirement & Comment
    req_res = await client.post(
        f"/api/v1/approvals/{apr_id}/requirements",
        headers=headers_a,
        json={
            "category": "financial",
            "label": "Refreshments",
            "value": "INR 96,000",
            "estimated_cost": 96000,
            "source_reference": "Page 3",
        },
    )
    assert req_res.status_code == 201

    cmt_res = await client.post(
        f"/api/v1/approvals/{apr_id}/comments",
        headers=headers_a,
        json={"body": "Verified speaker honorarium details."},
    )
    assert cmt_res.status_code == 201

    # 6. Submit Approval
    sub_res = await client.post(
        f"/api/v1/approvals/{apr_id}/submit", headers=headers_a
    )
    assert sub_res.status_code == 200
    assert sub_res.json()["status"] == "under_review"

    # Outsider cannot approve
    forb_res = await client.post(
        f"/api/v1/approvals/{apr_id}/approve",
        headers=headers_b,
        json={"comment": "Unauthorized"},
    )
    assert forb_res.status_code == 403

    # 7. Approve Stage 1 -> Generates RSA-PSS SHA-256 Digital Signature
    app_res = await client.post(
        f"/api/v1/approvals/{apr_id}/approve",
        headers=headers_a,
        json={"comment": "Cleared for symposium."},
    )
    assert app_res.status_code == 200
    detail = app_res.json()
    assert detail["status"] == "approved"
    assert len(detail["signatures"]) == 1
    sig_id = detail["signatures"][0]["id"]

    # Duplicate decision prevented
    dup_dec = await client.post(
        f"/api/v1/approvals/{apr_id}/approve",
        headers=headers_a,
        json={"comment": "Double approve"},
    )
    assert dup_dec.status_code == 400

    # 8. Verify Cryptographic Signature
    ver_res = await client.get(
        f"/api/v1/signatures/{sig_id}/verify", headers=headers_a
    )
    assert ver_res.status_code == 200
    ver_data = ver_res.json()
    assert ver_data["is_signature_valid"] is True
    assert ver_data["is_document_hash_matching"] is True

    # Uploading a modified document version invalidates document hash match for prior signature
    doc_v2 = await client.post(
        f"/api/v1/approvals/{apr_id}/documents",
        headers=headers_a,
        files={"file": ("proposal_v2.pdf", io.BytesIO(b"%PDF-1.4\nTampered"), "application/pdf")},
    )
    assert doc_v2.status_code == 201
    ver_after = await client.get(
        f"/api/v1/signatures/{sig_id}/verify", headers=headers_a
    )
    assert ver_after.json()["is_signature_valid"] is True
    assert ver_after.json()["is_document_hash_matching"] is False

    # 9. Metrics endpoint
    met_res = await client.get(
        f"/api/v1/organizations/{org_id}/metrics", headers=headers_a
    )
    assert met_res.status_code == 200
    assert met_res.json()["total_approvals"] == 1
    assert met_res.json()["approved_approvals"] == 1


@pytest.mark.asyncio
async def test_custom_role_presets_and_granular_permissions(client, db_session):
    # Register Owner and Invitee
    owner_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Club Owner",
            "email": "owner_perm@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert owner_res.status_code == 201
    owner_headers = {"Authorization": f"Bearer {owner_res.json()['access_token']}"}

    invitee_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Invited Admin",
            "email": "admin_perm@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "Student Affairs",
        },
    )
    assert invitee_res.status_code == 201
    invitee_headers = {"Authorization": f"Bearer {invitee_res.json()['access_token']}"}

    org_res = await client.post(
        "/api/v1/organizations",
        headers=owner_headers,
        json={"name": "Robotics Guild", "org_type": "Student Club"},
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    # Fetch built-in presets (Admin, Verifier, Member)
    cat_res = await client.get(
        f"/api/v1/organizations/{org_id}/access-categories",
        headers=owner_headers,
    )
    assert cat_res.status_code == 200
    names = [c["name"] for c in cat_res.json()["categories"]]
    assert names[:3] == ["Admin", "Verifier", "Member"]

    # Create a custom access category via Advanced invite
    inv_res = await client.post(
        f"/api/v1/organizations/{org_id}/invitations",
        headers=owner_headers,
        json={
            "email": "observer@institute.edu.in",
            "role": "Faculty Observer",
            "access_category": "Custom",
            "permissions": ["org:read", "approvals:read", "comments:read", "comments:write"],
            "department": "Dean Office",
            "save_as_category": True,
            "category_name": "Observer Preset",
            "category_description": "Read-only + comments",
        },
    )
    assert inv_res.status_code == 201

    cat_res2 = await client.get(
        f"/api/v1/organizations/{org_id}/access-categories",
        headers=owner_headers,
    )
    assert any(c["name"] == "Observer Preset" and not c["is_builtin"] for c in cat_res2.json()["categories"])

    # Owner creates an approval
    apr_res = await client.post(
        f"/api/v1/organizations/{org_id}/approvals",
        headers=owner_headers,
        json={"title": "Autonomous Drone Expo"},
    )
    assert apr_res.status_code == 201
    apr_id = apr_res.json()["id"]

    # Invite user with "Admin" preset (cannot directly edit approvals, can edit org & post comments)
    inv_admin_res = await client.post(
        f"/api/v1/organizations/{org_id}/invitations",
        headers=owner_headers,
        json={
            "email": "admin_perm@institute.edu.in",
            "role": "Operations Secretary",
            "access_category": "Admin",
            "department": "Student Affairs",
        },
    )
    assert inv_admin_res.status_code == 201

    # Directly activate membership for invitee with Admin permissions to test enforcement
    from app.modules.organizations.models import Invitation, OrganizationMembership
    from app.modules.users.models import User
    from sqlalchemy import select
    import uuid

    u = (await db_session.execute(select(User).where(User.email == "admin_perm@institute.edu.in"))).scalar_one()
    inv = (await db_session.execute(select(Invitation).where(Invitation.email == "admin_perm@institute.edu.in"))).scalar_one()
    db_session.add(
        OrganizationMembership(
            organization_id=uuid.UUID(org_id),
            user_id=u.id,
            role=inv.role,
            access_category=inv.access_category,
            permissions=inv.permissions,
            department=inv.department,
            status="Active",
        )
    )
    await db_session.commit()

    # Admin CAN edit org settings
    org_patch = await client.patch(
        f"/api/v1/organizations/{org_id}",
        headers=invitee_headers,
        json={"description": "Updated by Operations Secretary"},
    )
    assert org_patch.status_code == 200

    # Admin CANNOT directly edit an approval (403 Forbidden)
    apr_patch = await client.patch(
        f"/api/v1/approvals/{apr_id}",
        headers=invitee_headers,
        json={"title": "Hijacked Title"},
    )
    assert apr_patch.status_code == 403

    # Admin CAN post comments/remarks to request changes
    cmt_res = await client.post(
        f"/api/v1/approvals/{apr_id}/comments",
        headers=invitee_headers,
        json={"body": "Please attach the safety clearance sheet."},
    )
    assert cmt_res.status_code == 201


@pytest.mark.asyncio
async def test_approval_categories_and_unique_layer_approvers(client, db_session):
    import uuid
    from sqlalchemy import select
    from app.modules.organizations.models import OrganizationMembership
    from app.modules.users.models import User

    owner_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Org Admin",
            "email": "cat_admin@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert owner_res.status_code == 201
    admin_id = owner_res.json()["user"]["id"]
    admin_headers = {"Authorization": f"Bearer {owner_res.json()['access_token']}"}

    member_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Club Member",
            "email": "cat_member@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert member_res.status_code == 201
    member_id = member_res.json()["user"]["id"]
    member_headers = {"Authorization": f"Bearer {member_res.json()['access_token']}"}

    org_res = await client.post(
        "/api/v1/organizations",
        headers=admin_headers,
        json={"name": "Tech Council", "org_type": "Institute Council"},
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    # Add Club Member with Member access preset (no org:write)
    from app.core.permissions import PRESET_ACCESS_CATEGORIES

    db_session.add(
        OrganizationMembership(
            organization_id=uuid.UUID(org_id),
            user_id=uuid.UUID(member_id),
            role="Event Lead",
            access_category="Member",
            permissions=list(PRESET_ACCESS_CATEGORIES["Member"]["permissions"]),
            department="CSE",
            status="Active",
        )
    )
    await db_session.commit()

    # Non-admin cannot create an approval category
    forb_cat = await client.post(
        f"/api/v1/organizations/{org_id}/approval-categories",
        headers=member_headers,
        json={
            "name": "Unauthorized Category",
            "layers": [{"layer_name": "Layer 1", "approver_user_id": admin_id}],
        },
    )
    assert forb_cat.status_code == 403

    # Duplicate approver across layers is rejected
    dup_cat = await client.post(
        f"/api/v1/organizations/{org_id}/approval-categories",
        headers=admin_headers,
        json={
            "name": "Bad Category",
            "layers": [
                {"layer_name": "Layer 1", "approver_user_id": admin_id},
                {"layer_name": "Layer 2", "approver_user_id": admin_id},
            ],
        },
    )
    assert dup_cat.status_code == 400

    # Admin creates a valid 2-layer category
    good_cat = await client.post(
        f"/api/v1/organizations/{org_id}/approval-categories",
        headers=admin_headers,
        json={
            "name": "Technical Event",
            "layers": [
                {"layer_name": "Lead Review", "approver_user_id": member_id},
                {"layer_name": "Council Sign-Off", "approver_user_id": admin_id},
            ],
        },
    )
    assert good_cat.status_code == 201
    cat_id = good_cat.json()["id"]

    # Member creates an approval using that category
    apr_res = await client.post(
        f"/api/v1/organizations/{org_id}/approvals",
        headers=member_headers,
        json={
            "title": "Spring Coding Fest",
            "category_id": cat_id,
            "submit_immediately": True,
        },
    )
    assert apr_res.status_code == 201
    detail = apr_res.json()
    assert detail["category_name"] == "Technical Event"
    assert len(detail["steps"]) == 2
    assert detail["steps"][0]["reviewer_user_id"] == member_id
    assert detail["steps"][1]["reviewer_user_id"] == admin_id


@pytest.mark.asyncio
async def test_cookie_auto_signin_30_day_and_jwt_verification(client):
    # 1. Register sets 30-day HttpOnly refresh cookie + access cookie
    reg = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Cookie User",
            "email": "cookie_user@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "IT",
        },
    )
    assert reg.status_code == 201
    set_cookie_headers = reg.headers.get_list("set-cookie")
    joined_cookies = "; ".join(set_cookie_headers)
    assert "ma_access_token=" in joined_cookies
    assert "ma_refresh_token=" in joined_cookies
    assert "Max-Age=2592000" in joined_cookies  # 30 days = 30 * 24 * 60 * 60

    # 2. Protected route verifies JWT from HttpOnly cookie without Authorization header
    me_res = await client.get("/api/v1/users/me")
    assert me_res.status_code == 200
    assert me_res.json()["email"] == "cookie_user@institute.edu.in"

    # 3. Refresh endpoint rotates session using only the 30-day HttpOnly cookie
    ref_res = await client.post("/api/v1/auth/refresh", json={})
    assert ref_res.status_code == 200
    assert "ma_refresh_token=" in "; ".join(ref_res.headers.get_list("set-cookie"))

    # 4. Logout revokes session & clears cookies
    out_res = await client.post("/api/v1/auth/logout", json={})
    assert out_res.status_code == 200

    # After logout, cookie-based /users/me and /auth/refresh are rejected
    me_after = await client.get("/api/v1/users/me")
    assert me_after.status_code == 401

    # 5. Login also sets 30-day HttpOnly cookies
    login_res = await client.post(
        "/api/v1/auth/login",
        json={"email": "cookie_user@institute.edu.in", "password": "StrongPassword123!"},
    )
    assert login_res.status_code == 200
    assert "Max-Age=2592000" in "; ".join(login_res.headers.get_list("set-cookie"))


@pytest.mark.asyncio
async def test_approval_owner_only_delete_and_permission(client, db_session):
    import uuid
    from app.core.permissions import PRESET_ACCESS_CATEGORIES
    from app.modules.organizations.models import OrganizationMembership

    owner_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Org Owner",
            "email": "del_owner@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert owner_res.status_code == 201
    org_owner_headers = {"Authorization": f"Bearer {owner_res.json()['access_token']}"}

    member_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Publisher Member",
            "email": "del_member@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert member_res.status_code == 201
    member_id = member_res.json()["user"]["id"]
    member_headers = {"Authorization": f"Bearer {member_res.json()['access_token']}"}

    org_res = await client.post(
        "/api/v1/organizations",
        headers=org_owner_headers,
        json={"name": "Design Society", "org_type": "Student Club"},
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    # Member preset includes approvals:delete_own
    assert "approvals:delete_own" in PRESET_ACCESS_CATEGORIES["Member"]["permissions"]

    db_session.add(
        OrganizationMembership(
            organization_id=uuid.UUID(org_id),
            user_id=uuid.UUID(member_id),
            role="Event Lead",
            access_category="Member",
            permissions=list(PRESET_ACCESS_CATEGORIES["Member"]["permissions"]),
            department="CSE",
            status="Active",
        )
    )
    await db_session.commit()

    # Member creates & publishes an approval
    apr_res = await client.post(
        f"/api/v1/organizations/{org_id}/approvals",
        headers=member_headers,
        json={"title": "Design Expo 2026", "submit_immediately": True},
    )
    assert apr_res.status_code == 201
    apr_id = apr_res.json()["id"]

    # Org owner (NOT the approval owner) cannot delete it -> 403
    forb_del = await client.delete(
        f"/api/v1/approvals/{apr_id}",
        headers=org_owner_headers,
    )
    assert forb_del.status_code == 403

    # Approval owner CAN delete it -> 204
    ok_del = await client.delete(
        f"/api/v1/approvals/{apr_id}",
        headers=member_headers,
    )
    assert ok_del.status_code == 204

    # Subsequent GET returns 404
    get_after = await client.get(
        f"/api/v1/approvals/{apr_id}",
        headers=member_headers,
    )
    assert get_after.status_code == 404


@pytest.mark.asyncio
async def test_org_admin_delete_organization_permission(client, db_session):
    import uuid
    from app.core.permissions import PRESET_ACCESS_CATEGORIES
    from app.modules.organizations.models import OrganizationMembership

    assert "org:delete" in PRESET_ACCESS_CATEGORIES["Admin"]["permissions"]
    assert "org:delete" not in PRESET_ACCESS_CATEGORIES["Member"]["permissions"]
    assert "org:delete" not in PRESET_ACCESS_CATEGORIES["Verifier"]["permissions"]

    creator_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Creator",
            "email": "org_del_creator@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert creator_res.status_code == 201
    creator_headers = {"Authorization": f"Bearer {creator_res.json()['access_token']}"}

    member_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Regular Member",
            "email": "org_del_member@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert member_res.status_code == 201
    member_id = member_res.json()["user"]["id"]
    member_headers = {"Authorization": f"Bearer {member_res.json()['access_token']}"}

    admin_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Org Admin",
            "email": "org_del_admin@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "Admin",
        },
    )
    assert admin_res.status_code == 201
    admin_id = admin_res.json()["user"]["id"]
    admin_headers = {"Authorization": f"Bearer {admin_res.json()['access_token']}"}

    org_res = await client.post(
        "/api/v1/organizations",
        headers=creator_headers,
        json={"name": "Temporary Club", "org_type": "Student Club"},
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    db_session.add(
        OrganizationMembership(
            organization_id=uuid.UUID(org_id),
            user_id=uuid.UUID(member_id),
            role="Student",
            access_category="Member",
            permissions=list(PRESET_ACCESS_CATEGORIES["Member"]["permissions"]),
            department="CSE",
            status="Active",
        )
    )
    db_session.add(
        OrganizationMembership(
            organization_id=uuid.UUID(org_id),
            user_id=uuid.UUID(admin_id),
            role="Secretary",
            access_category="Admin",
            permissions=list(PRESET_ACCESS_CATEGORIES["Admin"]["permissions"]),
            department="Admin",
            status="Active",
        )
    )
    await db_session.commit()

    # Member cannot delete organization -> 403
    forb_del = await client.delete(
        f"/api/v1/organizations/{org_id}",
        headers=member_headers,
    )
    assert forb_del.status_code == 403

    # Admin with org:delete CAN delete organization -> 204
    ok_del = await client.delete(
        f"/api/v1/organizations/{org_id}",
        headers=admin_headers,
    )
    assert ok_del.status_code == 204

    # Organization is gone
    get_after = await client.get(
        f"/api/v1/organizations/{org_id}",
        headers=creator_headers,
    )
    assert get_after.status_code in (403, 404)


@pytest.mark.asyncio
async def test_in_app_invitations_accept_and_reject(client):
    owner_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Inviter",
            "email": "inapp_inviter@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "CSE",
        },
    )
    assert owner_res.status_code == 201
    owner_headers = {"Authorization": f"Bearer {owner_res.json()['access_token']}"}

    user_res = await client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Invitee",
            "email": "inapp_invitee@institute.edu.in",
            "password": "StrongPassword123!",
            "department": "IT",
        },
    )
    assert user_res.status_code == 201
    user_headers = {"Authorization": f"Bearer {user_res.json()['access_token']}"}

    org_res = await client.post(
        "/api/v1/organizations",
        headers=owner_headers,
        json={"name": "Cultural Council", "org_type": "Student Club"},
    )
    assert org_res.status_code == 201
    org_id = org_res.json()["id"]

    # Send 1st invitation and reject it
    inv1 = await client.post(
        f"/api/v1/organizations/{org_id}/invitations",
        headers=owner_headers,
        json={
            "email": "inapp_invitee@institute.edu.in",
            "role": "Treasurer",
            "access_category": "Verifier",
            "department": "Finance",
        },
    )
    assert inv1.status_code == 201
    assert inv1.json()["status"] == "pending"
    inv1_id = inv1.json()["id"]

    my_invs = await client.get("/api/v1/organizations/invitations/me", headers=user_headers)
    assert my_invs.status_code == 200
    assert len(my_invs.json()) == 1

    rej = await client.post(
        f"/api/v1/organizations/invitations/{inv1_id}/respond",
        headers=user_headers,
        json={"action": "reject"},
    )
    assert rej.status_code == 200
    assert rej.json()["status"] == "rejected"

    # Org still not in invitee's org hub
    orgs_after_rej = await client.get("/api/v1/organizations", headers=user_headers)
    assert len(orgs_after_rej.json()) == 0

    # Send 2nd invitation and accept it
    inv2 = await client.post(
        f"/api/v1/organizations/{org_id}/invitations",
        headers=owner_headers,
        json={
            "email": "inapp_invitee@institute.edu.in",
            "role": "Stage Reviewer",
            "access_category": "Verifier",
            "department": "IT",
        },
    )
    assert inv2.status_code == 201
    inv2_id = inv2.json()["id"]

    acc = await client.post(
        f"/api/v1/organizations/invitations/{inv2_id}/respond",
        headers=user_headers,
        json={"action": "accept"},
    )
    assert acc.status_code == 200
    assert acc.json()["status"] == "accepted"

    # Org now visible in invitee's org hub with assigned role & permissions
    orgs_after_acc = await client.get("/api/v1/organizations", headers=user_headers)
    assert len(orgs_after_acc.json()) == 1
    assert orgs_after_acc.json()[0]["id"] == org_id
    assert orgs_after_acc.json()[0]["current_user_role"] == "Stage Reviewer"
    assert "approvals:review" in orgs_after_acc.json()[0]["current_user_permissions"]

    # Team invitations list shows both rejected and accepted statuses
    org_invs = await client.get(
        f"/api/v1/organizations/{org_id}/invitations", headers=owner_headers
    )
    assert org_invs.status_code == 200
    statuses = [i["status"] for i in org_invs.json()]
    assert "accepted" in statuses
    assert "rejected" in statuses
