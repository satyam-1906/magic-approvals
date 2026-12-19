import { Link } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';

export function TermsOfServicePage() {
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
              Magic Approvals — Terms of Service
            </h1>
            <p className="font-semibold text-[var(--ink)]">
              Operated by Satyam Samal (individual operator)
            </p>
            <p className="text-xs font-medium text-[var(--ink-secondary)]">
              Effective date: 19-12-2026 | Last updated: 19-12-2026
            </p>
          </header>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">1. Introduction and definitions</h2>
            <p>
              These Terms of Service (“Terms”) are a legally binding agreement between you and Satyam Samal, who operates Magic Approvals. They govern your use of the Magic Approvals website (magicapprovals.in), web application, and Android and iOS apps (together, the “Services”). Please read them with our{' '}
              <Link to="/privacy-policy" className="text-[var(--brand)] hover:underline">
                Privacy Policy
              </Link>
              ,{' '}
              <Link to="/subscription-policy" className="text-[var(--brand)] hover:underline">
                Subscription Policy
              </Link>
              ,{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              , and Data Retention and Deletion Schedule (together, the “Policies”), which are part of this agreement.
            </p>
            <p>
              Magic Approvals lets college clubs, student organisations, faculty coordinators, department heads and administrators run approval requests as a persistent digital thread instead of paper forms.
            </p>
            <p>In these Terms:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Account</strong> means the registration you create to use the Services.</li>
              <li><strong>Organisation</strong> means a workspace created in the Services with its own members, roles, approval categories and settings.</li>
              <li><strong>Organisation Admin</strong> means a member whose permissions include managing the Organisation, team or approval categories.</li>
              <li><strong>Approval Thread</strong> means one approval request, with its documents, event details, requirements, workflow, comments, activity history and signatures.</li>
              <li><strong>Owner</strong> means the member who created an Approval Thread.</li>
              <li><strong>Reviewer</strong> means a member assigned to decide at a stage of an Approval Thread.</li>
              <li><strong>Content</strong> means anything you submit to the Services, including documents, text, comments, names and images.</li>
              <li><strong>AI Extraction</strong> means the automated document-reading feature described in Section 12.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">2. Operator identity and contact information</h2>
            <p>
              Magic Approvals is an individually operated software platform. It is operated by Satyam Samal (“we”, “us”). It is not a registered company, private limited company, LLP or partnership.
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium w-1/3">Operator</th>
                    <td className="p-3">Satyam Samal</td>
                  </tr>
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Address for legal notices and correspondence</th>
                    <td className="p-3">B-46, Sector-20, Rourkela – 769005, Odisha, India</td>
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
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Grievance contact person</th>
                    <td className="p-3">Satyam Samal</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              The address above is our designated address for legal notices and correspondence. It is not a registered office. We do not publish a telephone number.
            </p>
            <p>
              <strong>Intermediary status.</strong> Magic Approvals stores and transmits information provided by its users and is an “intermediary” under the Information Technology Act, 2000. We follow the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021, as amended (the “IT Rules”), including by publishing these Terms and our Privacy Policy and naming a Grievance Officer (Section 37).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">3. Acceptance of these Terms</h2>
            <p>
              By creating an Account and ticking the box that says you are 18 or over and agree to these Terms and the Privacy Policy, or by using the Services, you agree to these Terms and the Policies. We record the time at which you accepted. This is an electronic contract and is valid without a physical signature. If you do not agree, do not use the Services.
            </p>
            <p>
              If you use the Services for an institution or Organisation, you confirm that you have authority to do so (Section 6).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">4. Eligibility and age requirements</h2>
            <p>
              You must be 18 years of age or older to use the Services. Under Indian law a person under 18 generally cannot enter a binding contract, and under the Digital Personal Data Protection Act, 2023 (“DPDP Act”) a person under 18 is a child whose personal data needs additional protection, including verifiable parental consent from the date those provisions commence (scheduled for 13 May 2027). We do not offer a parental-consent route and do not allow Accounts for people under 18.
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>When you sign up by email or on mobile, we ask for your date of birth and a confirmation that you are 18 or over, and create the Account only if you are. If you sign in with Google for the first time, we ask for the same straight afterwards and remove the new Account if you are under 18. Existing users on the web are asked at their next sign-in.</li>
              <li>We keep your date of birth and the time you accepted these Terms with your Account until you delete it, as the Privacy Policy explains.</li>
              <li>The check relies on what you tell us. By entering your date of birth you confirm it is correct and that you are at least 18.</li>
              <li>If we learn that an Account belongs to someone under 18, we may close it and delete its personal data under Section 26.</li>
              <li>Being invited to an Organisation, or being asked by an institution to use the Services, does not change this requirement.</li>
            </ul>
            <p>
              You must also be legally able to enter a contract and not be barred from using the Services by any law that applies to you.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">5. Account registration and security</h2>
            <p>
              <strong>Accurate information.</strong> You agree to give accurate and current registration information (name, email address, department) and to keep it up to date.
            </p>
            <p>
              <strong>Sign-in methods.</strong> You can register with an email address and password, or with Google on the web. Users who register with Google may later set a password so they can also sign in with email and password or on mobile.
            </p>
            <p>
              <strong>Email verification.</strong> We send a verification link to your email address. Please verify it; we may in future limit features for unverified Accounts and will tell you before we do.
            </p>
            <p>
              <strong>Sessions.</strong> Sign-ins last up to 30 days and are renewed as you use the Services. Sign out on shared or public devices.
            </p>
            <p>
              <strong>Keeping your Account secure.</strong> Keep your password and devices confidential and do not share your Account. You are responsible for actions taken through your Account, unless they result from our failure, from a security incident outside your control, or from access you could not reasonably have prevented and which you reported to us promptly. Tell us at support@magicapprovals.in as soon as you suspect unauthorised access; we will help you secure the Account, which may include ending sessions and resetting access.
            </p>
            <p>
              <strong>Misuse and suspension.</strong> We may suspend or close an Account as set out in Sections 24 and 25.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">6. Institutional accounts and authority</h2>
            <p>
              Magic Approvals is a tool. We do not verify that an Organisation is a genuine institution, or that a person holds the role, title or authority they state. Any registered user can create an Organisation and becomes its administrator.
            </p>
            <p>By acting for an institution, club or Organisation you confirm that you are authorised to:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>create the Organisation and manage its workspace;</li>
              <li>invite members and assign roles and permissions;</li>
              <li>submit institutional requests and upload institutional documents;</li>
              <li>approve, reject or request changes as a Reviewer; and</li>
              <li>buy a subscription on behalf of an institution, once paid plans are available.</li>
            </ul>
            <p>
              Do not represent a college, department or society unless you have the right to do so. If you do not have that authority, you are responsible to the institution and to others for what you do. If an institution believes an Organisation is using its name without authority, it may write to us and we will review the matter in good faith.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">7. Organisations and workspaces</h2>
            <p>
              <strong>Creating an Organisation.</strong> A user who creates an Organisation becomes its Administrator with full permissions. An Organisation has its own settings, team, approval categories and Approval Threads.
            </p>
            <p>
              <strong>Switching workspaces.</strong> You can belong to several Organisations and switch between them. What you can see in each depends on your role and permissions there.
            </p>
            <p>
              <strong>Invitations.</strong> Organisation Admins with team permission can invite people by email address, one or many at a time, with a chosen access level. Invitations appear inside the app and are not sent by email. They can be accepted or rejected in the app and expire after 30 days. An invitation does not create an Account or override Section 4.
            </p>
            <p>
              <strong>Removing members.</strong> An Organisation Admin with team permission can remove a member from the Organisation. An administrator cannot remove their own membership; to leave, appoint another administrator and ask that administrator, or delete your Account (Section 26).
            </p>
            <p>
              <strong>Organisation settings.</strong> Organisation Admins decide, among other things, whether confidential documents are application-level encrypted (on by default) and how approval categories and workflow chains are set. They are responsible for those choices.
            </p>
            <p>
              <strong>Organisation deletion.</strong> See Section 27.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">8. Roles and permissions</h2>
            <p>
              Access is controlled by permissions. A role name (for example “Faculty Advisor”) is a label chosen by the Organisation Admin; the permissions attached to the member decide what they can do. The preset access levels are:
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold w-1/4">Preset</th>
                    <th className="p-3 font-semibold">What it allows</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Admin</td>
                    <td className="p-3 align-top">Read and edit Organisation settings, rules and workflow; delete the Organisation; read and manage the team; read metrics; read all approvals; read and post comments. Cannot directly edit another member’s approval content (can request changes through comments).</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Verifier</td>
                    <td className="p-3 align-top">Read the Organisation, team, metrics and all approvals; approve, reject or request changes at assigned stages; read and post comments. Cannot change Organisation settings or edit approvals.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Member</td>
                    <td className="p-3 align-top">Read the Organisation, team, metrics and all approvals; create, edit, upload to, submit and delete their own approvals; approve their own approval as a first step; read and post comments. Cannot change Organisation settings or the team.</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Organisation Admins can also set individual permissions and save custom access categories.
            </p>
            <p>
              <strong>Please note:</strong> by default every member can read all approvals, documents, comments and activity in the Organisation and the team list, including members’ email addresses. An Organisation Admin can change this. An Organisation may also allow a member to approve their own request at the first stage, and an administrator can reassign a Reviewer on an approval stage. These are Organisation choices and the Organisation is responsible for them.
            </p>
            <p>
              Organisation Admins are responsible for choosing suitable permissions, removing people who should no longer have access, and keeping the team list accurate.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">9. Approval workflow functionality</h2>
            <p>
              <strong>Categories and chains.</strong> Organisation Admins define approval categories, each with one or more sequential approval layers and a named approver for each layer. The same person cannot hold two layers in one chain. When a member creates an approval they choose a category, which sets up that chain.
            </p>
            <p>
              <strong>Drafting and submitting.</strong> An Owner can save a draft, edit it, upload supporting documents and requirements, and then submit it. Only the Owner (or a member the Organisation has given “edit any” permission) can change a request; Reviewers and other members see it read-only.
            </p>
            <p>
              <strong>Decisions.</strong> Only the Reviewer at the current stage can approve, reject or request changes. A change request returns the matter to the Owner, who can revise and resubmit. A rejection is final for that request. When every layer approves, the approval is locked and cannot be edited or deleted.
            </p>
            <p>
              <strong>Device authentication.</strong> Decisions require device-level authentication on the Reviewer’s phone (Face ID, fingerprint, pattern, PIN or passcode, as the phone supports). If you decide on the web, a verification request is pushed to your registered phone and the web page waits until you confirm there. See Section 13.
            </p>
            <p>
              <strong>Cancellation.</strong> Only the Owner can cancel an approval, other than a rejected one. A written reason is required to cancel an approved request. Cancellation marks the request cancelled and notifies linked Reviewers and commenters in the app and by push notification.
            </p>
            <p>
              <strong>Approvals whose owner has left.</strong> If an Owner deletes their Account, the approval stays in the Organisation. An Organisation Admin can take over its ownership so that it can still be managed or cancelled; the takeover is recorded in the activity history.
            </p>
            <p>
              <strong>Exporting.</strong> The Owner, a Reviewer of the approval and Organisation Admins can export an approval as one PDF containing the original document, any attachments, and a page listing each Reviewer’s name, role, comment and saved signature image. An exported PDF is a convenience copy. It is not a signed or certified document, and the verification in the Signatures panel does not extend to the exported file.
            </p>
            <p>
              <strong>What a workflow decision is.</strong> Magic Approvals provides workflow infrastructure. A decision recorded here is a workflow record. It does not by itself grant permission for an event, and it is not a substitute for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>permission your institution must separately give;</li>
              <li>statutory permission, licence or regulatory clearance (for example police, fire, municipal or university permission);</li>
              <li>physical signatures where your institution or the law requires them.</li>
            </ul>
            <p>
              An institution or authority is not bound by an approval recorded in the Services merely because it appears there. Institutions should confirm for themselves whether a digital approval satisfies their own rules.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">10. User responsibilities</h2>
            <p>
              All users must give accurate information, use the Services lawfully and respect Section 18.
            </p>
            <p>
              Organisation Admins are responsible for configuring workflows and permissions correctly, inviting only people who should have access, and responding to requests from their members about content in the Organisation.
            </p>
            <p>
              Owners and members are responsible for the accuracy and completeness of what they submit (event details, costs, attendance, requirements), for confirming that uploaded documents are genuine, and for checking extracted information before submitting (Section 12).
            </p>
            <p>
              Reviewers are responsible for reviewing what they are asked to decide, for deciding only at the stage assigned to them, for keeping their device secure, and for not allowing anyone else to authenticate on their device.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">11. Uploaded documents and content</h2>
            <p>
              <strong>Ownership.</strong> You (or your institution, as between you and it) keep ownership of your Content. We do not claim ownership of your documents because you upload them. As between a student member and an institution, this agreement does not decide who owns a document; that is for them.
            </p>
            <p>
              <strong>Licence to us.</strong> You give us a non-exclusive, royalty-free licence to host, store, process, display to authorised members, and transmit your Content, including to the service providers in Section 21, only to operate and provide the Services. That includes encrypting it, sending it to the AI service for extraction, generating hashes and signatures, delivering notifications, and keeping backups for the periods in our Policies. The licence ends when the Content is deleted, subject to backup and legal-retention periods described in the Privacy Policy.
            </p>
            <p>
              <strong>Permitted files.</strong> PDF, PNG and JPEG files up to 25 MB are accepted.
            </p>
            <p>
              <strong>Your responsibilities.</strong> You must have the right to upload your Content. Documents may include personal data of students, faculty, guests and vendors and may be confidential institutional information. Upload only what the approval needs, and get any permission you need from the people concerned or from your institution.
            </p>
            <p>
              <strong>Access.</strong> Content in an Approval Thread is visible to members of the Organisation according to their permissions (Section 8). Organisation Admins and Reviewers may therefore see your documents and comments. We do not review Content in advance, but may act on it under Sections 18 and 24.
            </p>
            <p>
              <strong>Storage.</strong> Documents are stored in private storage, not on a public content network, and are encrypted by default (Section 23). Profile pictures and Organisation logos are different: they are kept with an image-hosting provider and are reachable by their web address.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">12. AI-assisted document extraction</h2>
            <p>
              When you upload a PDF or image to an approval, or use the “autofill from document” step when creating one, the full file is sent to Google through its paid Gemini Developer API, with a fixed instruction, so that the service can suggest the event overview, venue, event type, proposed date, attendance, highlights, and logistical, financial and administrative requirements. The extracted fields are saved only where you have not already filled them in; we never overwrite what you typed. In the preview step the file is sent to Google before an approval exists and we do not keep the preview file.
            </p>
            <p>
              <strong>What this means.</strong> Google necessarily processes your document to produce the result. Google’s terms for paid services say that it does not use prompts, files or responses to improve its products, and that it processes them under its data processing terms; they also say that Google logs prompts and responses for a limited period to detect abuse and meet legal requirements, and that data may be processed or cached in any country where Google operates. We do not promise that Google keeps no copy and we have not obtained zero data retention. We do not use your Content to train our own models. Details are in Section 13 of the Privacy Policy.
            </p>
            <p>
              <strong>Accuracy.</strong> AI Extraction is automated assistance. It can be wrong, incomplete or misread a document. You remain responsible for checking and correcting every extracted field and requirement before you submit or rely on it. We do not warrant the accuracy of extracted information.
            </p>
            <p>
              <strong>Content you should not send.</strong> Do not use AI Extraction on documents you have no right to process or that hold sensitive personal information the approval does not need.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">13. Digital signatures and electronic records</h2>
            <p>
              <strong>What we do.</strong> When a Reviewer approves a request, our server creates a 3072-bit RSA-PSS cryptographic signature over a canonical record containing the approval reference, Organisation reference, document hash, document version, the Reviewer’s internal user identifier, the decision and a timestamp. Anyone with access to the thread can verify the signature in the Signatures panel. Verification shows whether the record has been changed since it was signed and that our system signed it for that Reviewer account. Rejections and change requests are recorded as decisions and comments but are not separately signed.
            </p>
            <p>
              <strong>What it is not.</strong> These signatures use keys held by our server. They are not certificate-based digital signatures issued by a Certifying Authority licensed in India, they do not use Aadhaar eSign or another technique listed in the Second Schedule to the Information Technology Act, 2000, and we do not represent them as government-issued, as licensed, or as legally certified electronic signatures. The Information Technology Act gives legal recognition to electronic records and to electronic signatures that meet its conditions, and the Bharatiya Sakshya Adhiniyam, 2023 sets how electronic records are proved in court. Whether a particular record is accepted by an institution, regulator or court is for them to decide.
            </p>
            <p>
              <strong>Four different things.</strong> Please keep these apart: (1) a workflow decision recorded in Magic Approvals; (2) your institution’s actual authorisation; (3) a legally recognised electronic or digital signature; and (4) our cryptographic verification record, which shows integrity of the record only. Magic Approvals provides (1) and (4).
            </p>
            <p>
              <strong>Device authentication.</strong> The phone’s operating system checks your biometric or passcode; we receive only a pass-or-fail result, never fingerprints, face data or your PIN. The method label is reported by the app. We do not promise it proves who held the phone.
            </p>
            <p>
              <strong>Records.</strong> We keep the activity history, decisions and signatures as part of the Approval Thread for as long as the thread exists, as described in Sections 26 to 28.
            </p>
            <p>
              <strong>Saved signature image.</strong> In settings you may upload an image of your handwritten signature (PNG, JPEG or WebP, up to 5 MB). It appears next to your recorded decisions and comments on exported PDFs. Upload only your own signature. We do not verify it, it is not a cryptographic signature, and it is not a legally recognised electronic signature. You can delete it at any time, and we delete it when you delete your Account.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">14. Notifications and communications</h2>
            <p>
              We send in-app notifications, transactional emails (account verification, password reset, “action required” and decision updates) and mobile push notifications (new invitations, approval changes and cancellations, new approvals, verification requests). We do not send marketing email.
            </p>
            <p>
              Push notifications are built from fixed templates and delivered through Expo, Firebase Cloud Messaging (Android) and Apple’s push service (iOS). These providers must process the notification content and your device token automatically to deliver it. You can turn off push notifications by category in Personal Settings or in your phone. In-app notifications and essential account emails continue while your Account is active. Notification text may show on your lock screen. We do not guarantee that a notification will be delivered on time, so please also check the app for pending work.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">15. Subscriptions and payments</h2>
            <p>
              Paid monthly subscriptions are offered on the web application in Indian rupees (INR) across our published plans — Free (₹0/month), Starter (₹499/month), Growth (₹1,499/month), and Institution (₹3,999/month) — with Razorpay as our payment gateway and Satyam Samal (individual operator) acting as the merchant of record. All displayed prices are <strong>exclusive of GST</strong>. Because Magic Approvals is currently operated as an unregistered individual business, GST tax invoicing is inapplicable as of now. Billing periods, resource limits, and automatic monthly renewal terms are displayed before you confirm payment on the Pricing and Checkout pages.
            </p>
            <p>For paid plans, the following terms apply:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Purchase and activation.</strong> Subscriptions belong to the purchasing User Account (covering all Organisations owned by that account) and activate when Razorpay confirms payment. A person who buys for an institution must have authority to do so (Section 6).</li>
              <li><strong>Pricing, taxes, and price changes.</strong> All prices are exclusive of GST, and GST tax invoicing is inapplicable as of now for this unregistered individual business. We will provide at least <strong>30 days’ advance notice</strong> in the app or by email before any price increase takes effect on future renewals.</li>
              <li><strong>Payment processing.</strong> Card, UPI AutoPay, and recurring payment details are entered directly on Razorpay’s hosted Checkout page and handled by Razorpay under its own terms. We never store full card numbers, CVVs, or UPI PINs. We keep payment reference records such as Razorpay IDs, status, plan, amount, and payment history (see the Privacy Policy).</li>
              <li><strong>Recurring billing.</strong> Subscriptions renew automatically each month only after the amount, frequency, and cancellation method are clearly disclosed and you provide explicit consent, subject to the Reserve Bank of India’s e-mandate framework.</li>
              <li><strong>Upgrades and downgrades.</strong> Mid-cycle upgrades take effect immediately upon activation of the new subscription; remaining credits or unused time from the previous billing cycle are deemed invalid and will not be refunded. We recommend making plan changes on your monthly billing cycle date to avoid loss. Downgrades between paid plans or to the Free plan take effect at the end of the current billing cycle.</li>
              <li><strong>Failed payments and grace period.</strong> If a renewal payment fails, we notify you and provide a <strong>5-day grace period</strong> before reverting your account to Free plan limits.</li>
              <li><strong>Expiry and ownership shifts.</strong> When a subscription ends (or after the 5-day grace period), your account returns to Free plan limits (1 Organisation owned, 10 members per Organisation, 3 workflows per Organisation, and 30 monthly approval requests per Organisation). Existing data, approvals, documents, signatures, and features remain accessible and readable; only creating new resources beyond Free plan limits is restricted. Account deletion automatically cancels any active paid subscription at cycle end. When Organisation ownership transfers to another Admin, the Organisation completes the previous owner’s last paid billing cycle with all privileges and then automatically shifts to the new owner’s active subscription tier (or reverts to Free tier limits if the new owner has no active paid plan).</li>
              <li><strong>Payment disputes.</strong> Write to us first at support@magicapprovals.in. Your rights with your bank or payment provider and under consumer law are not affected.</li>
            </ul>
            <p>
              The{' '}
              <Link to="/subscription-policy" className="text-[var(--brand)] hover:underline">
                Subscription Policy
              </Link>{' '}
              and the{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>{' '}
              apply to paid plans.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">16. Cancellation and refunds</h2>
            <p>
              You can cancel a paid subscription at any time from Billing Settings (and deleting your Account automatically cancels any active paid subscription at cycle end). Cancellation stops future renewals, and your paid tier remains active until the end of the current billing cycle. <strong>Currently, no refunds are processed for plan cancellations</strong>, and mid-cycle upgrade credits from the prior cycle are deemed invalid and non-refundable. Refund rules and billing dispute procedures are detailed in our separate{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              . Nothing in these Terms limits any refund, replacement or other right you have under the Consumer Protection Act, 2019, the Consumer Protection (E-Commerce) Rules, 2020, or other law, where they apply.
            </p>
            <p>
              Cancelling a subscription is different from cancelling an approval (Section 9) or deleting your Account (Section 26).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">17. Intellectual property</h2>
            <p>
              <strong>Our rights.</strong> The Magic Approvals name, logo, design, interface and the hosted Services belong to us, except for third-party material and your Content.
            </p>
            <p>
              <strong>Open-source code.</strong> The source code of Magic Approvals is published in a public repository under the MIT License. The MIT License governs that code. Nothing in these Terms restricts the rights the MIT License gives you in the code. The MIT License does not give you rights in the Magic Approvals name or logo, in the hosted Services we operate, or in anyone’s Content or personal data.
            </p>
            <p>
              <strong>Your licence to use the Services.</strong> We give you a personal, non-exclusive, non-transferable right to use the Services under these Terms.
            </p>
            <p>
              <strong>Limits on the hosted Services.</strong> Without our written permission you may not scrape or harvest data from the Services, use automated means to access them beyond normal use of the apps, resell or sublicense access, or try to get around security or access controls. You may not reverse engineer the hosted Services except as the MIT License or applicable law allows.
            </p>
            <p>
              <strong>Feedback.</strong> If you send us suggestions or feedback, we may use them without payment or obligation. This does not give us any right in your Content or personal data.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">18. Acceptable use</h2>
            <p>Use the Services only for genuine institutional approval work and in line with law. You agree to:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>submit accurate information and genuine documents;</li>
              <li>use your own Account and your own device for decisions;</li>
              <li>respect other people’s privacy and keep confidential what you see in an Organisation;</li>
              <li>upload content only that you have the right to share; and</li>
              <li>report bugs and security problems to us rather than exploiting them.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">19. Prohibited activities</h2>
            <p>You must not:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>forge, alter or falsify a document, request, comment, decision or signature, or give false information about an event, cost or authority;</li>
              <li>impersonate another person, institution or Reviewer, or create an Organisation in the name of an institution without authority;</li>
              <li>let anyone else authenticate on your device or approve in your name, or try to bypass device authentication;</li>
              <li>upload unlawful, infringing, defamatory or malicious content, or files that contain malware;</li>
              <li>gain or try to gain unauthorised access to Accounts, Organisations, documents, systems or data;</li>
              <li>probe, scan or test the Services’ security without our written permission, or overload or disrupt them;</li>
              <li>collect other users’ email addresses or personal data for any purpose outside the approval work;</li>
              <li>send documents to AI Extraction that you have no right to process; or</li>
              <li>use the Services if you are under 18, or help someone under 18 to do so.</li>
            </ul>
            <p>
              <strong>Content rules under the IT Rules.</strong> Do not upload a signature image that is not your own. As an intermediary we must also tell you not to host, display, upload, modify, publish, transmit, store, update or share any information that: belongs to another person and which you have no right to share; is obscene, pornographic, invasive of another person’s privacy, insulting or harassing, defamatory, racially or ethnically objectionable, or relates to or encourages money laundering or gambling; is harmful to a child; infringes a patent, trademark, copyright or other proprietary right; violates any law in force; deceives or misleads the recipient about its origin, or knowingly communicates patently false or misleading information that may reasonably be taken as fact; impersonates another person; threatens the unity, integrity, defence, security or sovereignty of India, friendly relations with other countries, or public order; or contains software viruses or other code designed to interrupt, destroy or limit the functionality of any computer resource.
            </p>
            <p>
              If these rules are broken, we have the right to suspend or end your access immediately, to remove or disable access to the non-compliant information, or both. Breaking them can also lead to penalties under the Information Technology Act, 2000 and other laws, and we may be required to report certain offences to the authorities.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">20. Privacy and personal data</h2>
            <p>
              Our{' '}
              <Link to="/privacy-policy" className="text-[var(--brand)] hover:underline">
                Privacy Policy
              </Link>{' '}
              explains how we collect and use personal data and is part of these Terms. In short: we collect account, organisation, approval, document and device information to run the Services; we send uploaded documents to Google for AI Extraction; we store data in Sydney, Australia, run our servers in Oregon, United States, and use other providers described in Section 21; we do not sell personal data or use it for advertising; and we ask for your date of birth to confirm you are 18 or over and keep it with your Account until you delete it.
            </p>
            <p>
              For your Account and the platform, we decide why and how personal data is processed. Within an Organisation, its Admins and members decide what Content is placed in a thread, and you are responsible for the personal data of other people that you include. If we receive a request about Content that belongs to an Organisation, we may refer the person to that Organisation’s admin. In a conflict about personal data, the Privacy Policy applies.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">21. Third-party services</h2>
            <p>
              We rely on these providers. Their own terms and privacy policies apply to what they do, and we cannot control them.
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold w-1/3">Provider</th>
                    <th className="p-3 font-semibold">Used for</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Google Gemini Developer API (paid)</td>
                    <td className="p-3 align-top">AI Extraction. Uploaded documents are sent to Google for processing</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Google sign-in (web)</td>
                    <td className="p-3 align-top">Optional sign-in with a Google account</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Amazon Web Services S3 (Sydney, Australia)</td>
                    <td className="p-3 align-top">Private document storage</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Supabase (Sydney, Australia)</td>
                    <td className="p-3 align-top">Database</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Render</td>
                    <td className="p-3 align-top">Backend hosting</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Vercel</td>
                    <td className="p-3 align-top">Web app hosting</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Redis Cloud</td>
                    <td className="p-3 align-top">Rate limiting and metrics caching</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Cloudinary</td>
                    <td className="p-3 align-top">Hosting of profile pictures and Organisation logos, which are reachable by web address</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Resend</td>
                    <td className="p-3 align-top">Transactional email</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Expo, Firebase Cloud Messaging and Apple’s push service</td>
                    <td className="p-3 align-top">Push notification delivery</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              These providers process data automatically to deliver their services, and some may keep logs under their own policies. We do not claim that they receive no information. The Privacy Policy lists the data each may receive and where it is processed. Razorpay is used for subscription payments (Section 15). Outages or changes at a provider can affect the Services.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">22. Service availability and maintenance</h2>
            <p>
              We work to keep the Services available, but we do not promise that they will be uninterrupted, error-free or always secure. They may be unavailable because of maintenance, updates, provider outages, network problems or events beyond our reasonable control. Where we plan maintenance that is likely to affect you for a significant time, we will try to give advance notice in the app or by email. We do not currently offer a formal service-level commitment (SLA) on any plan. Please do not rely on the Services as your only copy of important documents, and keep your own records of approvals you need.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">23. Security limitations</h2>
            <p>
              We use the following measures, described in more detail in the Privacy Policy: Argon2id password hashing; hashed single-use email and reset tokens; 15-minute access tokens and rotating refresh tokens; HttpOnly cookies on the web and secure token storage on mobile (iOS Keychain and Android Keystore); private document storage with default AES-256-GCM and RSA-OAEP encryption; role and permission checks; RSA-PSS signatures on approvals; device authentication for decisions; and rate limiting on sign-in and reset requests.
            </p>
            <p>
              No system is completely secure. We cannot promise that the Services cannot be attacked, breached or disrupted, or that data cannot be lost. Documents are decrypted by our servers when authorised members open them or when they are sent for AI Extraction; this is not end-to-end encryption. You are responsible for using a strong, unique password, securing your devices, and telling us promptly about suspected compromise. If a security incident affects your personal data, we will act as the law requires, as the Privacy Policy explains.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">24. Account suspension</h2>
            <p>
              We may suspend an Account, an Organisation or access to a feature if we reasonably believe that it is needed to stop a breach of these Terms or of law, protect the security or integrity of the Services or other users, comply with a lawful order, or investigate a complaint (for example a forged document, impersonation of an institution, or misuse of a Reviewer’s identity). Where the IT Rules require, we may also act at once to remove or disable access to non-compliant information. Where it is reasonably possible and safe, we will tell you the reason and give you a chance to respond, and we will lift the suspension when the reason no longer applies. Suspension is carried out by us manually. To challenge a suspension, write to support@magicapprovals.in.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">25. Account termination</h2>
            <p>
              <strong>By you.</strong> You may stop using the Services and delete your Account at any time (Section 26).
            </p>
            <p>
              <strong>By us.</strong> We may close an Account for serious or repeated breach of these Terms, for unlawful use, where an Account belongs to a person under 18, or where the law requires. We will give notice and a chance to respond where reasonably possible, except where that would be unsafe or unlawful.
            </p>
            <p>
              <strong>If we stop the Services.</strong> If we decide to end the Services, we will give reasonable advance notice, a reasonable chance to retrieve what you need, and, if you have prepaid for a period that we cannot provide, a refund of the unused part as the Refund and Cancellation Policy provides.
            </p>
            <p>
              Sections that by their nature should continue (including intellectual property, disclaimers, liability, dispute resolution and the retention provisions) survive termination.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">26. Account deletion</h2>
            <p>This Section matches Section 25 of the Privacy Policy.</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>How.</strong> Choose delete account in settings and confirm with your password. If you signed up with Google, set a password first. If you are the only admin of an Organisation you must first appoint another admin.</li>
              <li><strong>Deletion is final.</strong> Once you confirm, your Account is deactivated at once and you cannot sign in or restore it. To use the Services again you must register again.</li>
              <li><strong>What is removed from active systems.</strong> Your name, email address, department, picture, password hash, date of birth and preferences are removed from your account record (the empty record stays so that signatures remain verifiable). Your sign-in tokens, push tokens, notifications, invitations to your email address, email records for your address, saved signature image, profile picture and memberships are deleted, and your sessions are revoked. Your name is replaced with “Deleted user” in Organisation records.</li>
              <li><strong>What stays.</strong> Approvals, documents, comments, requirements, workflow steps, decisions, activity history and digital signatures you created or took part in stay in the Organisation’s thread as the Organisation’s record until the Organisation or that approval is deleted by its users. Signature records identify you only by an internal identifier. An Organisation Admin can take over approvals you owned.</li>
              <li><strong>Legal copy for 180 days.</strong> We keep a restricted copy of your email address, name and department for 180 days only, to respond to lawful orders or requests of government authorities and because the IT Rules require an intermediary to keep user registration information for 180 days after an account is cancelled. It is destroyed automatically afterwards unless a lawful order or legal proceeding requires us to keep it longer.</li>
              <li><strong>Backups.</strong> Copies in backups remain until they expire (Section 28).</li>
            </ul>
            <p>
              Before deleting your Account you can delete non-approved approvals you own. Approved approvals are locked.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">27. Organisation deletion</h2>
            <p>
              An Organisation Admin with the Organisation-delete permission can delete an Organisation permanently after a confirmation prompt. Deletion removes the Organisation, its members, invitations, categories, approvals, documents, comments, requirements, activity history and signatures from our active systems immediately, and we ask the document store to delete the stored files. If a file deletion request fails, it is not retried or reported. Members are not individually notified by the deletion routine, so please tell your team first.
            </p>
            <p>
              The following can remain: an audit entry recording the deletion (Organisation name, short code, who deleted it and when); the Organisation logo copy held by our image host; and copies held in backups for up to 180 days (Section 28). Backup copies are removed when they expire or are rotated; we do not remove them on demand. After deletion we cannot restore an Organisation from the app. Subscription and payment records belong to the account owner (not the deleted Organisation) and are retained as required for billing history, accounting, and applicable tax law.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">28. Data retention</h2>
            <p>
              The Privacy Policy (Section 24) and the Data Retention and Deletion Schedule give the full retention table. In summary:
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold">Item</th>
                    <th className="p-3 font-semibold">On account deletion</th>
                    <th className="p-3 font-semibold">On approval deletion</th>
                    <th className="p-3 font-semibold">On Organisation deletion</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Approval records</td>
                    <td className="p-3 align-top">Stay as Organisation record</td>
                    <td className="p-3 align-top">Deleted</td>
                    <td className="p-3 align-top">Deleted</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Supporting documents</td>
                    <td className="p-3 align-top">Stay</td>
                    <td className="p-3 align-top">Deleted; stored file removal is best-effort</td>
                    <td className="p-3 align-top">Deleted; stored file removal is best-effort</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Comments</td>
                    <td className="p-3 align-top">Stay; author shown as “Deleted user”</td>
                    <td className="p-3 align-top">Deleted</td>
                    <td className="p-3 align-top">Deleted</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Digital signatures</td>
                    <td className="p-3 align-top">Stay; internal identifier only</td>
                    <td className="p-3 align-top">Deleted</td>
                    <td className="p-3 align-top">Deleted</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Activity timeline</td>
                    <td className="p-3 align-top">Stays; names replaced</td>
                    <td className="p-3 align-top">Deleted</td>
                    <td className="p-3 align-top">Deleted</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Team memberships</td>
                    <td className="p-3 align-top">Removed</td>
                    <td className="p-3 align-top">Not applicable</td>
                    <td className="p-3 align-top">Deleted</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Notifications</td>
                    <td className="p-3 align-top">Removed</td>
                    <td className="p-3 align-top">Not applicable</td>
                    <td className="p-3 align-top">Deleted</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Subscription and payment records</td>
                    <td className="p-3 align-top">Retained in anonymised form as required for accounting and tax compliance</td>
                    <td className="p-3 align-top">Not applicable</td>
                    <td className="p-3 align-top">Retained on the account owner’s billing record as required for accounting and tax compliance</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              Backups are kept for up to 180 days, and deleted data can remain in a backup until it expires. A restricted legal copy of deleted-account data (email address, name and department) is kept for 180 days. We do not set other fixed retention periods, and we may keep data longer where the law requires or while a claim or investigation is pending.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">29. Disclaimer of warranties</h2>
            <p>
              To the extent permitted by law, the Services are provided “as is” and “as available”. We do not warrant that the Services will meet your particular needs or be uninterrupted or error-free; that AI-extracted information will be accurate; that any institution, authority or court will accept an approval or signature recorded in the Services; or that third-party services will be available. We do not guarantee that an event will be approved or allowed to happen. Nothing in this Section excludes any right you have as a consumer that cannot lawfully be excluded, or any warranty implied by law that cannot be excluded.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">30. Limitation of liability</h2>
            <p>To the extent permitted by law:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>we are not liable for indirect or consequential loss, or for loss of profit, goodwill or data that was not reasonably foreseeable;</li>
              <li>we are not liable for loss caused by your breach of these Terms, by Content you or your Organisation submitted, by decisions made by your Organisation or institution, or by events outside our reasonable control; and</li>
              <li>our total liability to you for claims arising from the Services in any 12 months is limited to the amount you paid us for the Services in the 12 months before the claim, or, if you have paid nothing, to ₹1,000 (Indian Rupees One Thousand).</li>
            </ul>
            <p>
              Nothing in these Terms limits or excludes our liability for fraud or fraudulent misrepresentation, wilful misconduct, death or personal injury, or any liability that cannot be limited or excluded under Indian law, including your rights under the Consumer Protection Act, 2019 and data-protection law.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">31. Indemnification</h2>
            <p>
              To the extent permitted by law, you agree to compensate us for losses and reasonable costs from a third-party claim to the extent the claim arises from Content you submitted that you had no right to submit, or from your unlawful use of the Services or breach of Section 19. This does not apply to a claim caused by our own breach, negligence or wilful default, and does not limit any statutory right of a consumer.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">32. Changes to the Services</h2>
            <p>
              We may add, change or remove features. We will give reasonable notice of a change that materially reduces what you use, and where you have prepaid, we will deal with the change as the Refund and Cancellation Policy provides. Features described in these Terms as planned (for example paid subscriptions) are not active until we say so.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">33. Changes to these Terms</h2>
            <p>
              We may update these Terms and the Policies as the Services or the law change, including when more DPDP Act provisions commence. We will change the “Last updated” date and give reasonable advance notice of material changes in the app or by email, where practicable. If you do not agree to a change, you may stop using the Services and delete your Account before it takes effect. Continued use after it takes effect means you accept it, except where the law requires fresh consent.
            </p>
            <p>
              At least once every three months we will also remind you, in the app or by email, of these Terms and the Privacy Policy and that, if you break them, we may suspend or end your access immediately, remove non-compliant content, or both; that breaking the rules can lead to penalties under the Information Technology Act, 2000 and other laws; and that we may have to report certain offences to the authorities.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">34. Dispute resolution</h2>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li><strong>Tell us first.</strong> Write to us as set out in Section 37. We will try to resolve it in good faith.</li>
              <li><strong>Negotiation.</strong> If we cannot resolve it within 30 days, either of us may propose mediation by a mediator both agree on, which is voluntary.</li>
              <li><strong>Your legal rights remain.</strong> These steps do not stop you going to a court, a Consumer Commission or any other forum that Indian law gives you, and do not require you to use arbitration. We do not impose mandatory arbitration on individual users.</li>
            </ol>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">35. Governing law</h2>
            <p>
              These Terms are governed by the laws of India, including the Indian Contract Act, 1872 and the Information Technology Act, 2000.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">36. Jurisdiction</h2>
            <p>
              Subject to any right you have under law to bring a claim in another forum (for example, a consumer may file a complaint where the consumer resides or works, as the Consumer Protection Act, 2019 allows), and to the extent more than one court has jurisdiction, the courts at Rourkela, Odisha, India have jurisdiction over disputes about these Terms. Nothing here excludes a statutory forum or consumer remedy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">37. Grievance redressal</h2>
            <p><strong>Grievance contact person:</strong> Satyam Samal</p>
            <p><strong>Email:</strong> support@magicapprovals.in | <strong>Alternative email:</strong> satyamsamal2006@gmail.com</p>
            <p><strong>Address for legal notices and correspondence:</strong> B-46, Sector-20, Rourkela – 769005, Odisha, India</p>
            <p>
              Write to us with your name, registered email and a description of your complaint. Satyam Samal is the Grievance Officer for the purposes of the IT Rules. We will acknowledge your complaint within 24 hours and resolve it within 7 days, as the IT Rules, as amended in 2026, require of an intermediary. Complaints about unlawful content, and orders of a court or the government, are handled within the shorter periods the IT Rules set. This is the same process as in Section 30 of the Privacy Policy. We have not appointed a Data Protection Officer.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">38. Contact information</h2>
            <p>
              Magic Approvals — Satyam Samal, B-46, Sector-20, Rourkela – 769005, Odisha, India (address for legal notices and correspondence; not a registered office). Email: support@magicapprovals.in | satyamsamal2006@gmail.com.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">39. Severability and general terms</h2>
            <p>
              If any part of these Terms is found invalid or unenforceable, the rest continues, and the invalid part is replaced by a valid term closest to our intention. Our not enforcing a right is not a waiver of it. You may not transfer your rights under these Terms without our consent; we may transfer ours with notice to you if the Services are transferred and your rights are not reduced. We are not liable for failure or delay caused by events beyond our reasonable control. We may give you notices in the app, by email, or at the contact details you gave us; you may give notices to us at the addresses in Section 2.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">40. Entire agreement</h2>
            <p>
              These Terms, together with the{' '}
              <Link to="/privacy-policy" className="text-[var(--brand)] hover:underline">
                Privacy Policy
              </Link>
              ,{' '}
              <Link to="/subscription-policy" className="text-[var(--brand)] hover:underline">
                Subscription Policy
              </Link>
              ,{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>{' '}
              and Data Retention and Deletion Schedule, are the entire agreement between you and us about the Services and replace earlier understandings about them. If the Policies conflict with these Terms on personal data, the Privacy Policy prevails; on payments and refunds, the Subscription Policy and the Refund and Cancellation Policy prevail.
            </p>
          </section>

          <footer className="border-t border-[var(--line)] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--ink-secondary)]">
            <Link to="/" className="hover:text-[var(--ink)] hover:underline">
              ← Back to Home
            </Link>
            <Link to="/privacy-policy" className="font-medium text-[var(--brand)] hover:underline">
              Read Privacy Policy →
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}
