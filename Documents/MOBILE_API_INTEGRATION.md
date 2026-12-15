# Magic Approvals — Mobile API Integration

All mobile requests target the FastAPI `/api/v1` backend configured via `EXPO_PUBLIC_API_URL` (defaulting to `http://localhost:8000/api/v1` for local development).

## Centralized Client (`mobile/src/api/client.ts`)
- Attaches `Authorization: Bearer <access_token>` from `Expo SecureStore`.
- Enforces a 20-second `AbortController` timeout per request.
- Implements a **single-flight refresh token mutex**: if concurrent requests receive `HTTP 401`, only one `POST /api/v1/auth/refresh` call is issued; all waiting callers retry once with the rotated token. If refresh fails, local credentials are cleared and the user is returned to login.
- Parses FastAPI `{ detail }` and `{ message }` payloads into structured `ApiError` instances.

## Integrated Endpoints
- **Auth**: `POST /auth/login`, `/auth/register`, `/auth/refresh`, `/auth/logout`, `/auth/forgot-password`, `/auth/reset-password`, `/auth/verify-email`
- **Users**: `GET /users/me`, `PATCH /users/me`
- **Organizations**: `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{org_id}`, `GET/PATCH /organizations/{org_id}/settings`, `GET /organizations/{org_id}/members`, `GET /organizations/{org_id}/approval-categories`, `GET /organizations/{org_id}/metrics`, `GET /organizations/invitations/me`, `POST /organizations/invitations/{id}/respond`
- **Approvals**: `GET/POST /organizations/{org_id}/approvals`, `GET/PATCH/DELETE /approvals/{id}`, `POST /approvals/{id}/{submit|resubmit|cancel|approve|reject|request-changes|reassign}`, `POST /approvals/{id}/requirements`, `PATCH /approvals/{id}/requirements/{req_id}`, `POST /approvals/{id}/comments`
- **Documents**: `POST /approvals/{id}/documents`, `GET /approvals/{id}/documents/{doc_id}/download` (supports both S3 `presigned_url` JSON responses and decrypted binary streams)
- **Signatures**: `GET /approvals/{id}/signatures`, `GET /signatures/{id}/verify`
- **Notifications**: `GET /notifications`, `PATCH /notifications/{id}/read`

## Documented Backend Gap
- **Expo Push Token Registration**: The backend currently exposes in-app notifications (`GET /notifications`, `PATCH /notifications/{id}/read`). Remote push delivery via Expo Push Service requires a future `DevicePushToken` table and `POST /api/v1/notifications/device-token` endpoint; no backend files were modified in this iteration.
