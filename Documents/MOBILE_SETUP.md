# Magic Approvals — Mobile Setup Guide

## Prerequisites
- Node.js 18+ and npm
- Expo CLI (`npx expo`)
- Android Studio (Android Emulator) or Xcode (iOS Simulator), or a **Development / Preview Build** on a physical device
- Running Magic Approvals FastAPI backend (`uvicorn app.main:app --reload` or deployed Render URL)

## Installation & Configuration
1. Navigate to `mobile/`:
   ```bash
   cd mobile
   npm install
   ```
2. Copy `.env.example` to `.env` and set the backend API URL:
   ```env
   EXPO_PUBLIC_API_URL=https://magic-approvals.onrender.com/api/v1
   ```
   > Note: On Android Emulator targeting a local backend, use `http://10.0.2.2:8000/api/v1`. On a physical device over LAN, use your machine's local IP address.
3. **Android Push Notifications (FCM / Expo)**:
   - Place `google-services.json` (for package `com.magicapprovals.app`) in `mobile/google-services.json` (referenced by `app.json` `android.googleServicesFile`).
   - Upload the matching Firebase Service Account JSON (`FCM V1`) to EAS Credentials (`eas credentials`) for the same Firebase project so Expo Push Service can deliver notifications to standalone Android APKs.

## Running the App
- Start Metro bundler:
  ```bash
  npm start
  ```
- Launch on Android / iOS:
  ```bash
  npm run android
  npm run ios
  ```

## Verification Commands
- TypeScript check:
  ```bash
  npm run typecheck
  ```
- Unit & component tests (Jest + React Native Testing Library):
  ```bash
  npm test
  ```

## EAS Build Profiles
`mobile/eas.json` defines `development`, `preview` (internal APK/IPA distribution), and `production` build profiles. Build an Android APK with:
```bash
npx eas build -p android --profile preview
```
