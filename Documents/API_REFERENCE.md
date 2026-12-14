# Magic Approvals — API Reference (`/api/v1`)

Interactive OpenAPI documentation is served at `/docs` (Swagger UI) and `/redoc` (ReDoc).

## Authentication
- `POST /api/v1/auth/register` — Register user, queue verification email, return JWT access & refresh tokens.
- `POST /api/v1/auth/verify-email` — Verify email token.
- `POST /api/v1/auth/login` — Authenticate with email/password.
- `POST /api/v1/auth/refresh` — Rotate refresh token and issue new access token.
- `POST /api/v1/auth/logout` — Revoke active refresh session.
- `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password` — Password recovery flow.

## Users & Organizations
- `GET /api/v1/users/me`, `PATCH /api/v1/users/me`, `POST /api/v1/users/me/avatar`
- `GET /api/v1/organizations`, `POST /api/v1/organizations`
- `GET /api/v1/organizations/{org_id}`, `PATCH /api/v1/organizations/{org_id}`, `POST /api/v1/organizations/{org_id}/logo`
- `GET /api/v1/organizations/{org_id}/settings`, `PATCH /api/v1/organizations/{org_id}/settings`
- `GET /api/v1/organizations/{org_id}/members`, `PATCH /api/v1/organizations/{org_id}/members/{member_id}`, `DELETE /api/v1/organizations/{org_id}/members/{member_id}`
- `POST /api/v1/organizations/{org_id}/invitations`, `POST /api/v1/organizations/invitations/{token}/accept`

## Approvals, Workflow, Documents, Requirements & Signatures
- `GET /api/v1/organizations/{org_id}/approvals` (supports `search`, `status`, `sort`, `limit`, `offset`)
- `POST /api/v1/organizations/{org_id}/approvals`
- `GET /api/v1/approvals/{approval_id}`, `PATCH /api/v1/approvals/{approval_id}`
- `POST /api/v1/approvals/{approval_id}/submit`, `/resubmit`, `/cancel`
- `PUT /api/v1/approvals/{approval_id}/workflow`
- `POST /api/v1/approvals/{approval_id}/approve`, `/reject`, `/request-changes`, `/reassign`
- `POST /api/v1/approvals/{approval_id}/requirements`, `PATCH /api/v1/approvals/{approval_id}/requirements/{req_id}`
- `POST /api/v1/approvals/{approval_id}/comments`
- `POST /api/v1/approvals/{approval_id}/documents`, `GET /api/v1/approvals/{approval_id}/documents/{doc_id}/download`
- `GET /api/v1/approvals/{approval_id}/signatures`, `GET /api/v1/signatures/{signature_id}/verify`
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notification_id}/read`
- `GET /api/v1/organizations/{org_id}/metrics`
