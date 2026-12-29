# Magic Approvals — Technical Brief & Architecture Overview

> **Scope:** Public technical overview of the Magic Approvals platform covering client applications, security architecture, approval workflows, AI document extraction, cryptographic signing, encrypted storage, notifications, and subscription billing. Internal infrastructure addresses, service routes, and environment configurations are intentionally omitted.

---

## 1. Platform Architecture & Client-Server Topology

Magic Approvals is built as a unified multi-platform system serving Web, Android, and iOS clients from a single modular application core:

- **Web Application:** Built with React, TypeScript, Vite, and Tailwind CSS. Uses TanStack Query for server-state caching, Motion for fluid transitions, and hardware-accelerated WebGL gradients (`@firecms/neat`) for ambient depth.
- **Native Mobile Application:** Built with React Native, Expo, and Expo Router. Uses hardware-backed SecureStore for token persistence, Reanimated for native-thread UI physics, and Expo Notifications for background push alerts.
- **Application Core & Persistence:** A modular Python asynchronous backend backed by relational PostgreSQL storage, Redis for distributed caching and rate-limiting, object storage for encrypted documents, and a media CDN for non-confidential assets.

```mermaid
flowchart TB
    subgraph Clients["Client Applications"]
        WEB["Web App (React + TypeScript)"]
        MOB["Mobile App (React Native + Expo)"]
    end

    subgraph Edge["Security & Transport Layer"]
        TLS["TLS Encryption & CORS Policy"]
        RL["Distributed Rate Limiter"]
        JWT["Stateless Token Verification"]
    end

    subgraph Core["Modular Application Engine"]
        AUTH["Identity & Session Module"]
        ORG["Organizations & RBAC"]
        WF["Approval Workflow Engine"]
        AI["Gemini VLM Extractor"]
        SIG["RSA-PSS Signing & Reviewer Passcode"]
        BILL["Subscription & Entitlements"]
    end

    subgraph Infra["Persistence & External Services"]
        DB[("PostgreSQL Database")]
        ENC[("Encrypted Document Store")]
        PUSH["Push & Email Dispatch"]
    end

    WEB --> TLS
    MOB --> TLS
    TLS --> RL --> JWT
    JWT --> AUTH & ORG & WF & SIG & BILL
    WF --> AI
    AUTH & ORG & WF & SIG & BILL --> DB
    WF --> ENC
    WF & ORG & SIG --> PUSH
```

---

## 2. Authentication, Session Security & Age-Gated Onboarding

- **Password Security:** Passwords are hashed using **Argon2id**, providing strong resistance against GPU and ASIC cracking attacks.
- **Token Architecture:**
  - Short-lived signed access tokens authorize individual requests.
  - Long-lived rotating refresh tokens (30-day window) enable seamless session continuity—stored in `HttpOnly` cookies on the web and encrypted `SecureStore` on mobile.
- **Web OAuth & Age Gate:**
  - Users registering via Google OAuth or email/password must confirm they are **18 years or older** via Date of Birth verification.
  - Accounts failing the age requirement are blocked or immediately terminated and logged out.
  - OAuth-registered users are prompted to set a local password before entering the workspace so they can sign in with or without OAuth.

```mermaid
flowchart LR
    A["User Login / Register / OAuth"] --> B{"Age >= 18?"}
    B -- "No" --> C["Reject & Terminate Session"]
    B -- "Yes" --> D{"OAuth User Without Password?"}
    D -- "Yes" --> E["Prompt Password Setup"]
    D -- "No" --> F["Issue Access Token + 30-Day Refresh"]
    E --> F
    F --> G["Authenticated Workspace"]
```

---

## 3. Multi-Tenant Organizations, RBAC & Team Invitations

- **Organization Workspaces:** Users can belong to multiple institutional organizations (student clubs, academic departments, administrative councils) and switch contexts instantaneously.
- **Fine-Grained Access Categories:** Permissions are enforced server-side on every action using customizable access categories (e.g., Administrator, Verifier, Member, or custom role matrices) rather than hardcoded role checks.
- **In-App Team Invitations:**
  - Administrators can invite individuals or bulk-invite multiple email addresses simultaneously under a shared access category.
  - Invitations live directly inside the web and mobile platforms—recipients inspect pending invites in a dedicated dropdown/modal and accept or reject without relying on external email links.

---

## 4. Approval Workflow Engine & State Machine

Every approval request is modeled as a persistent, auditable case file with structured metadata, attached documents, categorized requirements, comments, and an ordered or parallel reviewer chain.

- **Drafting & Publishing:** Creators can save work-in-progress requests as **Drafts** or **Publish** them directly into the organization workflow.
- **Stage-Locked Review Controls:** Only the member assigned to the *currently active* review stage sees decision controls (**Approve**, **Reject**, **Request Changes**). All other members see read-only stage progress.
- **Document & Requirement Immutability:** Only the approval owner can edit details or upload documents while a request is active. Once **Approved**, the thread is permanently locked—no further edits are allowed, leaving only **Cancel Approval** (with a mandatory reason and notifications to all linked stakeholders) available to the owner or an organization admin.
- **Optional Post-Event Report Stage:** Approval categories can require a **Post-Event Report** assigned to a designated reviewer. After the request reaches **Approved**, a separate report upload field remains inactive until the scheduled event date. From the event date onward, the approval owner can upload and submit the post-event report while all other approval details stay locked. The assigned post-event reviewer then verifies the report using the same passcode-protected **Accept**, **Request Changes**, or **Reject** flow; accepting the report seals a cryptographic signature and transitions the approval status to **Completed**.

