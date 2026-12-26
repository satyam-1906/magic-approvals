# Magic Approvals — Security Architecture

- **Password Hashing**: Argon2id (`argon2-cffi`, `time_cost=3`, `memory_cost=65536`, `parallelism=4`).
- **Session & Token Security**: Short-lived JWT access tokens (15m) + rotating refresh tokens (30-day expiration) stored in `user_sessions` as SHA-256 hashes. Web sessions persist via `HttpOnly` refresh cookies (`SameSite=Lax`, `Secure` in production); mobile sessions persist in `Expo SecureStore`. Email verification and password reset tokens are also stored as SHA-256 hashes.
- **Web-Only Google OAuth**: Web supports Google OAuth (`OAUTH_WEB_CLIENT_ID` / `OAUTH_WEB_CLIENT_SECRET`) with single-use authorization code exchange. OAuth-created users have `has_password=false` and are prompted in the workspace to set a local password.
- **Multi-Tenant Isolation & Fine-Grained RBAC**: Every organization-scoped endpoint calls `require_org_member(org_id, current_user, db)` and enforces granular permission checks (`org:read/write/delete`, `team:read/write`, `metrics:read`, `approvals:*`, `comments:*`). Organization settings and deletion are restricted to Admins.
- **Approval Ownership, Stage Locking & 6-Digit Reviewer Passcode**:
  - Only the approval owner can edit details, upload documents, manage requirements, or delete non-approved approvals.
  - Only the reviewer assigned to the **current active stage** can approve, reject, or request changes.
  - All approve, reject, and change-request actions on both Web and Mobile require verifying the reviewer's Argon2id-hashed 6-digit passcode before execution and RSA-PSS signing. Resetting the passcode requires verifying the user's account password first.
  - Once `approved`, an approval is locked against edits/deletion; only the owner may cancel it with a mandatory reason.
- **Document Confidentiality**: Confidential documents are stored in a private AWS S3 bucket (`ACL=private`) and encrypted via envelope encryption (fresh 256-bit AES-GCM data key wrapped with 3072-bit RSA-OAEP-SHA256). Cloudinary is restricted strictly to non-confidential public avatars and organization logos.
- **Digital Signatures**: Approvals are signed using 3072-bit RSA-PSS with SHA-256 over a canonical JSON payload containing `approval_id`, `organization_id`, `document_hash`, `document_version`, `reviewer_id`, `decision`, and `timestamp`.
- **Private Key Storage & Limitations**: Private keys are encrypted at rest using `RSA_KEY_ENCRYPTION_SECRET` and stored outside the web root with `0600` permissions. For production, migrate private-key operations to AWS KMS or an HSM. Cryptographic verification proves payload integrity and key authenticity in this system; legal recognition depends on applicable institutional and statutory rules.
