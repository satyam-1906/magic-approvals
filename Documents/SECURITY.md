# Magic Approvals — Security Architecture

- **Password Hashing**: Argon2id (`argon2-cffi`, `time_cost=3`, `memory_cost=65536`, `parallelism=4`).
- **Session & Token Security**: Short-lived JWT access tokens (15m) + rotating refresh tokens stored in `user_sessions` as SHA-256 hashes. Email verification and password reset tokens are also stored as SHA-256 hashes.
- **Multi-Tenant Isolation**: Every organization-scoped endpoint calls `require_org_member(org_id, current_user, db)` to enforce membership and role permissions server-side.
- **Document Confidentiality**: Confidential documents are stored in a private AWS S3 bucket (`ACL=private`) and encrypted via envelope encryption (fresh 256-bit AES-GCM data key wrapped with 3072-bit RSA-OAEP-SHA256). Cloudinary is restricted strictly to non-confidential public avatars and organization logos.
- **Digital Signatures**: Approvals are signed using 3072-bit RSA-PSS with SHA-256 over a canonical JSON payload containing `approval_id`, `organization_id`, `document_hash`, `document_version`, `reviewer_id`, `decision`, and `timestamp`.
- **Private Key Storage & Limitations**: Private keys are encrypted at rest using `RSA_KEY_ENCRYPTION_SECRET` and stored outside the web root with `0600` permissions. For production, migrate private-key operations to AWS KMS or an HSM. Cryptographic verification proves payload integrity and key authenticity in this system; legal recognition depends on applicable institutional and statutory rules.
