# Magic Approvals — Mobile Security Architecture

## Token Storage & Session Lifecycle
- Access tokens (`ma_access_token`), refresh tokens (`ma_refresh_token`), and active organization ID (`ma_active_org_id`) are stored exclusively in hardware-backed/OS-encrypted storage via **Expo SecureStore** (iOS Keychain / Android Keystore)—never in `AsyncStorage` or plaintext files.
- Passwords are never persisted on the device.
- Access tokens, refresh tokens, and PII are never logged to the console.
- On logout, the mobile client unregisters the device push token (`DELETE /api/v1/notifications/device-token`) and invokes `POST /api/v1/auth/logout` to revoke the refresh session on the backend before clearing local SecureStore keys.

## Device Biometric & Passcode Verification
- All approval decisions (`approve`, `reject`, `request-changes`) executed on mobile—and all remote `DecisionVerificationChallenge` prompts initiated from the web app—require local OS authentication via `expo-local-authentication` (`authenticateAsync` supporting biometrics, pattern, or device PIN/passcode).
- Decisions are only submitted to `/api/v1` after local verification succeeds; if verification fails or is cancelled, no backend state changes.

## Document Confidentiality
- No AWS S3 credentials or decryption keys are embedded in the mobile bundle.
- Documents are downloaded only after backend authorization via `GET /api/v1/approvals/{id}/documents/{doc_id}/download`, supporting short-lived S3 presigned URLs or backend-decrypted streams into the app's private cache directory (`FileSystem.cacheDirectory`).

## Cryptographic Digital Signatures
- Private RSA-3072 signing keys remain exclusively on the backend.
- When an authorized reviewer completes verification and taps **Approve**, the backend executes RSA-PSS + SHA-256 signing against the canonical approval decision payload and exact document version.
- The **Verify Signature** action calls `GET /api/v1/signatures/{id}/verify` and surfaces the backend verification result and legal-scope disclaimer verbatim.
