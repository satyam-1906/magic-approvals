# Magic Approvals — Mobile API Integration

All mobile requests target the FastAPI `/api/v1` backend configured via `EXPO_PUBLIC_API_URL` (defaulting to `https://magic-approvals.onrender.com/api/v1` in production builds or `http://localhost:8000/api/v1` for local development).

## Centralized Client (`mobile/src/api/client.ts`)
- Attaches `Authorization: Bearer <access_token>` from `Expo SecureStore`.
- Enforces a 20-second `AbortController` timeout per request (with extended timeout for Gemini VLM document extraction uploads).
- Implements a **single-flight refresh token mutex**: if concurrent requests receive `HTTP 401`, only one `POST /api/v1/auth/refresh` call is issued; all waiting callers retry once with the rotated token. If refresh fails, local credentials are cleared and the user is returned to login.
- Parses FastAPI `{ detail }` and `{ message }` payloads into structured `ApiError` instances.

## Integrated Endpoints
- **Auth**: `POST /auth/login`, `/auth/register`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email` *(Google OAuth is Web-only)*
- **Users & Preferences**: `GET /users/me`, `PATCH /users/me`, `GET/PATCH /users/me/notification-preferences`
- **Organizations**: `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{org_id}`, `GET/PATCH /organizations/{org_id}/settings`, `GET /organizations/{org_id}/members`, `PATCH/DELETE /organizations/{org_id}/members/{member_id}`, `GET/POST/DELETE /organizations/{org_id}/access-categories`, `GET/POST/DELETE /organizations/{org_id}/approval-categories`, `GET/POST /organizations/{org_id}/invitations`, `POST /organizations/{org_id}/invitations/bulk`, `GET /organizations/invitations/me`, `POST /organizations/invitations/{id}/respond`, `GET /organizations/{org_id}/metrics`
- **Approvals & AI Extraction**: `GET/POST /organizations/{org_id}/approvals`, `POST /approvals/extract-document`, `GET/PATCH/DELETE /approvals/{id}`, `POST /approvals/{id}/{submit|resubmit|cancel|approve|reject|request-changes|reassign}`, `POST /approvals/{id}/requirements`, `PATCH /approvals/{id}/requirements/{req_id}`, `POST /approvals/{id}/comments`
- **Mobile Verification Challenges**: `GET /approvals/verification-challenges/me`, `POST /approvals/verification-challenges/{id}/complete`, `POST /approvals/verification-challenges/{id}/cancel`
- **Documents**: `POST /approvals/{id}/documents`, `GET /approvals/{id}/documents/{doc_id}/download` (supports both S3 `presigned_url` JSON responses and decrypted binary streams)
- **Signatures**: `GET /approvals/{id}/signatures`, `GET /signatures/{id}/verify`
- **Notifications & Push**: `GET /notifications`, `PATCH /notifications/{id}/read`, `POST /notifications/mark-all-read`, `POST/DELETE /notifications/device-token`
