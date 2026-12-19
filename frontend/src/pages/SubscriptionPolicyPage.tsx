import { Link } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';

export function SubscriptionPolicyPage() {
  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      <header className="liquid-glass sticky top-0 z-30 border-b border-[var(--line)]">
        <div className="mx-auto flex h-16 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/pricing"
              className="h-9 inline-flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              Pricing
            </Link>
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
              Magic Approvals — Subscription Policy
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
              This Subscription Policy governs all free and paid subscription plans, recurring billing arrangements, usage limits, plan changes, payment failures, cancellations, and expiration terms for <strong>Magic Approvals</strong> across the website (magicapprovals.in), web application, and Android and iOS applications (together, the “Services”).
            </p>
            <p>
              Magic Approvals is an <strong>individually operated software platform</strong> provided directly by <strong>Satyam Samal</strong> (“we”, “us”). It is not a registered company, private limited company, LLP, or partnership. Satyam Samal acts as the direct seller and merchant of record for subscriptions sold through the web application.
            </p>
            <p>
              This Subscription Policy forms part of and should be read together with our{' '}
              <Link to="/terms-of-service" className="text-[var(--brand)] hover:underline">
                Terms of Service
              </Link>
              ,{' '}
              <Link to="/privacy-policy" className="text-[var(--brand)] hover:underline">
                Privacy Policy
              </Link>
              , our separate{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              , and our Data Retention and Deletion Schedule. Refunds, reversals, and billing dispute remedies are governed by the separate{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              , not duplicated here. Currently, no refunds are processed for plan cancellations.
            </p>
            <p>
              This Policy applies whenever you hold a Magic Approvals account, own an Organisation, or initiate, hold, modify, or cancel a subscription. Live Mode paid purchases are enabled only when explicitly activated by the operator; prior to Live Mode activation, paid checkouts operate solely in Razorpay Test Mode for verification.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">2. Subscription Eligibility and Account-Level Ownership</h2>
            <p>
              <strong>Age and legal capacity.</strong> Consistent with Section 4 of our Terms of Service and the Indian Contract Act, 1872, you must be at least 18 years old and legally able to enter a binding contract to purchase a subscription.
            </p>
            <p>
              <strong>Account-level ownership (not per-organisation).</strong> Subscriptions belong to an individual <strong>User Account</strong>, not to an Organisation. Every Organisation created by a User Account (identified by <code>Organization.created_by</code>) shares that owner account’s subscription tier and entitlements. One paid subscription held by an Organisation owner covers all active members of the Organisations owned by that account—individual members do not need separate subscriptions to participate in those Organisations.
            </p>
            <p>
              <strong>Independent subscriptions.</strong> Any registered user may independently purchase a subscription for Organisations that they personally own and create.
            </p>
            <p>
              <strong>Institutional authorisation.</strong> You do not have to be an Organisation Admin of another user’s workspace to subscribe for your own account; however, if you purchase a subscription on behalf of a college, club, department, or other institution, you confirm that you have proper internal authority to incur the expense and agree to recurring charges on its behalf.
            </p>
            <p>
              <strong>Accurate billing information.</strong> You must keep your account name and registered email address accurate and up to date, as purchase notices, invoices (where issued), and renewal/failure notifications are linked to your account.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">3. Subscription Plans and Usage Limits</h2>
            <p>
              All subscription plans are billed monthly in Indian Rupees (INR). Only <strong>four resource quantities</strong> are limited by subscription tier: (1) total Organisations owned by a user account, (2) team members per Organisation (counting both active members and pending invitations), (3) approval workflows (categories) per Organisation, and (4) monthly approval requests submitted per Organisation, reset on the 1st of each calendar month in Indian Standard Time (IST / <code>Asia/Kolkata</code>).
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold">Plan Name</th>
                    <th className="p-3 font-semibold">Price (INR / Month)</th>
                    <th className="p-3 font-semibold">Organisations Owned</th>
                    <th className="p-3 font-semibold">Team Members / Org*</th>
                    <th className="p-3 font-semibold">Workflows / Org</th>
                    <th className="p-3 font-semibold">Monthly Approvals / Org (IST)**</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Free</td>
                    <td className="p-3 align-top">₹0</td>
                    <td className="p-3 align-top">1</td>
                    <td className="p-3 align-top">10</td>
                    <td className="p-3 align-top">3</td>
                    <td className="p-3 align-top">30</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Starter</td>
                    <td className="p-3 align-top">₹499</td>
                    <td className="p-3 align-top">1</td>
                    <td className="p-3 align-top">25</td>
                    <td className="p-3 align-top">10</td>
                    <td className="p-3 align-top">150</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Growth</td>
                    <td className="p-3 align-top">₹1,499</td>
                    <td className="p-3 align-top">3</td>
                    <td className="p-3 align-top">75</td>
                    <td className="p-3 align-top">30</td>
                    <td className="p-3 align-top">750</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Institution</td>
                    <td className="p-3 align-top">₹3,999</td>
                    <td className="p-3 align-top">10</td>
                    <td className="p-3 align-top">200</td>
                    <td className="p-3 align-top">Unlimited</td>
                    <td className="p-3 align-top">3,000</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p className="text-xs text-[var(--ink-secondary)]">
              * Active members plus pending invitations count toward the team member limit. ** Saving drafts and resubmitting after a change request do <strong>not</strong> consume your monthly approval request allowance; only initial submission/publishing counts.
            </p>
            <p>
              <strong>No other feature paywalls or storage limits.</strong> Every platform feature—including approval creation, reviews, decisions, 3072-bit RSA-PSS cryptographic signatures, signature verification, document uploads and downloads (up to 25 MB per file platform-wide), AES-256-GCM encryption, Google Gemini AI document extraction, comments, activity timelines, notifications, push alerts, mobile biometric/PIN verification, metrics, custom access categories, calendar, PDF exports, and mobile app access—is available on <strong>all tiers</strong>, including Free. Magic Approvals does not impose subscription-based storage limits, AI usage limits, or signature limits.
            </p>
            <p>
              <strong>Billing intervals, trials, and discounts.</strong> Only monthly billing is currently offered. Annual plans, one-time payments, free trials, introductory offers, coupon codes, and promotional discounts are <strong>not currently implemented</strong>.
            </p>
            <p>
              <strong>Test Plan (non-commercial).</strong> A ₹5/month “Test Plan” exists exclusively inside Razorpay Test Mode (<code>RAZORPAY_MODE=test</code>) for integration verification. It is disabled in Live Mode and is not offered for commercial purchase.
            </p>
            <p>
              <strong>Platform availability.</strong> Subscriptions are purchased through the <strong>web application</strong> only. The Android and iOS apps display your current tier and usage and link to the web Pricing and Billing pages; neither Google Play Billing nor Apple App Store In-App Purchases is currently integrated.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">4. Pricing and Taxes</h2>
            <p>
              Subscription prices are displayed in Indian Rupees (INR) on the{' '}
              <Link to="/pricing" className="text-[var(--brand)] hover:underline">
                Pricing page
              </Link>{' '}
              and inside the checkout disclosure before payment is authorized.
            </p>
            <p>
              <strong>Tax status and invoicing.</strong> All displayed subscription prices are <strong>exclusive of GST</strong>. Magic Approvals is operated by Satyam Samal as an unregistered individual business; no GSTIN is registered or claimed, and GST tax invoicing is inapplicable as of now. Should GST registration become applicable in the future, applicable taxes and tax-invoice disclosures will be updated before charging tax.
            </p>
            <p>
              <strong>Price changes.</strong> We may change subscription prices for future billing cycles. We will provide at least <strong>30 days’ advance notice</strong> in the app or by email before any price change takes effect. Existing paid subscriptions retain their current plan price through the remainder of the already-paid billing cycle; any revised price will apply only to renewals after the 30-day notice period and in compliance with applicable Reserve Bank of India (RBI) e-mandate rules (which may require fresh authorization or mandate modification if the debit amount increases).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">5. Subscription Purchase and Activation</h2>
            <p>
              <strong>Payment gateway.</strong> Web subscriptions are processed through <strong>Razorpay</strong> (Razorpay Subscriptions and Standard Checkout). Supported recurring payment instruments depend on merchant eligibility and your issuing bank/UPI app and may include <strong>UPI AutoPay</strong>, recurring <strong>credit cards</strong>, and recurring <strong>debit cards</strong>.
            </p>
            <p>
              <strong>Checkout and consent.</strong> Before Razorpay Checkout opens, the web application displays the plan amount, monthly frequency, automatic renewal terms, and cancellation method, and requires you to tick an explicit consent checkbox agreeing to recurring monthly billing.
            </p>
            <p>
              <strong>Activation and verification.</strong> When you complete authorization in Razorpay Checkout, your browser submits the Razorpay payment ID, subscription ID, and signature to our backend (<code>POST /api/v1/subscriptions/verify</code>). Our server verifies the HMAC-SHA256 signature and queries Razorpay directly for authoritative subscription status. Your paid tier becomes active only when Razorpay confirms the subscription status as <code>active</code> (via verification or via Razorpay’s signed <code>subscription.activated</code> / <code>subscription.charged</code> webhook).
            </p>
            <p>
              <strong>Pending or failed initial payment.</strong> Dismissing the checkout window does not necessarily mean failure—the web client re-queries your authoritative backend subscription status on close. If authorization remains pending or fails, your account stays on its prior entitled tier (such as Free) until payment is confirmed.
            </p>
            <p>
              <strong>Payment receipts and invoicing.</strong> Payment records and any payment reference or receipt URL issued by Razorpay are stored and displayed in Billing Settings. Because Magic Approvals is currently operated as an unregistered individual business, GST tax invoicing is inapplicable as of now.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">6. Subscription Duration, Automatic Renewal, and RBI Mandate Rules</h2>
            <p>
              <strong>Start date and billing period.</strong> A paid subscription starts when activated and runs on a recurring monthly billing cycle, tracked using Razorpay’s <code>current_period_start</code>, <code>current_period_end</code>, and <code>next_billing_at</code> timestamps.
            </p>
            <p>
              <strong>Automatic renewal.</strong> Paid subscriptions are created as recurring monthly Razorpay subscriptions (configured for up to 120 monthly cycles). Unless you cancel, your subscription renews automatically each month using your authorized e-mandate. Manual one-off monthly renewal invoices are not currently implemented.
            </p>
            <p>
              <strong>Applicable RBI framework.</strong> Recurring card, PPI, and UPI AutoPay mandates in India are governed by the Reserve Bank of India’s consolidated <strong>Digital Payments – E-mandate Framework, 2026</strong> and <strong>Authentication Mechanisms for Digital Payment Transactions Directions, 2025</strong>. Under this framework:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Initial mandate setup and the first transaction require Additional Factor of Authentication (AFA, such as OTP or UPI PIN).</li>
              <li>Subsequent recurring debits up to <strong>₹15,000 per transaction</strong> may execute without per-cycle AFA (all current Magic Approvals monthly tiers are below ₹15,000).</li>
              <li>Your issuing bank/PSP must send a <strong>pre-transaction notification at least 24 hours before</strong> each auto-debit, detailing the merchant, amount, date, and a free mechanism to opt out, modify, or cancel the mandate, followed by a post-transaction confirmation after debit.</li>
              <li>You may also revoke or cancel your recurring e-mandate directly through your bank or UPI app at any time, free of charge.</li>
            </ul>
            <p>
              <strong>Notice on renewal reminders.</strong> In addition to mandatory bank/issuer pre-debit alerts, Magic Approvals sends in-app, email, and push notifications when Razorpay triggers lifecycle events (activation, charge succeeded, payment failed, halted, cancelled). Magic Approvals does not currently run a separate pre-renewal reminder email independent of your bank/Razorpay notifications.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">7. Upgrades and Downgrades</h2>
            <p>
              <strong>Upgrading (including Free → Paid or lower Paid → higher Paid).</strong> Upgrades are initiated from the Pricing page or Billing Settings and open a new Razorpay Checkout authorization. Once the new higher-tier subscription is verified and confirmed <code>active</code>, the upgraded limits apply immediately and any prior active paid subscription on your account is automatically cancelled immediately by the backend (<code>cancel_at_cycle_end=false</code>).
            </p>
            <p>
              <strong>No proration or credit on mid-cycle upgrades.</strong> In the case of mid-cycle upgrades, remaining time or credits from the previous billing cycle are deemed invalid and will not be refunded or credited toward the new plan. The full monthly price of the new plan is billed on the new subscription’s cycle. <strong>We strongly recommend performing plan changes on your monthly billing cycle date to avoid losing unused time from your prior cycle.</strong>
            </p>
            <p>
              <strong>Downgrading (Paid → lower Paid).</strong> Downgrades between paid plans are scheduled via Razorpay to take effect at the <strong>end of the current billing cycle</strong> (<code>schedule_change_at=&quot;cycle_end&quot;</code>). Your higher-tier limits remain available until the cycle ends; the lower tier and price apply from the next cycle onward.
            </p>
            <p>
              <strong>Downgrading to Free.</strong> Selecting the Free plan schedules your active paid subscription for cancellation at the end of the current billing cycle. Your paid limits continue until <code>current_period_end</code>, after which your account reverts to Free plan limits.
            </p>
            <p>
              <strong>Effect of lower limits after downgrade.</strong> Downgrading never deletes existing Organisations, members, workflows, approval requests, documents, or signatures. If your existing usage exceeds your new tier’s limits, existing records remain accessible and readable, and creating new items beyond the new limit is blocked until you either upgrade again or bring usage within the lower limit.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">8. Subscription Cancellation</h2>
            <p>
              <strong>How to cancel and who may cancel.</strong> Only the subscription’s owning user account may cancel its subscription via <strong>Billing Settings</strong> (<code>/settings/billing</code>) on the web application. You may also revoke the payment mandate directly with your bank or UPI app.
            </p>
            <p>
              <strong>Effective timing.</strong> By default, cancellation sets <code>cancel_at_cycle_end=true</code>: future automatic renewals stop immediately, and your paid entitlements continue through the end of your current paid billing period (<code>current_period_end</code>). You may request immediate cancellation via support or API option where applicable, which ends paid entitlements immediately upon Razorpay confirmation.
            </p>
            <p>
              <strong>Cancellation vs. refunds.</strong> Cancelling a subscription stops future billing—it does <strong>not</strong> trigger a refund. <strong>Currently, no refunds are processed for plan cancellations.</strong> Refund rules and any statutory consumer remedies are governed separately by the{' '}
              <Link to="/refund-policy" className="text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              .
            </p>
            <p>
              <strong>Pausing subscriptions.</strong> Self-service subscription pausing is <strong>not currently offered</strong> in the web or mobile interface. (If a subscription is paused or resumed externally inside Razorpay, our webhook handler reflects that status.)
            </p>
            <p>
              Cancelling a subscription is separate from cancelling an approval request (Terms of Service Section 9) or deleting your User Account (Terms of Service Section 26).
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">9. Failed Payments, Grace Period, and Access Restoration</h2>
            <p>
              <strong>Failed or pending renewal payments.</strong> When Razorpay notifies us of a <code>payment.failed</code>, <code>subscription.pending</code>, or <code>subscription.halted</code> event, our system updates your subscription status accordingly, records the failed payment attempt (when a payment ID is supplied), and notifies you in-app, via email queue, and via push notification.
            </p>
            <p>
              <strong>Retry arrangements.</strong> Automatic payment retry schedules for recurring mandates are managed by Razorpay and your issuing bank/UPI app according to RBI e-mandate rules. Magic Approvals does not run a custom card/UPI retry scheduler.
            </p>
            <p>
              <strong>Grace period.</strong> When a renewal payment enters <code>pending</code> or <code>halted</code> status, the backend grants a <strong>5-day grace period</strong> (<code>SUBSCRIPTION_GRACE_PERIOD_DAYS=5</code>) during which your paid tier limits remain active (<code>grace_until</code>).
            </p>
            <p>
              <strong>After the grace period expires.</strong> If payment is still unresolved when <code>grace_until</code> passes, your account’s effective entitlements automatically revert to the Free plan limits. Magic Approvals does not delete your account or institutional data due to a failed payment.
            </p>
            <p>
              <strong>Restoration.</strong> If a subsequent payment succeeds and Razorpay sends <code>subscription.charged</code> or <code>subscription.activated</code> (or if you start a new active subscription), your paid status is restored and <code>grace_until</code> is cleared automatically.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">10. Subscription Expiration and Data Access</h2>
            <p>
              When a paid subscription expires, completes its cycle, or ends after cancellation/grace expiry, your account automatically reverts to the <strong>Free plan</strong>. Specifically:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>You <strong>can still log in</strong> normally across web and mobile.</li>
              <li>All existing Organisations, approval threads, comments, activity timelines, digital signatures, and previously uploaded documents <strong>remain intact, accessible, and readable</strong>.</li>
              <li>All existing approval workflows continue to function, including reviewing, signing, and exporting existing approvals.</li>
              <li><strong>Only creation of new resources above Free limits is restricted</strong>: owning more than 1 Organisation, inviting/holding more than 10 members (including pending invitations) per Organisation, creating more than 3 workflows per Organisation, or submitting more than 30 new approval requests per Organisation in an IST calendar month.</li>
              <li>No existing approval records, documents, or signatures are deleted merely because a subscription expires.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">11. Subscription Transfers and Organisation Changes</h2>
            <p>
              <strong>No self-service transfers.</strong> Subscriptions are tied to the purchasing User Account and <strong>cannot be transferred</strong> to another user account or detached to a standalone Organisation.
            </p>
            <p>
              <strong>Organisation ownership and administrator changes.</strong> Adding, removing, or changing Admins or members does not transfer the subscription owner (<code>Organization.created_by</code>). When Organisation ownership shifts to another Admin (for example, upon account deletion of the previous owner under Terms of Service Section 26), the Organisation <strong>completes the previously selected plan’s last paid billing cycle with all privileges of that tier</strong>. At the end of that last paid billing cycle, the Organisation automatically reverts to the Free tier limits—unless the new owner has an active paid subscription, in which case the Organisation automatically shifts to the new owner’s active subscription tier privileges at the end of the previous owner’s last billing cycle.
            </p>
            <p>
              <strong>Organisation deletion.</strong> Deleting an Organisation does <strong>not</strong> automatically cancel your account-level paid subscription, because subscriptions belong to your User Account and may cover other Organisations you own. Your subscription and payment history remain on your account record. Cancel the subscription separately in Billing Settings if you no longer need it.
            </p>
            <p>
              <strong>Account deletion.</strong> Deleting your User Account <strong>automatically cancels any active paid subscription</strong> at the end of the current paid billing cycle so that no future recurring charges are billed. Any Organisation transferred to another Admin upon your account deletion completes that last paid billing cycle before shifting to the new owner’s tier or reverting to the Free tier as described above.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">12. Payment Security</h2>
            <p>
              Payment card numbers, CVVs, UPI PINs, bank credentials, and mandate authentication secrets are entered directly inside <strong>Razorpay’s hosted Checkout interface</strong> and processed by Razorpay under its own terms, security controls, and privacy policy.
            </p>
            <p>
              <strong>What Magic Approvals stores.</strong> Magic Approvals does <strong>not</strong> collect, receive, or store full card numbers, CVVs, or UPI PINs. Our database stores only subscription and transaction reference metadata: internal user ID, plan/tier ID, subscription status, billing cycle dates, Razorpay subscription ID, Razorpay payment ID, Razorpay invoice ID/URL (when provided), amount (in paise), currency (INR), payment method label (e.g., <code>upi</code>, <code>card</code>), and webhook event records (used for idempotent processing).
            </p>
            <p>
              <strong>Signature verification.</strong> Both checkout responses and Razorpay webhook deliveries are cryptographically verified using HMAC-SHA256 before updating subscription status. Magic Approvals does not claim independent PCI DSS certification of its own servers, as sensitive payment instrument entry is delegated to Razorpay.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">13. Subscription Communications and Notifications</h2>
            <p>
              For lifecycle events—checkout initiation, mandate authentication, activation, successful payment, payment failure/pending status, subscription halted, cancellation scheduled or completed, plan changes, pause/resume, and cycle completion—Magic Approvals creates:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>an <strong>in-app notification</strong> linked to <code>/settings/billing</code>;</li>
              <li>a <strong>transactional email</strong> queued via Resend to your registered email address; and</li>
              <li>a <strong>mobile push notification</strong> via Expo / FCM / APNs (delivered when the mobile app is backgrounded or closed). Note: subscription push notifications currently use the general <code>approval_changes</code> push preference category rather than a separate billing-only toggle.</li>
            </ul>
            <p>
              Refund-update notifications are not automated yet because refund processing is not automated in the backend. Delivery timing depends on email/push providers and your device settings, so please also check Billing Settings for authoritative status.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">14. Changes to Subscription Plans and This Policy</h2>
            <p>
              We may introduce new plans, retire plans, adjust resource limits, or update this Subscription Policy as the Services or Indian law evolve. We will update the “Last updated” date above and provide reasonable advance notice of material changes via the app or email.
            </p>
            <p>
              Changes that materially reduce paid plan benefits or increase prices will not retroactively take away the entitlements you have already paid for during your active billing cycle; they will apply only from a future renewal cycle after notice. If you do not agree to a material change, you may cancel before the next renewal.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">15. Refunds, Disputes, and Consumer Rights</h2>
            <p>
              Currently, <strong>no refunds are processed for plan cancellations</strong>. Refund terms, erroneous or duplicate charge handling, and related billing disputes are governed by our separate{' '}
              <Link to="/refund-policy" className="font-semibold text-[var(--brand)] hover:underline">
                Refund and Cancellation Policy
              </Link>
              . For any billing issue, please contact us first at <strong>support@magicapprovals.in</strong> so we can investigate promptly.
            </p>
            <p>
              Nothing in this Subscription Policy limits or excludes any statutory right or remedy available to you under the <strong>Consumer Protection Act, 2019</strong>, the <strong>Consumer Protection (E-Commerce) Rules, 2020</strong> (where applicable), the RBI E-mandate Framework, or any dispute/chargeback rights with your bank or payment provider.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">16. Contact and Grievance Information</h2>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium w-1/3">Operator / Grievance Officer</th>
                    <td className="p-3">Satyam Samal (individual operator)</td>
                  </tr>
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Primary Email</th>
                    <td className="p-3">support@magicapprovals.in</td>
                  </tr>
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Alternative Email</th>
                    <td className="p-3">satyamsamal2006@gmail.com</td>
                  </tr>
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium">Address for Legal Notices and Correspondence</th>
                    <td className="p-3">B-46, Sector-20, Rourkela – 769005, Odisha, India</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              The address above is our designated address for legal notices and correspondence and is <strong>not</strong> a registered office or company headquarters. Please include your registered email address, Organisation name (if applicable), and Razorpay payment or subscription ID when writing about a billing issue. Grievance acknowledgment and resolution follow the timelines set out in Section 37 of our Terms of Service and Section 30 of our Privacy Policy (acknowledgment within 24 hours; resolution within 7 days for intermediary complaints under the IT Rules).
            </p>
          </section>

          <footer className="border-t border-[var(--line)] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--ink-secondary)]">
            <Link to="/" className="hover:text-[var(--ink)] hover:underline">
              ← Back to Home
            </Link>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/terms-of-service" className="font-medium text-[var(--brand)] hover:underline">
                Terms of Service
              </Link>
              <Link to="/refund-policy" className="font-medium text-[var(--brand)] hover:underline">
                Refund Policy
              </Link>
              <Link to="/privacy-policy" className="font-medium text-[var(--brand)] hover:underline">
                Privacy Policy
              </Link>
              <Link to="/pricing" className="font-medium text-[var(--brand)] hover:underline">
                View Pricing →
              </Link>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
}
