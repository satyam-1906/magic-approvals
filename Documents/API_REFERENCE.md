# Magic Approvals — API Reference (`/api/v1`)

Interactive OpenAPI documentation is served at `/docs` (Swagger UI) and `/redoc` (ReDoc).
Health & keepalive check is served at `GET /health`.

## Authentication & OAuth (Web)
- `POST /api/v1/auth/register` — Register user, queue verification email, set 30-day `HttpOnly` refresh cookie, and return JWT access & refresh tokens.
- `POST /api/v1/auth/verify-email` — Verify email token.
- `POST /api/v1/auth/login` — Authenticate with email/password, set 30-day `HttpOnly` refresh cookie, and return JWT tokens.
- `POST /api/v1/auth/refresh` — Rotate refresh token (from body or `HttpOnly` cookie) and issue new access token.
- `POST /api/v1/auth/logout` — Revoke active refresh session and clear refresh cookie.
- `POST /api/v1/auth/forgot-password` & `POST /api/v1/auth/reset-password` — Password recovery flow.
- `GET /api/v1/auth/google/login` — Initiate web-only Google OAuth flow (redirects to Google consent screen).
- `GET /api/v1/auth/google/callback` — Handle Google OAuth callback and redirect to frontend with short-lived exchange code.
- `POST /api/v1/auth/google/exchange` — Exchange OAuth code for JWT access/refresh tokens and 30-day `HttpOnly` refresh cookie.

## Users & Preferences
- `GET /api/v1/users/me`, `PATCH /api/v1/users/me`, `POST /api/v1/users/me/avatar`
- `POST /api/v1/users/me/set-password` — Set an initial password for OAuth-registered accounts (`has_password`).
- `GET /api/v1/users/me/notification-preferences`, `PATCH /api/v1/users/me/notification-preferences` — Fine-grained toggles (`invitations`, `approval_changes`, `new_approvals`, `biometric_verification`).

## Organizations, Roles, Categories & Invitations
- `GET /api/v1/organizations`, `POST /api/v1/organizations`
- `GET /api/v1/organizations/{org_id}`, `PATCH /api/v1/organizations/{org_id}`, `DELETE /api/v1/organizations/{org_id}`, `POST /api/v1/organizations/{org_id}/logo`
- `GET /api/v1/organizations/{org_id}/settings`, `PATCH /api/v1/organizations/{org_id}/settings` (Admin only)
- `GET /api/v1/organizations/{org_id}/access-categories`, `POST /api/v1/organizations/{org_id}/access-categories`, `DELETE /api/v1/organizations/{org_id}/access-categories/{cat_id}` — Custom saved RBAC permission presets.
- `GET /api/v1/organizations/{org_id}/approval-categories`, `POST /api/v1/organizations/{org_id}/approval-categories`, `DELETE /api/v1/organizations/{org_id}/approval-categories/{cat_id}` — Multi-layer approval flows with unique approvers per layer.
- `GET /api/v1/organizations/{org_id}/members`, `PATCH /api/v1/organizations/{org_id}/members/{member_id}`, `DELETE /api/v1/organizations/{org_id}/members/{member_id}`
- `GET /api/v1/organizations/{org_id}/invitations`, `POST /api/v1/organizations/{org_id}/invitations`, `POST /api/v1/organizations/{org_id}/invitations/bulk` — Single and bulk multi-email invitations.
- `GET /api/v1/organizations/invitations/me`, `POST /api/v1/organizations/invitations/{invitation_id}/respond` (`accept` / `reject`), `POST /api/v1/organizations/invitations/{token}/accept`
- `GET /api/v1/organizations/{org_id}/metrics`

## Approvals, AI Extraction, Verification Challenges & Signatures
- `GET /api/v1/organizations/{org_id}/approvals` (supports `search`, `status`, `sort`, `limit`, `offset`)
- `POST /api/v1/organizations/{org_id}/approvals`
- `POST /api/v1/approvals/extract-document` — Gemini VLM document extraction (`gemini-3.8-flash-lite` -> `3.5` -> `3.1`) returning structured event metadata and categorized requirements.
- `GET /api/v1/approvals/{approval_id}`, `PATCH /api/v1/approvals/{approval_id}`, `DELETE /api/v1/approvals/{approval_id}` (owner-only; locked once `approved`)
- `POST /api/v1/approvals/{approval_id}/submit`, `/resubmit`
- `POST /api/v1/approvals/{approval_id}/cancel` — Owner cancellation (requires `reason` when cancelling an approved/locked request; notifies all linked users).
- `PUT /api/v1/approvals/{approval_id}/workflow`
- `POST /api/v1/approvals/{approval_id}/approve`, `/reject`, `/request-changes`, `/reassign` (decision endpoints restricted to current stage reviewer)
- `POST /api/v1/approvals/{approval_id}/verification-challenges` — Create a mobile biometric/passcode verification challenge for a web decision.
- `GET /api/v1/approvals/verification-challenges/me`, `GET /api/v1/approvals/verification-challenges/{challenge_id}`, `POST /api/v1/approvals/verification-challenges/{challenge_id}/complete`, `POST /api/v1/approvals/verification-challenges/{challenge_id}/cancel`
- `POST /api/v1/approvals/{approval_id}/requirements`, `PATCH /api/v1/approvals/{approval_id}/requirements/{req_id}` (owner-only; locked once `approved`)
- `POST /api/v1/approvals/{approval_id}/comments`
- `POST /api/v1/approvals/{approval_id}/documents` (triggers non-overwriting Gemini VLM autofill), `GET /api/v1/approvals/{approval_id}/documents/{doc_id}/download`
- `GET /api/v1/approvals/{approval_id}/signatures`, `GET /api/v1/signatures/{signature_id}/verify`

## Notifications & Push Tokens
- `GET /api/v1/notifications`, `PATCH /api/v1/notifications/{notification_id}/read`, `POST /api/v1/notifications/mark-all-read`
- `POST /api/v1/notifications/device-token`, `DELETE /api/v1/notifications/device-token` — Register/remove Expo Push Tokens for mobile FCM delivery.
