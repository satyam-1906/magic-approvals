# Magic Approvals — Database Schema & Migrations

## Engine, Startup Auto-Migration & Supabase Pooler Compatibility
- Driver: `asyncpg` via SQLAlchemy 2.0 `create_async_engine`.
- Supabase transaction pooler (port `6543`) compatibility: `statement_cache_size=0` and `prepared_statement_cache_size=0` are configured in `app/core/database.py` and `alembic/env.py`.
- SSL: Configured via `DATABASE_SSL_MODE=require` using `ssl.create_default_context()` passed to `asyncpg` `connect_args["ssl"]`.
- **Startup Schema Verification (`app/core/db_init.py`)**: On FastAPI startup, `init_db_tables()` runs `Base.metadata.create_all` for any missing tables and safely applies non-destructive `ALTER TABLE ... ADD COLUMN IF NOT EXISTS` migrations (such as `users.has_password`, `users.reviewer_passcode_hash`, `users.notification_preferences`, `organization_memberships.access_category`, `organization_memberships.permissions`, etc.).

## Core Tables
- `users`, `user_sessions`, `auth_tokens`, `email_verification_otps`: Accounts (Argon2id password & 6-digit reviewer passcode hashes, `has_password`, `notification_preferences` JSON), hashed refresh tokens, hashed email-verification OTPs, and password-reset tokens.
- `organizations`, `organization_settings`, `organization_memberships`, `organization_access_categories`, `approval_categories`, `invitations`: Multi-tenant workspaces, fine-grained RBAC `permissions` & `access_category`, reusable custom access presets, multi-layer approval category templates, and in-app/bulk invitations.
- `approvals`, `approval_documents`, `approval_workflow_steps`, `approval_decisions`, `extracted_requirements`, `comments`, `activity_logs`: Full approval thread, sequential/parallel workflow stages, immutable decision records, categorized requirements, and chronological audit trail.
- `public_key_records`, `digital_signatures`: RSA-3072 public keys and verifiable RSA-PSS SHA-256 decision signatures.
- `notifications`, `device_push_tokens`, `notification_outbox`, `audit_logs`: In-app alerts, Expo/FCM mobile push tokens, Resend email outbox, and security audit trail.

## Migration Commands
```bash
cd backend
# Generate a new migration after model changes
alembic revision --autogenerate -m "describe_change"

# Apply migrations
alembic upgrade head
```
