# Magic Approvals — Mobile Architecture

## Overview
The native mobile application lives in `mobile/` and is built with **React Native**, **Expo (SDK 52)**, **TypeScript**, and **Expo Router** (file-based navigation), with package identifier `com.magicapprovals.app`. It consumes the FastAPI `/api/v1` backend.

## Navigation & Directory Layout
```text
mobile/
├── app/
│   ├── _layout.tsx                    # Root QueryClientProvider, ThemeProvider, Push Notifications & VerificationBanner
│   ├── index.tsx                      # Auth gate redirect -> /(app)/dashboard or /(auth)/login
│   ├── (auth)/
│   │   ├── login.tsx                  # Email/password login + validation
│   │   ├── register.tsx               # Registration (full_name, email, password, department)
│   │   ├── forgot-password.tsx        # Password reset request
│   │   └── reset-password.tsx         # Token-based password reset
│   └── (app)/
│       ├── _layout.tsx                # Bottom tabs (Home, Organizations, Notifications, Profile) + InvitationsModal
│       ├── dashboard.tsx              # Mobile KPIs, action-required queue, recent activity
│       ├── notifications.tsx          # In-app notifications feed + mark-as-read + Mark all read
│       ├── settings.tsx               # Profile edit, Dark Mode toggle, fine-grained Notification Settings, sign-out
│       ├── organizations/
│       │   ├── index.tsx              # Organization Hub + create org + InvitationsModal
│       │   └── [orgId]/
│       │       ├── index.tsx          # Organization overview
│       │       ├── approvals.tsx      # Searchable, filterable, sortable approvals list
│       │       ├── team.tsx           # Member directory, custom/preset RBAC, bulk multi-email invitations
│       │       ├── metrics.tsx        # Organization metrics & status breakdown
│       │       └── settings.tsx       # Admin-only workflow settings, multi-layer approval categories & org deletion
│       └── approvals/
│           ├── create.tsx             # Approval creation with CustomDatePicker, Draft/Publish & Gemini VLM autofill
│           └── [approvalId]/
│               ├── index.tsx          # Case file overview, workflow stepper, biometric actions, owner lock/cancel
│               ├── document.tsx       # Owner-only document upload + native download/preview
│               ├── requirements.tsx   # Owner-editable Logistical, Financial, Administrative requirements
│               ├── activity.tsx       # Chronological audit timeline
│               ├── comments.tsx       # Threaded discussion & reply composer
│               └── signatures.tsx     # RSA-PSS digital signatures & verification
├── assets/                            # Adaptive app icons (MagicApprovalsLogo.png on #F5F7FA), splash & checkmark icons
└── src/
    ├── api/                           # Domain API modules + single-flight 401 refresh client
    ├── components/                    # BrandMark, StatusBadge, ApprovalStepper, CustomDatePicker, InvitationsModal, AnimatedSwitch, ScreenState
    ├── hooks/                         # Push notification registration & foreground suppression (AppState)
    ├── store/                         # Zustand stores (useAuthStore + Expo SecureStore, useThemeStore)
    ├── theme/                         # Light & Dark theme design tokens (DESIGN.md)
    ├── utils/                         # Shared formatting, calendar date helpers, and validation utilities
    └── types/                         # Shared TypeScript interfaces for /api/v1 schemas
```

## State Management & Theming
- **Server State**: Managed with `@tanstack/react-query` (`staleTime: 30s`, `retry: 1`) for caching, pull-to-refresh, and mutation-driven cache invalidation.
- **Session & Theme State**: Managed with `zustand` (`useAuthStore` backed by `expo-secure-store` for `ma_access_token`, `ma_refresh_token`, and `ma_active_org_id`; `useThemeStore` for Light/Dark mode).

## Push Notifications & Reviewer Passcode Verification
- **Expo / FCM Push Notifications**: `expo-notifications` registers the device's Expo Push Token with `POST /api/v1/notifications/device-token` and configures Android notification channels (`default`) and `POST_NOTIFICATIONS` permission. Foreground push banners are suppressed when `AppState.currentState === 'active'` so alerts only fire when the app is backgrounded or closed.
- **6-Digit Reviewer Passcode Verification**: Formal approval decisions (`approve`, `reject`, `request-changes`) require entering the reviewer's 6-digit passcode, which is verified against its Argon2id hash on the backend before recording the decision and RSA-PSS signature.
