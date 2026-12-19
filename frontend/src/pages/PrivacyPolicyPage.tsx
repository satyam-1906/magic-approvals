import { Link } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';

export function PrivacyPolicyPage() {
  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      <header className="liquid-glass sticky top-0 z-30 border-b border-[var(--line)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/login"
              className="h-9 inline-flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              Sign In
            </Link>
            <Link
              to="/register"
              className="h-9 inline-flex items-center rounded-xl bg-[var(--brand)] px-3.5 text-xs font-medium text-white hover:bg-[var(--brand-strong)]"
            >
              Create Account
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <article className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 sm:p-10 shadow-[var(--shadow-card)] space-y-8 text-sm leading-relaxed text-[var(--ink)]">
          <header className="border-b border-[var(--line)] pb-6 space-y-2">
            <h1 className="text-2xl sm:text-3xl font-semibold tracking-tight">
              Magic Approvals — Privacy Policy
            </h1>
            <p className="font-semibold text-[var(--ink)]">
              Operated by Satyam Samal (individual operator)
            </p>
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              Effective date: 19-12-2026 | Last updated: 19-12-2026
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">1. Introduction</h2>
            <p>
              Magic Approvals is a web, Android and iOS platform that lets college clubs, student organisations, faculty coordinators, department heads and administrators run approval requests as a single digital thread instead of paper forms. This Privacy Policy explains what personal data we collect, why, how we handle it, who else handles it, how long it stays, and what choices and rights you have.
            </p>
            <p>
              By creating an account or using Magic Approvals you confirm that you have read this Policy. If you do not agree, please do not use the service.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">2. Who is responsible for your data</h2>
            <p>
              Magic Approvals is an <strong>individually operated software platform</strong>. It is not a registered company, private limited company, LLP or partnership.
            </p>
            <p>
              <strong>Operator:</strong> Satyam Samal (“we”, “us”).
            </p>
            <p>
              For the platform itself (accounts, security, hosting, notifications, AI extraction) we decide why and how personal data is processed, and in that sense we act as the “Data Fiduciary” described in the Digital Personal Data Protection Act, 2023 (“DPDP Act”). We are also an intermediary under the Information Technology Act, 2000, because the Services store and transmit information provided by users, and we follow the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, as amended (the “IT Rules”). The institutions and organisations that use Magic Approvals decide who joins their workspace and what documents and details are placed in approval threads.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">3. Contact information</h2>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium w-1/3">Grievance contact person</th>
                    <td className="p-3">Satyam Samal</td>
                  </tr>
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Email</th>
                    <td className="p-3">support@magicapprovals.in</td>
                  </tr>
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Alternative email</th>
                    <td className="p-3">satyamsamal2006@gmail.com</td>
                  </tr>
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Address for legal notices and correspondence</th>
                    <td className="p-3">B-46, Sector-20, Rourkela – 769005, Odisha, India</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              The address above is our designated address for legal notices and correspondence. It is not a registered office. We do not publish a telephone number.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">4. Scope</h2>
            <p>
              This Policy applies to the Magic Approvals website (magicapprovals.in), the web application, and the Android and iOS apps (together, the “Services”). It covers personal data of account holders, people who are invited to an organisation, reviewers, and any other person whose information appears in documents or text that users enter.
            </p>
            <p>
              It should be read together with our{' '}
              <Link to="/terms-of-service" className="text-[var(--brand)] hover:underline">
                Terms of Service
              </Link>
              ,{' '}
              <Link to="/subscription-policy" className="text-[var(--brand)] hover:underline">
                Subscription Policy
              </Link>
              ,{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              , and Data Retention and Deletion Schedule.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">5. Definitions</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Personal data:</strong> any data about an individual who can be identified from or in relation to that data.</li>
              <li><strong>Organisation:</strong> a workspace created in Magic Approvals by a user, with its own members, roles, approval categories and settings.</li>
              <li><strong>Approval thread:</strong> one approval request with its documents, event details, requirements, workflow, comments, activity history and signatures.</li>
              <li><strong>Admin / Verifier / Member:</strong> the access presets an organisation admin can assign (admins can also create custom permission sets).</li>
              <li><strong>Data Principal:</strong> the individual to whom personal data relates.</li>
              <li><strong>Service providers:</strong> third parties whose systems we use to run the Services (listed in Section 20).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">6. Personal data we collect</h2>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold w-1/4">Category</th>
                    <th className="p-3 font-semibold">What is collected</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Account</td>
                    <td className="p-3 align-top">Email address, full name, department, date of birth and the time you accepted our Terms (Section 28), an optional saved signature image (Section 14), password hash (Argon2id; never the plain password), profile picture URL (from Google sign-in or an image you upload), email-verified flag, whether a password is set, account active flag, notification preferences, created and updated timestamps</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Sign-in with Google (web)</td>
                    <td className="p-3 align-top">Name, email address and profile picture URL returned by Google. We request only the “openid email profile” permissions. We do not receive your Google password and do not store Google access or refresh tokens</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Sessions and tokens</td>
                    <td className="p-3 align-top">Hashed refresh-token records with IP address, browser or device “user agent” string, expiry and revocation time; hashed email-verification, password-reset and Google sign-in exchange tokens</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Security and audit records</td>
                    <td className="p-3 align-top">Action name (for example login, registration, organisation deletion), the acting user, IP address, timestamp and short metadata such as an approval title or organisation name</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Organisation</td>
                    <td className="p-3 align-top">Organisation name, short code, institution name, type, description, logo, approval workflow template, settings; each member’s role name, access preset, permissions, department, status and join date; invitations (invitee email address, role, permissions, department, who invited them, status, expiry); custom access categories; approval categories with their approver layers</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Approval content</td>
                    <td className="p-3 align-top">Request code, title, category, event type, date, venue, event summary (overview, expected attendance, coordinator details, highlights), important dates, requirements (logistical, financial, administrative: label, description, quantity, estimated and approved cost, responsible department, notes), status, assigned reviewers (name, role, department), decisions and decision comments</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Uploaded documents</td>
                    <td className="p-3 align-top">PDF, PNG and JPEG files up to 25 MB; file name, type, size, SHA-256 hash, version number, uploader, upload time, storage location key, whether the file is encrypted and its wrapped encryption key</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Comments and communications</td>
                    <td className="p-3 align-top">Comments and replies, clarification and change requests, rejection reasons, cancellation reasons, author and timestamp</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Activity history</td>
                    <td className="p-3 align-top">Chronological entries (upload, edit, submit, decision, cancellation, AI extraction) that store the actor’s name and role as text, with timestamps</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Digital signature records</td>
                    <td className="p-3 align-top">Signature value, algorithm, signer, document hash and version, decision, signing time, payload hash, public-key reference (Section 14)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Device and verification</td>
                    <td className="p-3 align-top">Expo push token and platform (Android or iOS) for each registered device; verification challenges (decision, comment, status, expiry, a text label of the verification method reported by the app, timestamps)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Notifications</td>
                    <td className="p-3 align-top">In-app notifications (title, text, link, read status); email delivery queue records (recipient email, template name, subject, message content, status, attempt count, error text, provider message ID); push notification content</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Metrics</td>
                    <td className="p-3 align-top">Organisation-level counts and averages calculated from the approval records already in our database (Section 11)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Technical</td>
                    <td className="p-3 align-top">IP address and user agent at sign-in and registration; security counters keyed by IP address for rate limiting; server logs kept by our hosting providers</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Payments and subscriptions</td>
                    <td className="p-3 align-top">Account-level subscription tier, status, billing cycle timestamps, grace period date, Razorpay subscription ID, Razorpay payment ID, Razorpay invoice ID/URL (when provided), amount (in paise), INR currency, payment method label (e.g., upi, card), and Razorpay webhook event payloads (Section 18). Full card numbers, CVVs, and UPI PINs are never collected or stored by us</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              We ask for your date of birth at sign-up to confirm that you are 18 or older (Section 28). If you are 18 or over, we keep your date of birth with your Account, together with the time you accepted our Terms of Service and this Policy, until you delete your Account. If you are under 18 we do not create an Account and do not keep the date of birth you entered. We do not collect your phone number, government identification, precise location, contacts, or advertising identifiers. We do not use advertising or behavioural-tracking technologies (Section 17).
            </p>
            <p>
              Uploaded documents and comments may contain personal data about other people — for example names, roll numbers, contact details or photographs of students, faculty, guests and vendors. Please upload only what you are entitled to share for the approval, and avoid including sensitive personal information that the approval does not need.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">7. Where the data comes from</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>You, when you register, edit your profile, create or edit approvals, upload documents, comment, or change settings.</li>
              <li>Other users: an organisation admin can invite you by email address, assign you a role, or name you as a reviewer; other members can mention you in comments or documents.</li>
              <li>Google, if you sign in with Google on the web.</li>
              <li>Your device, for push tokens and the pass-or-fail result of device authentication.</li>
              <li>Our systems, which generate request codes, hashes, signatures, timestamps and activity entries.</li>
              <li>AI extraction, which produces suggested event details and requirements from a document you uploaded (Section 13).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">8. Why we process personal data</h2>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>Create and secure your account, verify your email, confirm you are 18 or over, and let you sign in and stay signed in.</li>
              <li>Provide organisation workspaces, invitations, roles and permissions.</li>
              <li>Store, show and move approval requests through each approval layer.</li>
              <li>Store supporting documents privately and let authorised members preview them.</li>
              <li>Suggest event details and requirements from uploaded documents (AI extraction).</li>
              <li>Record decisions with verifiable digital signatures and an activity history.</li>
              <li>Send in-app, email and push notifications you have not switched off.</li>
              <li>Confirm important decisions on a reviewer’s phone through device authentication.</li>
              <li>Show organisation metrics to members with permission to see them.</li>
              <li>Keep the Services secure, prevent abuse, investigate incidents, and keep audit records.</li>
              <li>Respond to support, privacy and grievance requests.</li>
              <li>Comply with law, respond to lawful requests, and protect legal rights.</li>
            </ol>
            <p>
              We do not sell personal data, and we do not use it for advertising or for profiling for advertising.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">9. Grounds for processing</h2>
            <p>
              <strong>Until the main DPDP Act provisions start.</strong> The substantive DPDP Act obligations (notice, consent, children’s data, individual rights, breach notification and the repeal of section 43A of the Information Technology Act, 2000) are scheduled to come into force on 13 May 2027. Until then the Information Technology Act, 2000 and the Information Technology (Reasonable Security Practices and Procedures and Sensitive Personal Data or Information) Rules, 2011 (“SPDI Rules”) continue to apply. Under those Rules, passwords are treated as sensitive personal data. We process your data on the basis of your consent, given when you register and use the Services, and because the data is needed to provide the features you ask for.
            </p>
            <p>
              <strong>From 13 May 2027.</strong> We rely on your consent after a clear notice, and, where it applies, on the “legitimate uses” in section 7 of the DPDP Act, for example data you voluntarily provide for a purpose you have not objected to, and compliance with law.
            </p>
            <p>
              You can withdraw consent at any time by deleting your account (Section 25) or writing to us, but withdrawal may mean we can no longer provide the Services to you.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">10. Account and authentication information</h2>
            <p>
              <strong>Passwords.</strong> We store only an Argon2id hash of your password, never the password itself. If you sign up with Google, we store a random unusable password hash until you choose to set your own password.
            </p>
            <p>
              <strong>Email verification and password reset.</strong> We email you a single-use link. The link’s token is stored in our database only as a SHA-256 hash. Verification links expire after 24 hours and reset links after 1 hour.
            </p>
            <p>
              <strong>Sessions.</strong> A sign-in creates a session valid for 30 days that is renewed (and the refresh token replaced) each time it is used. We keep the session’s hashed token, IP address and user agent until the session record is deleted. Signing out revokes the session.
            </p>
            <p>
              <strong>What Google handles.</strong> If you use Google sign-in, Google authenticates you under Google’s own terms and privacy policy and tells us your name, email and picture. We handle everything after that.
            </p>
            <p>
              <strong>What we do not record.</strong> We do not store failed-login attempts in our database. Our rate limiter counts requests per IP address for about a minute.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">11. Organisation and approval information</h2>
            <p>
              <strong>Who can see what.</strong> By default, the Member and Verifier presets can read all approvals, documents, comments and activity in the organisation, the team list (including members’ email addresses) and organisation metrics. Admins can read approvals but cannot edit someone else’s approval content. Organisation admins can change these permissions, so what you can see and what others can see about you depends on your organisation’s settings. People outside the organisation cannot see the thread.
            </p>
            <p>
              <strong>Names stay visible to your organisation.</strong> Your name, role and comments appear in approval threads, workflow steps, activity history and signature panels for everyone with access to that thread.
            </p>
            <p>
              <strong>Metrics.</strong> Completion rate, rejection rate, average approval time and status counts are calculated from our own approval records. They are cached for a short period (about 5 minutes) in a Redis cache. We do not use any separate analytics provider.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">12. Uploaded documents</h2>
            <p>
              Supporting documents are stored in a private Amazon S3 bucket in Sydney, Australia; they are not served from a public CDN. Downloads go through our servers after an access check.
            </p>
            <p>
              By default, each document is encrypted by our server before upload with a fresh AES-256-GCM key, and that key is wrapped with RSA-OAEP-SHA256. An organisation admin can switch this application-level encryption off in organisation settings; if switched off, new documents are stored without it but still in the private bucket with Amazon S3 server-side encryption (AES-256).
            </p>
            <p>
              <strong>This is not end-to-end encryption.</strong> The keys are held by the Magic Approvals server, so our systems decrypt documents when an authorised member opens one and when a document is sent for AI extraction (Section 13). Encryption reduces risk if stored files are exposed; it does not stop authorised access.
            </p>
            <p>
              You can delete a non-approved approval you own, which deletes its documents. Approved approvals are locked and can only be cancelled by the owner.
            </p>
            <p>
              <strong>Exported PDFs.</strong> The owner of an approval, a reviewer of it, or an organisation admin can export it as one PDF. Our server decrypts the original document and any attachments, combines them, and adds a final section listing each reviewer’s name, role, comment and, if the reviewer has saved one, signature image. The file is created when you ask for it and sent straight to your device; we do not keep a copy. Once downloaded, the file is outside our control, so please share it with care.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">13. AI-powered document extraction (Google Gemini)</h2>
            <p>
              When you upload a PDF or image to an approval, or use the “autofill from document” step while creating an approval, the full file is sent to Google through the Gemini Developer API over an encrypted connection, together with a fixed instruction asking Gemini to extract only facts present in the document. This includes any personal data in the document. If you use the preview step, the file is sent to Gemini even before an approval exists; we do not store that preview file.
            </p>
            <p>
              <strong>What comes back and what we do with it.</strong> Gemini returns the event overview, venue, event type, proposed date, attendance, highlights and logistical, financial and administrative requirements. We save these in your approval only for fields you have not already filled in; we never overwrite what you typed. The activity history records that AI extraction took place.
            </p>
            <p>
              <strong>What Google does.</strong> We use Google’s paid Gemini API service. Google’s published terms for paid services state that Google does not use prompts, uploaded files or responses to improve its products, and that it processes them under its Data Processing Addendum for products where Google is a data processor. The same terms state that Google logs prompts and responses for a limited period solely to detect violations of its Prohibited Use Policy and to meet legal or regulatory disclosure requirements, and that data may be stored transiently or cached in any country where Google or its agents have facilities. We have not obtained zero data retention, and we therefore do not promise that Google keeps no copy of what is sent.
            </p>
            <p>
              <strong>Automated assistance only.</strong> Extraction is automated and can be wrong or incomplete. Please check every extracted field and requirement before you submit. Extraction is a suggestion, not an official reading of your document.
            </p>
            <p>
              <strong>Other AI.</strong> We do not use any other AI provider and we do not use your content to train our own models. If one Gemini model version is unavailable, the service tries another; the model used is shown in the activity history.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">14. Digital signatures</h2>
            <p>
              When a reviewer approves an approval, our server creates a 3072-bit RSA-PSS (SHA-256) signature over a canonical record that contains the approval reference, organisation reference, document hash, document version, the reviewer’s internal user identifier, the decision and a timestamp. Rejections and change requests are recorded as decisions with comments but are not separately signed. The signature and record are stored with the approval so that anyone with access to the thread can verify that the decision has not been altered and was recorded by our system for that reviewer account.
            </p>
            <p>
              These signatures show integrity and authenticity inside Magic Approvals. They are not digital signature certificates issued by a licensed Certifying Authority and are not described as legally certified signatures. Whether an institution accepts them is for that institution to decide. The signing key is held by our server.
            </p>
            <p>
              Signature records stay with the approval as part of the organisation’s record, even after the signer’s account is deleted (Section 25). They identify the signer only by an internal user identifier, which no longer leads to a name or email address once the account is deleted, and which lets the signature still be verified.
            </p>
            <p>
              <strong>Saved signature image.</strong> In settings you can upload an image of your handwritten signature (PNG, JPEG or WebP, up to 5 MB). We convert it to PNG and keep it in our private storage in Sydney with Amazon S3 server-side encryption, but without the application-level document encryption described in Section 12. It appears only on exported PDFs, next to your recorded decisions and comments, and is shown to anyone who exports that approval. It is an image you provide: we do not check that it is your signature, and it is not a cryptographic signature. You can delete it at any time in settings, and we delete it when you delete your Account.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">15. Device and authentication information</h2>
            <p>
              <strong>Push tokens.</strong> If you allow notifications on the mobile app, the app registers an Expo push token for your device with your account, together with the platform (Android or iOS). When you sign out of the mobile app, the token is switched off. We delete the token record when your account is deleted.
            </p>
            <p>
              <strong>Biometric and device verification.</strong> The mobile app uses your phone’s own lock-screen security (Face ID, fingerprint, pattern, PIN or passcode) through the standard expo-local-authentication feature to confirm an approval decision. Your phone’s operating system performs the check. The app and our servers receive only a pass-or-fail result. We do not receive, see or store fingerprints, face data, biometric templates, your PIN or your passcode. Our server records the challenge (decision, comment, status, expiry, timestamps) and a text label of the method the app reports. Because the label is reported by the app, it is a record of what the app told us, not independent proof of how your phone verified you.
            </p>
            <p>
              <strong>Web decisions.</strong> If you decide on the web, we create a verification challenge and push it to your registered phone; the web page waits until you confirm on the phone.
            </p>
            <p>
              <strong>Camera and photos.</strong> The mobile app can ask for camera and photo-library access only so that you can capture or attach a supporting document. Files you pick are uploaded as approval documents like any other upload (Sections 12 and 13). You can refuse or withdraw these permissions in your phone settings.
            </p>
            <p>
              <strong>On-device storage.</strong> The mobile app keeps your sign-in tokens, active organisation and theme choice in Expo SecureStore, which uses the iOS Keychain or Android Keystore.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">16. Notifications</h2>
            <p>We send three kinds of notifications.</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>In-app notifications</strong> for invitations, review assignments, decisions, cancellations and similar events, with an unread badge and “mark all read”.</li>
              <li><strong>Emails through Resend:</strong> account verification, password reset, “action required” messages to a reviewer when an approval reaches their stage, and decision or change-request updates to the approval owner. Emails contain the approval title, request code and the name of the person who acted. We do not send marketing email. Invitations to organisations are shown in the app and are not emailed.</li>
              <li><strong>Push notifications</strong> for new invitations, approval changes and cancellations, new approvals, and biometric verification requests.</li>
            </ul>
            <p>
              <strong>How push works.</strong> Our server builds each notification from fixed templates, with no manual writing. It sends the title, message text (which may include a person’s name, an approval title or request code, and sometimes a file name), a category and the approval and organisation identifiers to the Expo push service. Expo passes it to Firebase Cloud Messaging for Android devices and to Apple’s push notification service for iOS devices, which deliver it to your device. These providers must process the content and your device token automatically to deliver the message, and they may keep delivery logs or metadata under their own policies. We do not have a process in which we or these providers manually read your notifications, but we cannot promise what a provider’s staff can technically access.
            </p>
            <p>
              <strong>Your choices.</strong> In Personal Settings you can switch off push notifications by category (invitations, approval changes, new approvals, biometric verification), and you can turn off notifications in your phone’s settings. These switches apply to push only: in-app notifications and transactional emails (such as password reset) continue while your account is active. Push is suppressed while the app is open in the foreground.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">17. Cookies and similar technologies</h2>
            <p><strong>Web app.</strong> We use only what is needed to keep you signed in:</p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold">Item</th>
                    <th className="p-3 font-semibold">Type</th>
                    <th className="p-3 font-semibold">Purpose</th>
                    <th className="p-3 font-semibold">Lifetime</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-mono text-xs">ma_access_token cookie</td>
                    <td className="p-3 align-top">HttpOnly cookie</td>
                    <td className="p-3 align-top">Short-lived sign-in token</td>
                    <td className="p-3 align-top">About 15 minutes</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-mono text-xs">ma_refresh_token cookie</td>
                    <td className="p-3 align-top">HttpOnly, persistent cookie</td>
                    <td className="p-3 align-top">Renews your session without a new password</td>
                    <td className="p-3 align-top">Up to 30 days, replaced on each renewal</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-mono text-xs">ma_access_token and ma_refresh_token in browser local storage</td>
                    <td className="p-3 align-top">Local storage (readable by the page’s own scripts)</td>
                    <td className="p-3 align-top">Copies of the tokens the web app uses to call our API and renew the session</td>
                    <td className="p-3 align-top">Until you sign out or the session ends</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top">Personal settings key in local storage</td>
                    <td className="p-3 align-top">Local storage</td>
                    <td className="p-3 align-top">Your display preferences</td>
                    <td className="p-3 align-top">Until you clear browser data</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              We did not find any session-storage use. Signing out removes the stored tokens and clears the cookies. Clearing site data also signs you out.
            </p>
            <p>
              All of the above are essential to the service. We do not use analytics, advertising, social-media or tracking cookies, pixels or SDKs, and the web and mobile apps contain no analytics or tracking library.
            </p>
            <p>
              <strong>Mobile apps.</strong> The apps do not use cookies. See Section 15 for on-device storage.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">18. Payment and subscription information</h2>
            <p>
              Paid monthly subscriptions in Indian Rupees (INR) — Starter (₹499/month), Growth (₹1,499/month), and Institution (₹3,999/month), all prices exclusive of GST — are processed on the web application through <strong>Razorpay</strong> (Razorpay Subscriptions and Standard Checkout), alongside a non-commercial ₹5 Test Plan available strictly in Razorpay Test Mode. Because Magic Approvals is currently operated by Satyam Samal as an unregistered individual business, GST tax invoicing is inapplicable as of now. Subscription terms are governed by our{' '}
              <Link to="/subscription-policy" className="text-[var(--brand)] hover:underline">
                Subscription Policy
              </Link>{' '}
              and our separate{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              .
            </p>
            <p>
              Card numbers, CVVs, UPI PINs, and mandate authorization credentials are entered directly on Razorpay’s hosted payment page and processed by Razorpay under its own terms and privacy policy. Magic Approvals never receives or stores full card numbers, CVVs, or UPI PINs. We store only subscription and payment reference records — Razorpay subscription IDs, payment IDs, invoice IDs/URLs (where issued), tier status, billing period dates, payment method labels (such as <code>upi</code> or <code>card</code>), amount, currency, and idempotent webhook event records — to manage subscriptions, upgrades, scheduled downgrades, cancellations, 5-day payment-failure grace periods, ownership-transfer cycle carryovers, and accounting records.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">19. How and with whom we share personal data</h2>
            <p>
              <strong>Inside an organisation.</strong> Information in an approval thread is shared with members of that organisation according to their permissions (Section 11). Admins, reviewers and members can see comments, decisions, names, roles and signature records in threads they can access. Anyone with team-read permission can see members’ names, roles, departments and email addresses.
            </p>
            <p>
              <strong>Service providers.</strong> We share data with the providers in Section 20 only as needed for AI extraction, document storage, database and application hosting, email, push notifications, image hosting and sign-in.
            </p>
            <p>
              <strong>Legal and safety.</strong> We may disclose personal data where the law requires, to respond to a lawful order or request of a court or government authority (and, as an intermediary, within the time the IT Rules require after such an order), to investigate or respond to a security incident, or to protect our legal rights or the safety of others, and only to the extent necessary and permitted by law.
            </p>
            <p>
              <strong>What we do not do.</strong> We do not sell personal data, rent it, or share it for advertising. We do not claim that no third party ever processes your data: the providers in Section 20 do.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">20. Third-party service providers</h2>
            <p>
              Whether each provider acts as our “data processor” depends on the contract terms that govern the service. We use these providers under their standard online terms.
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold">Provider</th>
                    <th className="p-3 font-semibold">Why we use it</th>
                    <th className="p-3 font-semibold">Data it may receive</th>
                    <th className="p-3 font-semibold">Terms and role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Google – Gemini Developer API (paid)</td>
                    <td className="p-3 align-top">AI extraction (Section 13)</td>
                    <td className="p-3 align-top">Full uploaded PDF or image file, our extraction instruction, the extracted result</td>
                    <td className="p-3 align-top">Gemini API Additional Terms (paid services); Google acts as processor under its DPA for these services; abuse-monitoring logs apply; processing may occur in any country where Google operates</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Google – OAuth sign-in (web)</td>
                    <td className="p-3 align-top">Optional sign-in with Google</td>
                    <td className="p-3 align-top">Your name, email, picture URL, sign-in authorisation</td>
                    <td className="p-3 align-top">Google’s own terms and privacy policy apply to the sign-in; Google is independent of us for that step</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Amazon Web Services – S3</td>
                    <td className="p-3 align-top">Private document storage</td>
                    <td className="p-3 align-top">Uploaded documents (encrypted by us unless switched off), file keys</td>
                    <td className="p-3 align-top">AWS terms; Sydney, Australia (ap-southeast-2)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Supabase</td>
                    <td className="p-3 align-top">Database</td>
                    <td className="p-3 align-top">Almost all application records in Section 6</td>
                    <td className="p-3 align-top">Supabase terms and DPA; Sydney, Australia (ap-southeast-2)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Render</td>
                    <td className="p-3 align-top">Backend application hosting</td>
                    <td className="p-3 align-top">All traffic to our API, documents and data in transit, server logs</td>
                    <td className="p-3 align-top">Render terms; Oregon, United States (US West)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Vercel</td>
                    <td className="p-3 align-top">Web app hosting</td>
                    <td className="p-3 align-top">Web page requests (IP address, user agent)</td>
                    <td className="p-3 align-top">Vercel terms; distributed network</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Redis Cloud</td>
                    <td className="p-3 align-top">Rate limiting and metrics cache</td>
                    <td className="p-3 align-top">IP-address counters; organisation metrics counts</td>
                    <td className="p-3 align-top">Provider’s terms; Sydney, Australia (ap-southeast-2)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Cloudinary</td>
                    <td className="p-3 align-top">Public image hosting</td>
                    <td className="p-3 align-top">Profile pictures and organisation logos you upload</td>
                    <td className="p-3 align-top">Cloudinary terms. These images are reachable by their web address; do not upload anything private as a picture</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Resend</td>
                    <td className="p-3 align-top">Transactional email</td>
                    <td className="p-3 align-top">Recipient email, subject, message text, delivery metadata</td>
                    <td className="p-3 align-top">Resend terms; Resend holds account and message data in the United States; sending region as configured in our Resend service; may keep delivery logs</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Expo (push service)</td>
                    <td className="p-3 align-top">Push delivery gateway</td>
                    <td className="p-3 align-top">Device push token, notification content and identifiers</td>
                    <td className="p-3 align-top">Expo terms and privacy policy; operated by Expo from the United States</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Google – Firebase Cloud Messaging</td>
                    <td className="p-3 align-top">Push delivery to Android</td>
                    <td className="p-3 align-top">Same, through Expo</td>
                    <td className="p-3 align-top">Google and Firebase terms</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Apple – Push Notification service</td>
                    <td className="p-3 align-top">Push delivery to iOS</td>
                    <td className="p-3 align-top">Same, through Expo</td>
                    <td className="p-3 align-top">Apple terms</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Razorpay</td>
                    <td className="p-3 align-top">Subscription billing and recurring payments (Section 18)</td>
                    <td className="p-3 align-top">Your name, email, subscription tier/plan ID, and payment instrument details you enter on Razorpay Checkout</td>
                    <td className="p-3 align-top">Razorpay terms and privacy policy; payment processing in India under RBI rules</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              We do not currently use any other provider. If we add one, we will update this Policy before it receives personal data.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">21. Hosting and storage locations</h2>
            <p>
              Our document storage and our database are in Sydney, Australia, and our backend application runs in Oregon, United States. Both are outside India. We do not claim that all personal data stays in India.
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold w-1/3">Component</th>
                    <th className="p-3 font-semibold">Location</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Document storage (AWS S3)</td>
                    <td className="p-3 align-top">Asia Pacific (Sydney), Australia (ap-southeast-2)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Database (Supabase)</td>
                    <td className="p-3 align-top">Sydney, Australia (ap-southeast-2)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Backend application (Render)</td>
                    <td className="p-3 align-top">Oregon, United States (US West). Requests, documents and data pass through this server</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Web hosting (Vercel)</td>
                    <td className="p-3 align-top">Distributed network; locations chosen by Vercel</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Cache (Redis)</td>
                    <td className="p-3 align-top">Sydney, Australia (ap-southeast-2)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Email (Resend)</td>
                    <td className="p-3 align-top">Account and message data held in the United States; sending region as configured in our Resend service</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Push gateway (Expo)</td>
                    <td className="p-3 align-top">Operated by Expo from the United States</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Image hosting (Cloudinary)</td>
                    <td className="p-3 align-top">Distributed delivery network</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">AI processing (Google)</td>
                    <td className="p-3 align-top">Locations chosen by Google, which may include countries outside India</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">22. International transfers</h2>
            <p>
              Because of the locations above, your personal data is stored and processed outside India: our database and document storage are in Sydney, Australia; our backend application runs in Oregon, United States, so requests, documents and data pass through servers there; our email and push providers process data in the United States; and Google may process AI-extraction requests in other countries. From 13 May 2027 the DPDP Act permits transfers outside India except to countries the Central Government restricts by notification; we are not aware of a restriction covering Australia or the United States. Until then the SPDI Rules allow transfer of sensitive personal data to a party that ensures the same level of protection, where the transfer is needed to perform a lawful contract or you have consented. We use private storage, encryption and access control, but we cannot guarantee how every provider handles data abroad. If you are not comfortable with such transfers, please do not use the Services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">23. Data security</h2>
            <p>Measures that exist in the software today:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Passwords are stored only as Argon2id hashes.</li>
              <li>Sign-in tokens last 15 minutes; refresh tokens last up to 30 days, are replaced each time they are used and are stored on our side only as hashes. Signing out revokes the session.</li>
              <li>On the web, tokens are also set as HttpOnly cookies. On mobile, tokens are kept in the iOS Keychain or Android Keystore through Expo SecureStore.</li>
              <li>Email verification, password reset and Google sign-in exchange tokens are single-use, short-lived and stored as hashes.</li>
              <li>Documents are kept in a private bucket and, by default, encrypted with AES-256-GCM and RSA-OAEP-SHA256 before storage; downloads pass an access check.</li>
              <li>Role-based and fine-grained permission checks apply to organisation, approval, comment and metrics actions. Only the reviewer at the current stage can decide, and approved approvals are locked.</li>
              <li>Approvals are signed with RSA-PSS and the signatures can be verified in the app.</li>
              <li>Web-initiated decisions require confirmation on the reviewer’s phone.</li>
              <li>Sign-in, registration and password-reset requests are rate limited per IP address.</li>
            </ul>
            <p>
              <strong>Limits.</strong> No online service is completely secure, and we cannot promise that Magic Approvals cannot be attacked or breached. The web app also keeps copies of tokens in browser local storage (Section 17). Encryption keys are held on our server, so the service is not end-to-end encrypted. Please use a strong, unique password and keep your devices secured.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">24. Data retention</h2>
            <p>
              Except for the 180 days for which a restricted legal copy of deleted-account data is kept (Section 25) and the 180-day backup period (Section 27), we have not set fixed retention periods. Data is kept until the deletion trigger in the table occurs. The legal copy is destroyed automatically by a scheduled clean-up job.
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold">Data category</th>
                    <th className="p-3 font-semibold">Purpose</th>
                    <th className="p-3 font-semibold">Retention period</th>
                    <th className="p-3 font-semibold">Deletion trigger</th>
                    <th className="p-3 font-semibold">Exceptions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Account information</td>
                    <td className="p-3 align-top">Run your account</td>
                    <td className="p-3 align-top">While the account exists</td>
                    <td className="p-3 align-top">Account deletion: the account is anonymised at once and a restricted legal copy (email address, name, department) is kept for 180 days, then destroyed (Section 25)</td>
                    <td className="p-3 align-top">Your name, email and picture appear as “Deleted user” in organisation records; backups</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Saved signature image</td>
                    <td className="p-3 align-top">Show your signature on exported PDFs</td>
                    <td className="p-3 align-top">Until you delete it or your Account</td>
                    <td className="p-3 align-top">Deleted in settings or on account deletion</td>
                    <td className="p-3 align-top">Copies inside PDFs already exported; backups</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Organisation information</td>
                    <td className="p-3 align-top">Run the workspace</td>
                    <td className="p-3 align-top">While the organisation exists</td>
                    <td className="p-3 align-top">Admin deletes the organisation (Section 26)</td>
                    <td className="p-3 align-top">Audit record of the deletion (organisation name, short code, who deleted, time) has no fixed period; the logo copy held by our image host is not removed; backups</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Approval records</td>
                    <td className="p-3 align-top">Approval history</td>
                    <td className="p-3 align-top">While the approval and organisation exist</td>
                    <td className="p-3 align-top">Owner deletes a non-approved approval; organisation deleted</td>
                    <td className="p-3 align-top">Not deleted when a member’s account is deleted; approved approvals are locked and cannot be deleted by the owner; backups</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Uploaded documents</td>
                    <td className="p-3 align-top">Evidence for approvals</td>
                    <td className="p-3 align-top">While the approval exists</td>
                    <td className="p-3 align-top">Approval or organisation deleted; stored files are removed at that time on a best-effort basis</td>
                    <td className="p-3 align-top">Not deleted when the uploader’s account is deleted; a failed file removal is not retried; backups; any copy at Google under its abuse-monitoring terms</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Comments</td>
                    <td className="p-3 align-top">Discussion</td>
                    <td className="p-3 align-top">While the approval exists</td>
                    <td className="p-3 align-top">Approval or organisation deleted</td>
                    <td className="p-3 align-top">Not deleted when the author’s account is deleted; author shown as “Deleted user”; backups</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Digital signatures and decisions</td>
                    <td className="p-3 align-top">Integrity proof</td>
                    <td className="p-3 align-top">While the approval exists</td>
                    <td className="p-3 align-top">Approval or organisation deleted</td>
                    <td className="p-3 align-top">Remain after the signer’s account is deleted, identified only by an internal user identifier; backups</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Activity history</td>
                    <td className="p-3 align-top">Audit trail of a thread</td>
                    <td className="p-3 align-top">While the approval exists</td>
                    <td className="p-3 align-top">Approval or organisation deleted</td>
                    <td className="p-3 align-top">Actor name replaced by “Deleted user” after account deletion</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Sessions and sign-in tokens</td>
                    <td className="p-3 align-top">Sign-in</td>
                    <td className="p-3 align-top">Session valid up to 30 days</td>
                    <td className="p-3 align-top">Sign-out revokes; account deletion revokes sessions and deletes tokens</td>
                    <td className="p-3 align-top">Revoked session records (IP address, device description) stay without a name or email</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Audit logs (IP address, actions)</td>
                    <td className="p-3 align-top">Security</td>
                    <td className="p-3 align-top">No fixed period</td>
                    <td className="p-3 align-top">Account deletion removes the link to your name</td>
                    <td className="p-3 align-top">The entry and IP address remain</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Email records (delivery queue)</td>
                    <td className="p-3 align-top">Deliver and troubleshoot email</td>
                    <td className="p-3 align-top">No fixed period</td>
                    <td className="p-3 align-top">Account deletion removes records for the deleted address</td>
                    <td className="p-3 align-top">Provider logs at Resend</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Notification information</td>
                    <td className="p-3 align-top">Show and deliver alerts</td>
                    <td className="p-3 align-top">In-app items while the account exists; push tokens until deletion</td>
                    <td className="p-3 align-top">Account deletion; token switched off at sign-out</td>
                    <td className="p-3 align-top">Provider logs at Expo, Google, Apple</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Payment and subscription records</td>
                    <td className="p-3 align-top">Billing and subscription management</td>
                    <td className="p-3 align-top">While the account exists and as required for accounting and legal compliance</td>
                    <td className="p-3 align-top">Account deletion automatically cancels active subscriptions at cycle end; records remain linked only to the anonymised tombstone account</td>
                    <td className="p-3 align-top">Accounting, dispute, and statutory retention obligations; Razorpay retains gateway records under its own policy</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Backups</td>
                    <td className="p-3 align-top">Disaster recovery</td>
                    <td className="p-3 align-top">Up to 180 days</td>
                    <td className="p-3 align-top">Expiry or rotation</td>
                    <td className="p-3 align-top">Deleted data may remain until the backup expires</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              We may keep data longer where the law requires or while a legal claim or investigation is pending.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">25. Account deletion</h2>
            <p>
              <strong>How to request.</strong> In the app’s settings, choose delete account and confirm with your password. If you signed up with Google, first set a password. If you are the only admin of an organisation you must first appoint another admin; we do not let an organisation be left without an admin.
            </p>
            <p>
              <strong>Deletion cannot be undone.</strong> Once you confirm, your account is deactivated at once, every session ends, push notifications stop, any active paid subscription is automatically cancelled at the end of the current paid billing cycle so no future renewals occur, and you cannot sign in or restore the account. If you want to use Magic Approvals again you will need to register again. For each organisation where you are an admin and another admin exists, ownership passes to another admin, and the organisation completes your last paid billing cycle with all privileges before automatically shifting to the new owner’s active subscription tier or reverting to the Free tier.
            </p>
            <p>
              <strong>What we remove from active systems.</strong> Your name, email address, department, picture, password hash, date of birth and preferences are removed or blanked on your account record (the empty record itself stays, so that signatures remain verifiable). Your sign-in tokens, push tokens, in-app notifications, invitations to your email address, email delivery records for your address, saved signature image, profile picture at our image host, and organisation memberships are deleted, and your sessions are revoked. Wherever your name appeared as text in organisation records (activity history and workflow steps), it is replaced with “Deleted user”.
            </p>
            <p>
              <strong>What stays as organisation records.</strong> Approvals, uploaded documents, comments, requirements, workflow steps, decisions, activity history and digital signatures that you created or took part in stay in the organisation’s thread as part of its institutional record. They are deleted only when the organisation or the particular approval is deleted by its users. Deleting your account does not delete them. Text you wrote and documents you uploaded may still contain personal data about you or others, and we do not edit them. Before deleting your account you can delete non-approved approvals you own (approved ones are locked). To have other content removed, ask the organisation’s admin. Signature records remain verifiable and identify you only by an internal user identifier. If you owned an approval, an organisation admin can take over its ownership so that it can still be managed or cancelled.
            </p>
            <p>
              <strong>Legal copy kept for 180 days.</strong> After you delete your account we keep a restricted copy of your email address, name and department for 180 days only, so that we can respond to lawful orders or requests of government authorities, and because the IT Rules require an intermediary to keep user registration information for 180 days after an account is cancelled. The copy is not visible in the app and is not used for any other purpose. It is destroyed automatically when the 180 days end, unless a lawful order or legal proceeding requires us to keep it longer.
            </p>
            <p>
              <strong>What is not removed.</strong> Organisation records described above; session and audit-log entries, which lose their link to your name but keep the IP address and device description; and backup copies until they expire (Section 27).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">26. Organisation deletion</h2>
            <p>
              An organisation admin with the organisation-delete permission can delete an organisation permanently. The app asks for confirmation first.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Active systems:</strong> the organisation, its members, invitations, categories, approvals, documents, comments, requirements, activity and signatures are deleted from our database immediately, and we ask the document store to delete the stored files. If a file deletion request fails, the failure is not retried or reported. The metrics cache entry is cleared.</li>
              <li><strong>What remains:</strong> an audit entry recording the deletion (organisation name, short code, deleting user, time); the organisation logo copy held by our image host; and copies in backups until they expire (Section 27).</li>
              <li>Members are not individually notified by the deletion routine.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">27. Backup retention</h2>
            <p>
              We keep backups for up to 180 days. Deleting data from active systems does not immediately remove it from backups, so deleted data can remain in a backup until that backup expires or is rotated out. Backups are used only for disaster recovery. If a backup is ever restored, data that was deleted after that backup was taken could reappear until it is deleted again.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">28. Children’s personal data</h2>
            <p>
              Magic Approvals is for people aged 18 or over. Under the DPDP Act a child is anyone under 18. Its child-specific rules (verifiable parental consent, and a bar on tracking, behavioural monitoring and targeted advertising aimed at children, with Rule 10 of the DPDP Rules, 2025) are scheduled to apply from 13 May 2027; until then the IT Act and SPDI Rules apply, and under Indian contract law a person under 18 cannot generally make a binding contract. We therefore do not allow accounts for people under 18 and do not offer a parental-consent route.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>When you sign up by email or on mobile, we ask for your date of birth and a confirmation that you are 18 or over, and create the Account only if you are. If you sign in with Google for the first time, we ask for the same straight afterwards and remove the new Account if you are under 18. Existing users on the web are asked at their next sign-in.</li>
              <li>If you are 18 or over we keep your date of birth and the time you accepted the Terms until you delete your Account (Section 6). If you are under 18 we do not keep the date of birth.</li>
              <li>The check relies on what you tell us; we cannot independently verify it. By entering your date of birth you confirm that it is correct, and our Terms of Service require users to be 18 or over.</li>
              <li>If we learn that an account belongs to someone under 18, we will close it and delete its personal data as described in Section 25.</li>
              <li>If you are a parent or guardian and believe a minor has an account, contact us and we will review it and, where appropriate, close it.</li>
            </ul>
            <p>
              We do not use tracking, behavioural monitoring or targeted advertising for anyone.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">29. Your privacy rights</h2>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold w-1/4">Right</th>
                    <th className="p-3 font-semibold">Position today</th>
                    <th className="p-3 font-semibold">From 13 May 2027 (DPDP Act)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Access to your data</td>
                    <td className="p-3 align-top">You can view your profile and the content you can access in the app. On request by email we will, as a voluntary practice, tell you what personal data we hold about you.</td>
                    <td className="p-3 align-top">Right to a summary of your personal data and the identities of those it is shared with (section 11)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Correction, completion, updating</td>
                    <td className="p-3 align-top">You can edit your name and department in settings, set a password, and ask us to correct other data. Under the SPDI Rules you can have inaccurate information corrected.</td>
                    <td className="p-3 align-top">Right to correction, completion and updating (section 12)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Erasure</td>
                    <td className="p-3 align-top">Delete your account (Section 25), or ask us by email</td>
                    <td className="p-3 align-top">Right to erasure, subject to legal retention (section 12)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Withdraw consent</td>
                    <td className="p-3 align-top">By deleting your account or writing to us</td>
                    <td className="p-3 align-top">Right to withdraw consent with the same ease as giving it (section 6)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Grievance redressal</td>
                    <td className="p-3 align-top">Contact the grievance person below</td>
                    <td className="p-3 align-top">Right to readily available grievance redressal before approaching the Data Protection Board (section 13)</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Nominate another person</td>
                    <td className="p-3 align-top">Not currently offered</td>
                    <td className="p-3 align-top">Right to nominate a person to act if you die or become incapacitated (section 14)</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Provisions that have not yet started cannot be enforced against us until they do; the voluntary practices above apply now.
            </p>
            <p>
              <strong>How to make a request.</strong> Email support@magicapprovals.in (or satyamsamal2006@gmail.com) from the address on your account, with the subject “Privacy Request” and what you want. How we verify you: we check that the request comes from the registered email address and, only if there is doubt, ask you to confirm something already on your account, such as your name or an organisation you belong to. We do not ask for identity documents unless unavoidable. We aim to respond within 30 days.
            </p>
            <p>
              <strong>Limits.</strong> We may decline or limit a request where the law requires us to keep data, where it would expose another person’s data or alter a record other members rely on (for example a signature), or where the content belongs to an organisation and should be raised with its admin. We will explain our reasons.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">30. Grievance redressal</h2>
            <p><strong>Grievance contact person:</strong> Satyam Samal</p>
            <p><strong>Email:</strong> support@magicapprovals.in</p>
            <p><strong>Alternative email:</strong> satyamsamal2006@gmail.com</p>
            <p><strong>Address for legal notices and correspondence:</strong> B-46, Sector-20, Rourkela – 769005, Odisha, India</p>
            <p>
              Write to us with your name, registered email and a description of your concern. Satyam Samal is our Grievance Officer for the purposes of the IT Rules. We will acknowledge your complaint within 24 hours and resolve it within 7 days, as the IT Rules, as amended in 2026, require of an intermediary. We aim to respond to access, correction and erasure requests under Section 29 within 30 days. We have not appointed a Data Protection Officer. From 13 May 2027, if you are not satisfied you may complain to the Data Protection Board of India after using our grievance process.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">31. Security incidents</h2>
            <p>
              If we become aware of a security incident affecting personal data we will investigate, contain it, and take the steps the law requires. Today that includes reporting specified cyber incidents to CERT-In within 6 hours of noticing them under the CERT-In Directions of 28 April 2022. From 13 May 2027 we must also inform affected users and the Data Protection Board of India of a personal data breach as the DPDP Rules prescribe. We will tell you directly where we are required to, or where it is needed to protect you.
            </p>
            <p>
              To report a suspected security problem, email support@magicapprovals.in with the subject “Security”, and do not include passwords or confidential documents. We do not promise that no incident will occur.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">32. Changes to this Policy</h2>
            <p>
              We may update this Policy as the Services or the law change, including when the DPDP provisions commence. We will change the “Last updated” date and, for material changes, notify you in the app or by email before the change takes effect where practicable. At least once every three months we will also remind you, in the app or by email, of our rules, this Policy and the Terms of Service, and that we may suspend or end access, or remove content, where they are broken. Continued use after a change means you accept the updated Policy, except where the law requires fresh consent.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">33. Contact</h2>
            <p>
              Magic Approvals — Satyam Samal, B-46, Sector-20, Rourkela – 769005, Odisha, India (address for legal notices and correspondence). Email: support@magicapprovals.in | satyamsamal2006@gmail.com.
            </p>
          </section>

          <footer className="border-t border-[var(--line)] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--ink-secondary)]">
            <Link to="/" className="hover:text-[var(--ink)] hover:underline">
              ← Back to Home
            </Link>
            <Link to="/terms-of-service" className="font-medium text-[var(--brand)] hover:underline">
              Read Terms of Service →
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
