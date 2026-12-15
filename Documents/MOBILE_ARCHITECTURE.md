# Magic Approvals — Mobile Architecture

## Overview
The native mobile application lives in `mobile/` and is built with **React Native**, **Expo (SDK 52)**, **TypeScript**, and **Expo Router** (file-based navigation). It consumes the existing FastAPI `/api/v1` backend without modifying backend business logic or web frontend code.

## Navigation & Directory Layout
```text
mobile/
├── app/
│   ├── _layout.tsx                    # Root QueryClientProvider + session bootstrap
│   ├── index.tsx                      # Auth gate redirect -> /(app)/dashboard or /(auth)/login
│   ├── (auth)/
│   │   ├── login.tsx                  # Email/password login + validation
│   │   ├── register.tsx               # Registration (full_name, email, password, department)
│   │   ├── forgot-password.tsx        # Password reset request
│   │   └── reset-password.tsx         # Token-based password reset
│   └── (app)/
│       ├── _layout.tsx                # Bottom tabs (Dashboard, Approvals, Organizations, Notifications, Settings)
│       ├── dashboard.tsx              # Mobile KPIs, action-required queue, recent activity
│       ├── notifications.tsx          # In-app notifications feed + mark-as-read
│       ├── settings.tsx               # Profile edit + secure sign-out
│       ├── organizations/
│       │   ├── index.tsx              # Organization Hub + create org + pending invitations
│       │   └── [orgId]/
│       │       ├── index.tsx          # Organization overview
│       │       ├── approvals.tsx      # Searchable, filterable, sortable approvals list
│       │       ├── team.tsx           # Member directory & roles
│       │       ├── metrics.tsx        # Organization metrics & status breakdown
│       │       └── settings.tsx       # Workflow security toggles & org deletion
│       └── approvals/
│           ├── create.tsx             # 6-step approval creation wizard
│           └── [approvalId]/
│               ├── index.tsx          # Case file overview, workflow stepper, actions
│               ├── document.tsx       # Document upload + native download/preview
│               ├── requirements.tsx   # Logistical, Financial, Administrative requirements
│               ├── activity.tsx       # Chronological audit timeline
│               ├── comments.tsx       # Threaded discussion & reply composer
│               └── signatures.tsx     # RSA-PSS digital signatures & verification
└── src/
    ├── api/                           # Domain API modules + single-flight 401 refresh client
    ├── components/                    # BrandMark, StatusBadge, ApprovalStepper, ScreenState
    ├── store/                         # Zustand auth store backed by Expo SecureStore
    ├── theme/                         # Light theme design tokens (DESIGN.md)
    └── types/                         # Shared TypeScript interfaces for /api/v1 schemas
```

## State Management
- **Server State**: Managed with `@tanstack/react-query` (`staleTime: 30s`, `retry: 1`) for caching, pull-to-refresh, and mutation-driven cache invalidation.
- **Session & Client State**: Managed with `zustand` (`useAuthStore`) paired with `expo-secure-store` for `ma_access_token`, `ma_refresh_token`, and `ma_active_org_id`.

## Offline & Concurrency Policy
- Formal approval decisions (`approve`, `reject`, `request-changes`, `submit`, `resubmit`) always execute directly against the FastAPI backend—never optimistically cached offline—preserving server-side RBAC, workflow concurrency locks, and RSA-PSS signature integrity.
