# Magic Approvals — User & Feature Guide

## What Is Magic Approvals?
**Magic Approvals** is an institutional approval workflow platform built for college clubs, student organizations, faculty coordinators, department heads, and college administrators.

Organizing an event or institutional initiative traditionally requires circulating paper forms, emailing PDFs, chasing physical signatures, and manually checking in with multiple departments. **Magic Approvals replaces that fragmented process with one persistent, transparent digital case file**—accessible on both Web and Native Mobile (Android & iOS).

---

## Core Philosophy: One Persistent Approval Thread
Every approval request acts as a single source of truth containing:
1. **Original Supporting Documents** (encrypted at rest and previewable in-app).
2. **Structured Event Summary** (title, type, date, venue, attendance, coordinator, overview, and highlights).
3. **Categorized Extracted Requirements** (**Logistical**, **Financial**, and **Administrative** line items).
4. **Multi-Layer Approval Workflow** (live progress across assigned reviewers).
5. **Threaded Comments & Clarifications** (discussion tied directly to the request).
6. **Chronological Activity & Audit Timeline** (every upload, edit, submission, decision, and cancellation).
7. **Cryptographic Digital Signatures** (verifiable RSA-PSS proof for every approval decision).

---

## Key Features by Area

### 1. Authentication & Account Security
- **Email & Password Sign-Up / Sign-In**: Secure registration and login with Argon2id password hashing, email verification, and forgot/reset password flows.
- **30-Day Persistent Sessions**: Web uses `HttpOnly` refresh cookies for automatic sign-in; Mobile stores JWT tokens in hardware-backed `Expo SecureStore` (iOS Keychain / Android Keystore) with automatic token rotation.
- **Google OAuth (Web)**: One-click sign-in and sign-up with Google on the web app. Users who register via Google receive an on-screen prompt in the workspace to optionally set a password so they can also sign in with email and password (or on mobile).

### 2. Multi-Organization Workspaces & Hub
- **Organization Hub**: View all organizations you belong to, switch active workspaces, create a new organization, and review pending team invitations in one place.
- **Organization Dashboard**: At-a-glance KPIs (total, pending, approved, rejected requests), recent updates, and action-required queues.
- **Organization Deletion (Admin Only)**: Admins can permanently delete an organization from the bottom of Organization Settings.

### 3. Team Management, Custom Roles & Fine-Grained Access
- **Custom Role Naming**: Organization admins name each member's role freely (e.g., *Faculty Advisor*, *Club Treasurer*, *Dean of Student Affairs*).
- **Quick Access Presets**:
  - **Admin**: Full read/write access to organization settings, categories, team, and metrics; cannot directly edit someone else's approval content (can request changes via comments).
  - **Verifier**: Can review, approve, reject, and request changes on assigned approvals and post comments; cannot modify organization settings, rules, or approval content.
  - **Member**: Can create, edit, upload documents to, and submit/publish their own approvals, and comment on their requests; cannot modify organization settings.
- **Advanced Fine-Grained Permissions & Custom Categories**: Admins can toggle individual read/write permissions (`org:read/write/delete`, `team:read/write`, `metrics:read`, `approvals:*`, `comments:*`) and save custom permission sets as reusable organization access categories.
- **Bulk Multi-Email Invitations**: Invite multiple people at once with a single selected preset or custom access level.
- **In-App Invitations**: Pending invitations appear directly inside the Web and Mobile **Invitations** dropdown/modal with one-click **Accept** or **Reject** actions (no external email required to join). Invitation statuses update live (`Pending`, `Accepted`, `Rejected`).

### 4. Custom Multi-Layer Approval Categories
- **Admin-Defined Approval Flows**: Admins configure approval categories in Organization Settings (e.g., *Technical Symposium*, *Cultural Fest*, *Budget Reimbursement*).
- **Unlimited Sequential Layers with Unique Approvers**: Each category defines at least one named approval layer (with no upper limit). Each layer assigns a specific team member; already-selected members are automatically disabled in other layers so the same person cannot occupy two layers in one flow.
- **Required Category Selection**: When creating an approval, members select an approval category, automatically provisioning the organization's approval chain.

