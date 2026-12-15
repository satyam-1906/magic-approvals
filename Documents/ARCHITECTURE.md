# Magic Approvals — System Architecture

## Overview
Magic Approvals is a modular, API-first institutional approval workflow platform.

- **Frontend (`frontend/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4 SPA communicating with the backend over `/api/v1`.
- **Mobile (`mobile/`)**: Native React Native + Expo + TypeScript + Expo Router iOS/Android app consuming the same `/api/v1` backend with `Expo SecureStore` token management (see `Documents/MOBILE_ARCHITECTURE.md`).
- **Backend (`backend/`)**: Python FastAPI modular monolith with clean separation between HTTP routers, business services, SQLAlchemy 2.0 async models, and external service adapters.
- **Database**: Supabase-hosted PostgreSQL via `asyncpg` + SQLAlchemy 2.0 + Alembic migrations (with SQLite `aiosqlite` support for isolated local tests).
- **Cache**: Redis (`redis.asyncio`, `rediss://` TLS supported) for metrics caching and auth rate-limiting, with graceful fail-open fallback.
- **Document Storage**: AWS S3 (`boto3`) private bucket with optional AES-256-GCM + RSA-OAEP envelope encryption and presigned download URLs.
- **Media CDN**: Cloudinary for non-confidential organization logos and user avatars only.
- **Email**: Resend transactional emails backed by a `notification_outbox` table so delivery failures never roll back approval decisions.
- **Digital Signatures**: 3072-bit RSA-PSS with SHA-256 binding each approval decision to the exact document SHA-256 hash and version.

## Backend Module Layout
```text
backend/app/
├── core/           # Config (Pydantic Settings), DB engine, Redis, Argon2id/JWT/RSA security, RBAC
├── modules/
│   ├── auth/       # Registration, email verification, login, refresh rotation, logout, password reset
│   ├── users/      # User profiles and avatar upload
│   ├── organizations/ # Multi-tenant orgs, settings, memberships, invitations
│   ├── approvals/  # Approvals, workflow engine, requirements, comments, activity, documents
│   ├── signatures/ # Public key records, RSA-PSS digital signatures & verification
│   ├── notifications/ # In-app notifications, transactional email outbox, audit logs
│   └── metrics/    # Organization throughput and status metrics
└── integrations/   # aws_s3, cloudinary, resend adapters
```
