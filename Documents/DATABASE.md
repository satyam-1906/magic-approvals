# Magic Approvals — Database Schema & Migrations

## Engine & Supabase Pooler Compatibility
- Driver: `asyncpg` via SQLAlchemy 2.0 `create_async_engine`.
- Supabase transaction pooler (port `6543`) compatibility: `statement_cache_size=0` and `prepared_statement_cache_size=0` are configured in `app/core/database.py` and `alembic/env.py`.
- SSL: Configured via `DATABASE_SSL_MODE=require` using `ssl.create_default_context()` passed to `asyncpg` `connect_args["ssl"]`.

## Core Tables
- `users`, `user_sessions`, `auth_tokens`: Accounts, Argon2id password hashes, hashed refresh tokens, and hashed email-verification / password-reset tokens.
- `organizations`, `organization_settings`, `organization_memberships`, `invitations`: Multi-tenant workspaces, workflow templates, and role-based memberships.
- `approvals`, `approval_documents`, `approval_workflow_steps`, `approval_decisions`, `extracted_requirements`, `comments`, `activity_logs`: Full approval thread, sequential/parallel workflow stages, immutable decision records, categorized requirements, and chronological audit trail.
- `public_key_records`, `digital_signatures`: RSA-3072 public keys and verifiable RSA-PSS SHA-256 decision signatures.
- `notifications`, `notification_outbox`, `audit_logs`: In-app alerts, Resend email outbox, and security audit trail.

## Migration Commands
```bash
cd backend
# Generate a new migration after model changes
alembic revision --autogenerate -m "describe_change"

# Apply migrations
alembic upgrade head
```