```mermaid
stateDiagram-v2
    [*] --> Draft
    Draft --> Submitted: Publish
    Submitted --> UnderReview: Route to Stage 1
    UnderReview --> ChangesRequested: Reviewer Requests Changes
    ChangesRequested --> UnderReview: Owner Resubmits
    UnderReview --> UnderReview: Stage Approved (Next Reviewer)
    UnderReview --> Approved: Final Stage Approved (Locked)
    UnderReview --> Rejected: Reviewer Rejects
    Approved --> Cancelled: Owner / Admin Cancels With Reason
    Approved --> Completed: Post-Event Report Accepted (Event Date+)
```

---

## 5. AI Document Extraction Pipeline (Gemini VLM)

When a user uploads a supporting PDF or image during approval creation, the platform automatically analyzes the file using Google Gemini Vision-Language Models (`gemini-3.8-flash-lite` primary, rotating to `3.5-flash-lite` and `3.1-flash-lite` on availability or rate limits):

- **Strict Grounding:** System instructions enforce extracting *only* facts explicitly visible in the source document, leaving missing values empty rather than guessing.
- **Signature Exclusion:** System rules explicitly prevent handwritten/digital signature blocks and sign-off lines from being misclassified as administrative requirements.
- **Non-Destructive Autofill:** Extracted event metadata and categorized requirements (**Logistical**, **Financial**, **Administrative**) only populate fields the user has not already filled.

```mermaid
flowchart LR
    U["Upload Supporting PDF / Image"] --> VLM["Gemini VLM (Model Rotation)"]
    VLM --> S["Structured JSON Schema Extraction"]
    S --> F{"Field Already Filled by User?"}
    F -- "Yes" --> K["Preserve User Input"]
    F -- "No" --> P["Autofill Metadata & Categorized Requirements"]
    K & P --> R["Ready for Review & Publishing"]
```

---

## 6. 6-Digit Reviewer Passcode & RSA-PSS Digital Signatures

To prevent unauthorized approval actions from unattended sessions, critical reviewer decisions (**Approve**, **Reject**, **Request Changes**) are protected by a personal 6-digit reviewer passcode:

1. **Onboarding Setup:** After account creation and initial workspace entry, every user sets a 6-digit reviewer passcode, hashed with Argon2id and stored securely on the server.
2. **Decision Verification:** Every time a reviewer approves, rejects, or requests changes on either web or mobile, they must enter their 6-digit reviewer passcode.
3. **RSA-PSS Signing:** Upon passcode verification, the backend generates an **RSA-PSS** digital signature over the canonical decision payload, binding reviewer identity, approval state, and timestamp.
4. **Password-Verified Reset & PDF Export:** Users can reset their reviewer passcode in Personal Settings after verifying their account password. Authorized participants can export a unified PDF containing the original document, attachments, reviewer comments, and saved handwritten signature images.

```mermaid
sequenceDiagram
    participant Reviewer as Reviewer (Web / Mobile)
    participant Core as Application Engine
    participant Sig as RSA-PSS Signer

    Reviewer->>Core: Submit Decision + 6-Digit Reviewer Passcode
    Core->>Core: Verify Argon2id Reviewer Passcode Hash
    Core->>Sig: Sign Canonical Decision Payload (RSA-PSS)
    Sig-->>Core: Store Verifiable Signature Record
    Core-->>Reviewer: Update Workflow Stage & Activity Timeline
```

---

## 7. Envelope Encryption & Privacy-Preserving Account Deletion

- **Confidential Document Encryption:** Sensitive approval documents are encrypted using **AES-256-GCM** envelope encryption, with per-document data encryption keys wrapped by **RSA-OAEP** before storage.
- **Privacy-Preserving Deletion (180-Day Legal Retention):**
  - Before deletion, the system verifies the user is not the sole administrator of any active organization (requiring admin handoff first) and verifies their password.
  - Upon confirmation, PII (name, email, department, avatar, credentials) is **anonymized immediately** into a tombstone record, active sessions and push tokens are revoked, and personal media is purged.
  - Retaining the anonymized tombstone ID preserves the cryptographic verifiability of historical RSA-PSS signatures, while a restricted legal retention record tracks a **180-day** destruction timer via a scheduled background worker.

---

## 8. Shared Calendar, Push Notifications & Subscriptions

- **Shared Organization Calendar:** Fully approved events are automatically plotted on the organization's shared calendar on their exact event date with direct navigation to the approval thread.
- **Fine-Grained Push Notifications:** Mobile push alerts (via Expo Push + FCM) trigger for new invitations, approval updates, and newly uploaded requests—only when the app is backgrounded or inactive—and respect per-category user toggles.
- **Account-Level Subscriptions:** Subscriptions belong to the organization creator's account and are powered by Razorpay recurring mandates (UPI AutoPay, Cards). Plans (`Free`, `Starter`, `Growth`, `Institution`) scale **only four capacity limits** (organizations owned, members per org, workflows per org, and monthly approvals per org)—all core security, AI, and signature features remain unlocked on every tier.
