# Magic Approvals — System Architecture

## Overview
Magic Approvals is a modular, API-first institutional approval workflow platform.

- **Frontend (`frontend/`)**: React 19 + TypeScript + Vite + Tailwind CSS v4 SPA communicating with the backend over `/api/v1` (with 30-day `HttpOnly` refresh cookies, Web Google OAuth, CustomDatePicker, and Gemini VLM autofill).
- **Mobile (`mobile/`)**: Native React Native + Expo (SDK 52) + TypeScript + Expo Router iOS/Android app consuming the same `/api/v1` backend with `Expo SecureStore` token management, `expo-local-authentication` biometric/PIN verification, Expo Push Notifications (FCM), and Light/Dark theming (see [MOBILE_ARCHITECTURE.md](./MOBILE_ARCHITECTURE.md)).
- **Backend (`backend/`)**: Python FastAPI modular monolith with clean separation between HTTP routers, business services, SQLAlchemy 2.0 async models, startup schema auto-migration (`db_init.py`), a 10-minute `/health` keepalive task, and external service adapters.
- **Database**: Supabase-hosted PostgreSQL via `asyncpg` + SQLAlchemy 2.0 + Alembic migrations + non-destructive startup schema verification (`init_db_tables`), with SQLite `aiosqlite` support for isolated local tests.
- **Cache**: Redis (`redis.asyncio`, `rediss://` TLS supported) for metrics caching and auth rate-limiting, with graceful fail-open fallback.
- **AI Document Extraction**: Gemini Vision-Language integration (`app/integrations/gemini/vlm_service.py`) rotating `gemini-3.8-flash-lite` -> `gemini-3.5-flash-lite` -> `gemini-3.1-flash-lite` using modular extraction schemas (`app/modules/approvals/extraction_schemas.py`).
- **Document Storage**: AWS S3 (`boto3`) private bucket with AES-256-GCM + RSA-OAEP envelope encryption and presigned download URLs.
- **Media CDN**: Cloudinary for non-confidential organization logos and user avatars only.
- **Email & Push Notifications**: Resend transactional emails backed by `notification_outbox`, plus Expo Push Service (`https://exp.host/--/api/v2/push/send`) for mobile FCM push delivery.
- **Digital Signatures**: 3072-bit RSA-PSS with SHA-256 binding each approval decision to the exact document SHA-256 hash and version.

## Backend Module Layout
```text
backend/app/
├── core/           # Config (Pydantic Settings), DB engine & startup init, Redis, Argon2id/JWT/RSA security, fine-grained RBAC
├── modules/
│   ├── auth/       # Email/password auth, 30-day refresh cookies, Web Google OAuth, password reset
│   ├── users/      # User profiles, avatar upload, OAuth set-password, notification preferences
│   ├── organizations/ # Multi-tenant orgs, admin-only settings, custom access/approval categories, bulk & in-app invitations
│   ├── approvals/  # Approvals, Gemini VLM extraction, workflow engine, mobile verification challenges, locking/cancellation
│   ├── signatures/ # Public key records, RSA-PSS digital signatures & verification
│   ├── notifications/ # In-app notifications, mark-all-read, Expo device push tokens, email outbox, audit logs
│   └── metrics/    # Organization throughput and status metrics
└── integrations/   # aws_s3, cloudinary, resend, gemini adapters
```