### 5. AI-Powered Document Extraction (Gemini VLM)
- **Automatic Field & Requirement Extraction**: Uploading a PDF or image proposal during approval creation (or inside an approval) triggers Gemini Vision-Language extraction (`gemini-3.8-flash-lite` with automatic fallback rotation to `gemini-3.5-flash-lite` and `gemini-3.1-flash-lite`).
- **Non-Overwriting Autofill**: Automatically populates event overview, venue, event type, proposed date, attendance, highlights, and categorized **Logistical**, **Financial**, and **Administrative** requirements—**without overwriting any fields the user has already filled in**.

### 6. Creating, Drafting & Publishing Approvals
- **Draft vs. Publish**: Start a request, click **Save Draft** to continue editing later, or click **Publish** to submit it directly into the organization's approval workflow.
- **Custom Themed Date Selector**: Unified custom calendar/date picker across Web and Mobile matching the Magic Approvals design system.
- **Owner-Only Editing & Deletion**: Only the approval owner can edit details, upload supporting documents, add/edit requirements, or delete a non-approved request. Reviewers and other members see read-only details and cannot alter the request's content.

### 7. Current-Reviewer-Only Decisions & 6-Digit Reviewer Passcode
- **Strict Stage Ownership**: Only the team member assigned to the **current active stage** sees the **Approve**, **Reject**, and **Request Changes** actions. Everyone else sees the live stage status without action buttons.
- **6-Digit Reviewer Passcode Verification**:
  - **Onboarding Setup**: When first entering the workspace after account creation, users set a personal 6-digit reviewer passcode (hashed with Argon2id on the backend) used across all organizations.
  - **Decision Authorization (Web & Mobile)**: Every Approve, Reject, or Request Changes action prompts for the reviewer's 6-digit passcode and verifies it on the backend before executing the decision and RSA-PSS digital signature.
  - **Password-Verified Reset**: Users can reset their reviewer passcode in Personal Settings after verifying their account password.
- **Locked Finalized Approvals & Owner Cancellation**:
  - Once all layers approve, the approval is **locked**—no further edits or deletions are permitted, even by the owner.
  - If an approved event must be called off, the **approval owner** has a single **Cancel Approval** action requiring confirmation and a written reason. Cancelling marks the request `Cancelled` and notifies every linked reviewer and commenter in-app and via push notification.

### 8. Cryptographic Digital Signatures & Document Confidentiality
- **3072-bit RSA-PSS Digital Signatures**: Every approval decision is cryptographically signed on the backend over a canonical payload tying together the approval, organization, document hash, document version, reviewer, decision, and timestamp.
- **Built-in Signature Verification**: Anyone with access to the thread can verify a signature's authenticity and integrity via the Signatures panel.
- **Encrypted Document Storage**: Confidential approval documents are envelope-encrypted (`AES-256-GCM` + `RSA-OAEP-SHA256`) and stored privately in AWS S3—never in public CDNs.

### 9. Real-Time Notifications, Push Alerts & Metrics
- **Mobile Push Notifications (Expo / FCM)**: Background and closed-app push notifications notify users of **New Invitations**, **Approval Changes & Cancellations**, and **New Approvals** (suppressed when the app is actively open in the foreground).
- **Fine-Grained Notification Preferences**: Users can toggle each notification category on or off individually from Personal Settings.
- **In-App Notifications Feed**: Includes unread badge counts and a one-tap **Mark all read** action.
- **Organization Metrics**: Track completion rates, average turnaround time, pending vs. approved vs. rejected counts, department breakdowns, and reviewer activity.
- **Light & Dark Mode**: Mobile Personal Settings includes a Light/Dark theme switcher with persisted preference.
