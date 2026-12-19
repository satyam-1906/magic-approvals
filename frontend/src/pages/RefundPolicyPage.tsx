import { Link } from 'react-router-dom';
import { BrandMark } from '../components/ui/BrandMark';

export function RefundPolicyPage() {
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
              Magic Approvals — Refund and Cancellation Policy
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
              This Refund and Cancellation Policy explains how paid subscriptions for <strong>Magic Approvals</strong> may be cancelled, how failed, duplicate, or erroneous payments are resolved, and when refunds may or may not be available.
            </p>
            <p>
              Magic Approvals is an <strong>individually operated software platform</strong> operated directly by <strong>Satyam Samal</strong> (“we”, “us”). It is not a registered company, private limited company, LLP, or partnership. Satyam Samal acts as the direct service provider and merchant of record for paid web subscriptions.
            </p>
            <p>
              This Policy forms part of and must be read together with our{' '}
              <Link to="/terms-of-service" className="text-[var(--brand)] hover:underline">
                Terms of Service
              </Link>
              ,{' '}
              <Link to="/subscription-policy" className="text-[var(--brand)] hover:underline">
                Subscription Policy
              </Link>
              ,{' '}
              <Link to="/privacy-policy" className="text-[var(--brand)] hover:underline">
                Privacy Policy
              </Link>
              , and Data Retention and Deletion Schedule.
            </p>
            <p>
              <strong>Transactions covered.</strong> This Policy applies solely to monthly recurring subscription payments made on the Magic Approvals web application in Indian Rupees (INR) via <strong>Razorpay</strong> (Starter ₹499/month, Growth ₹1,499/month, and Institution ₹3,999/month, exclusive of GST; plus verification transactions on the non-commercial ₹5 Test Plan strictly in Razorpay Test Mode). Magic Approvals does <strong>not</strong> currently offer one-time purchases, annual plans, free trials, promotional or coupon purchases, or in-app purchases through Google Play Billing or the Apple App Store.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">2. Definitions</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Subscription:</strong> A recurring monthly INR plan (Free, Starter, Growth, or Institution) linked to an individual Magic Approvals User Account that sets resource limits for Organisations owned by that account.</li>
              <li><strong>Subscriber:</strong> The registered User Account holder who purchases and owns a Subscription.</li>
              <li><strong>Organisation Administrator:</strong> A member of an Organisation whose permissions include managing Organisation settings, team, or workflows (note: an Organisation Administrator is not automatically the Subscriber unless they own the Organisation via <code>Organization.created_by</code>).</li>
              <li><strong>Billing Period:</strong> Each monthly cycle between <code>current_period_start</code> and <code>current_period_end</code> tracked by Razorpay.</li>
              <li><strong>Renewal:</strong> Automatic monthly billing under an authorized recurring e-mandate (UPI AutoPay or recurring credit/debit card) unless cancelled before the next billing date.</li>
              <li><strong>Cancellation:</strong> Stopping future automatic renewals of an active paid Subscription.</li>
              <li><strong>Refund:</strong> The return of a settled payment amount (in whole or, where applicable, in part) back to the original payment source through Razorpay.</li>
              <li><strong>Failed Transaction:</strong> A payment attempt that fails, declines, times out, or deducts funds from the user’s bank/card/UPI account without successfully settling or activating the Subscription.</li>
              <li><strong>Duplicate Transaction:</strong> Multiple settled deductions for the same Billing Period or the same Subscription charge caused by a payment or technical error.</li>
              <li><strong>Payment Gateway:</strong> Razorpay, which hosts checkout, processes recurring payment mandates, and issues settlements/refunds.</li>
              <li><strong>Merchant of Record:</strong> Satyam Samal (individual operator), the direct seller of Magic Approvals web subscriptions.</li>
              <li><strong>Refund Request:</strong> A written request submitted by a Subscriber to our support emails seeking review and refund of a specific transaction.</li>
              <li><strong>Subscription Expiration:</strong> The end of paid entitlements following cycle completion, cancellation period end, or expiration of the 5-day payment-failure grace period, reverting the account to Free tier limits.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">3. Cancellation of Subscription</h2>
            <p>
              <strong>Who can cancel.</strong> Because Subscriptions are owned at the individual User Account level, only the <strong>Subscriber</strong> (the owning User Account) can cancel their Subscription. Another Organisation Administrator or team member cannot cancel the Subscriber’s personal billing mandate.
            </p>
            <p>
              <strong>How to cancel.</strong> Self-service cancellation is available on the web application under <strong>Billing Settings</strong> (<code>/settings/billing</code>). You may also revoke your recurring UPI AutoPay or card e-mandate directly through your bank or UPI app at any time free of charge, in accordance with the Reserve Bank of India (RBI) E-mandate Framework. Deleting your User Account also automatically cancels any active paid Subscription at the end of the current paid Billing Period.
            </p>
            <p>
              <strong>Effect and timing of cancellation.</strong> By default, cancellation takes effect at the <strong>end of the current paid Billing Period</strong> (<code>cancel_at_cycle_end=true</code>). Future automatic renewals stop immediately, there is no cancellation charge, and your paid tier privileges continue uninterrupted until <code>current_period_end</code>.
            </p>
            <p>
              <strong>Reversing a cancellation.</strong> Self-service “undo cancellation” or “resume subscription” is <strong>not currently implemented</strong> in the application. Once cancelled, if you wish to continue on a paid plan after your paid cycle ends, you can start a new Subscription from the Pricing page.
            </p>
            <p>
              <strong>Cancellation is separate from refunds.</strong> Cancelling a Subscription stops future charges—it does <strong>not</strong> trigger a refund of the current Billing Period. <strong>Currently, no refunds are processed for plan cancellations.</strong>
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">4. General Refund Eligibility</h2>
            <p>
              While <strong>no refunds are currently processed for voluntary plan cancellations or mid-cycle changes</strong>, we recognize that payment errors, technical failures, and statutory consumer rights require fair, transparent handling. Nothing in this Policy overrides any non-waivable right under the Consumer Protection Act, 2019, the Consumer Protection (E-Commerce) Rules, 2020 (where applicable), the Indian Contract Act, 1872, or RBI payment regulations.
            </p>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <thead className="bg-[var(--surface-subtle)] border-b border-[var(--line)]">
                  <tr>
                    <th className="p-3 font-semibold w-1/3">Situation</th>
                    <th className="p-3 font-semibold w-1/4">General Eligibility</th>
                    <th className="p-3 font-semibold">How It Is Handled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <td className="p-3 align-top font-medium">Accidental duplicate payment</td>
                    <td className="p-3 align-top">Refund available upon verification</td>
                    <td className="p-3 align-top">Verified against Razorpay payment records; confirmed duplicate settled charges are refunded to the original payment source.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Payment deducted but Subscription not activated</td>
                    <td className="p-3 align-top">Activation or refund available upon verification</td>
                    <td className="p-3 align-top">We verify settlement with Razorpay. We either activate your paid Subscription promptly or refund the settled charge if activation fails.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Payment failure despite money debited (unsettled)</td>
                    <td className="p-3 align-top">Handled by bank / payment network auto-reversal</td>
                    <td className="p-3 align-top">Subject to RBI Turn Around Time (TAT) rules (auto-reversal by banks/UPI typically within T+1 day for UPI and T+5 days for cards). We assist with payment reference checks if needed.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Technical error causing incorrect charge or wrong subscription amount</td>
                    <td className="p-3 align-top">Refund (or excess-amount refund) available upon verification</td>
                    <td className="p-3 align-top">If our billing system or gateway overcharges compared to the published INR plan price, the erroneous charge or overcharged difference is refunded.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Unauthorized transaction</td>
                    <td className="p-3 align-top">Case-by-case investigation / bank &amp; Razorpay dispute</td>
                    <td className="p-3 align-top">Report immediately to both your bank/UPI provider and support@magicapprovals.in. We cooperate fully with bank/Razorpay fraud and chargeback investigations (Section 13).</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">User cancels during an active Billing Period</td>
                    <td className="p-3 align-top">Not refundable</td>
                    <td className="p-3 align-top">Currently no refunds are processed for plan cancellations; access continues until the end of the already-paid Billing Period.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">User changes their mind after purchasing</td>
                    <td className="p-3 align-top">Generally not refundable</td>
                    <td className="p-3 align-top">Paid resource limits become available immediately upon activation; cancel to stop future renewals.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Subscription purchased by mistake or incorrect plan selected</td>
                    <td className="p-3 align-top">Generally not refundable (case-by-case if unused and reported promptly)</td>
                    <td className="p-3 align-top">Mid-cycle upgrade credits are invalid and non-refundable. If you selected the wrong tier and have not used paid capacity, contact support promptly for a good-faith review.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Renewal charged after user intended to cancel</td>
                    <td className="p-3 align-top">Generally not refundable unless cancellation was submitted before renewal</td>
                    <td className="p-3 align-top">If our logs show a timely cancellation request failed due to a platform error before the debit, we will review and refund the erroneous renewal.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Material service unavailability or significant failure to provide paid limits</td>
                    <td className="p-3 align-top">Case-by-case assessment</td>
                    <td className="p-3 align-top">If a prolonged outage or verified defect prevents use of paid tier entitlements, contact support for a fair remedy, credit, or refund consistent with consumer law.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Organisation deletion after purchasing a Subscription</td>
                    <td className="p-3 align-top">Not refundable</td>
                    <td className="p-3 align-top">Subscriptions belong to your User Account and remain usable for other Organisations you own. Deleting an Organisation does not cancel your Subscription.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Account deletion after purchasing a Subscription</td>
                    <td className="p-3 align-top">Not refundable</td>
                    <td className="p-3 align-top">Account deletion automatically cancels your active Subscription at cycle end so no further renewals occur; already-paid periods are not refunded, and transferred Organisations complete that paid cycle.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">Account suspension or termination</td>
                    <td className="p-3 align-top">Case-by-case assessment</td>
                    <td className="p-3 align-top">No refund is generally provided if an account is terminated for serious breach of Terms (e.g., fraud, impersonation, underage account). If we permanently discontinue Magic Approvals, unused prepaid periods are handled fairly per Terms Section 25.</td>
                  </tr>
                  <tr>
                    <td className="p-3 align-top font-medium">App-store or third-party billing purchases</td>
                    <td className="p-3 align-top">Not applicable currently</td>
                    <td className="p-3 align-top">Google Play Billing and Apple App Store In-App Purchases are not integrated. If introduced in future, their official store refund processes will govern those purchases.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">5. Duplicate and Failed Transactions</h2>
            <p>
              <strong>Duplicate payments.</strong> Our backend deduplicates payment records by unique <code>razorpay_payment_id</code> and processes Razorpay webhooks idempotently by <code>razorpay_event_id</code>. However, if your bank or card statement shows multiple settled deductions for the same monthly Billing Period, email us with the payment IDs, dates, amounts, and bank/UPI reference numbers (RRN/UTR). Once verified in our Razorpay Dashboard, we initiate a refund of the confirmed duplicate settled charge back to the original payment source.
            </p>
            <p>
              <strong>Failed, pending, or unactivated transactions.</strong> Sometimes a checkout times out, a Razorpay webhook is delayed, or a bank debits funds while Razorpay marks the payment failed or pending:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Unsettled / failed debits:</strong> If Razorpay never captured the funds, your bank or UPI provider reverses the hold automatically under RBI’s Harmonisation of Turn Around Time (TAT) framework (typically within <strong>T+1 day</strong> for UPI and up to <strong>T+5 days</strong> for card e-commerce transactions).</li>
              <li><strong>Captured but unactivated (webhook or sync delay):</strong> If Razorpay captured the payment but your Subscription did not activate in Magic Approvals, email us with your Razorpay Payment ID or Subscription ID. We inspect Razorpay’s authoritative records and either sync/activate your Subscription immediately or, if activation is not possible, initiate a manual refund via Razorpay.</li>
              <li><strong>Declined or pending renewal:</strong> Failed renewals place your Subscription into <code>pending</code> or <code>halted</code> status with a <strong>5-day grace period</strong> so your team is not disrupted abruptly while Razorpay/your bank retries or you update payment details.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">6. Refund Request Procedure</h2>
            <p>
              Magic Approvals does not currently provide an automated self-service refund button in the web or mobile apps. All refund or billing-error requests must be submitted by email to:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Primary Email:</strong> support@magicapprovals.in</li>
              <li><strong>Alternative Email:</strong> satyamsamal2006@gmail.com</li>
            </ul>
            <p>Please use the subject line <strong>“Billing / Refund Request”</strong> and include:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Your registered Magic Approvals email address;</li>
              <li>Organisation name (if relevant);</li>
              <li>Subscription plan name;</li>
              <li>Transaction date and amount (INR);</li>
              <li>Razorpay Payment ID (e.g., <code>pay_...</code>), Subscription ID (<code>sub_...</code>), or bank UTR/RRN reference;</li>
              <li>A clear description of the issue and any non-sensitive supporting screenshot or receipt.</li>
            </ul>
            <p>
              <strong>Security reminder:</strong> Never send us your password, OTP, UPI PIN, CVV, or full debit/credit card number. We will never ask for them.
            </p>
            <p>
              We acknowledge receipt of billing complaints within <strong>24 hours</strong> (and always within the 48-hour period under the Consumer Protection (E-Commerce) Rules, 2020 where applicable) and send written updates by email until resolved.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">7. Refund Review and Decision Process</h2>
            <p>
              Each Refund Request is reviewed manually by the operator against: (a) our database subscription and payment logs (<code>user_subscriptions</code>, <code>subscription_payments</code>, <code>subscription_webhook_events</code>), (b) Razorpay’s authoritative payment and settlement records, and (c) the evidence you provide.
            </p>
            <p>
              If additional details are needed to verify a transaction, we will email you clearly explaining what is required. Once review is complete, we will send a written decision approving or declining the request along with clear reasons. We do not reject valid requests arbitrarily without explanation. If you disagree with a decision, you may reply to escalate the grievance under Section 16 or pursue statutory remedies with your bank, payment provider, or a Consumer Commission.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">8. Refund Processing Time</h2>
            <p>Refund timelines have two distinct stages:</p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Magic Approvals review and initiation:</strong> [REQUIRES CONFIRMATION: Operator target review and initiation window, e.g., within 3–5 working days of receiving complete verification details.] Because refunds are not automated inside the backend, approved refunds are initiated manually through the Razorpay Merchant Dashboard.</li>
              <li><strong>Razorpay and bank settlement time:</strong> Under Razorpay’s published standard refund timelines, once a normal refund is initiated in Razorpay, funds typically reflect in the customer’s original payment source within <strong>5–7 working days for UPI</strong> and <strong>5–10 working days for credit/debit cards</strong>, depending on your issuing bank or UPI network. Upon request, we can share the Razorpay Refund ID and ARN/RRN so you can trace the refund directly with your bank.</li>
              <li><strong>App-store refunds:</strong> Not applicable at present, as no Google Play or Apple App Store billing is integrated.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">9. Refund Method</h2>
            <p>
              All approved refunds are processed exclusively through <strong>Razorpay back to the original payment method</strong> (the original UPI account, credit card, or debit card used for the transaction). Magic Approvals does not issue refunds in cash or to an unrelated third-party bank account or wallet.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">10. Partial Refunds, Prorated Refunds, and Mid-Cycle Plan Changes</h2>
            <p>
              Magic Approvals does <strong>not</strong> support automatic prorated refunds, partial-month refunds, mid-cycle cancellation credits, or downgrade credits:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Mid-cycle upgrades:</strong> Upgrading immediately activates a new Razorpay subscription and cancels the prior subscription; any remaining time or credits from the previous billing cycle are deemed invalid and are <strong>not refunded</strong>. We recommend performing plan changes on your monthly billing cycle date to avoid losing unused time.</li>
              <li><strong>Downgrades and cancellations:</strong> Scheduled to take effect at the end of your current paid Billing Period so you receive full use of the period you already paid for.</li>
              <li><strong>Partial refunds in error cases:</strong> A partial refund may still be issued manually through Razorpay if a verified technical error resulted in an exact overcharge above the published plan price.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">11. Free Trials and Promotional Offers</h2>
            <p>
              Magic Approvals does <strong>not</strong> currently offer free trials, trial-to-paid conversions, coupon codes, or promotional discounts. Every new account begins on the permanent <strong>Free plan (₹0/month)</strong> with access to all platform features within Free resource limits, allowing you to evaluate the platform with no payment details required before choosing a paid tier.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">12. Consequences of Cancellation, Expiration, Refund, and Institutional Changes</h2>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Cancellation or Expiration:</strong> Your account reverts to Free tier resource limits at the end of the paid period (or after the 5-day grace period). You can still log in, and all existing Organisations, approval threads, uploaded documents, comments, activity timelines, and cryptographic signatures remain intact and readable. No institutional records are deleted due to cancellation or expiration.</li>
              <li><strong>Refund of a payment:</strong> If a verified payment is refunded (for example, on a failed activation or duplicate charge), the associated unpaid or erroneous paid entitlement is reverted to Free tier limits (or, for a duplicate payment, your legitimate single paid Subscription remains active). A refund does <strong>not</strong> delete your User Account or any Organisation’s approval records.</li>
              <li><strong>Institutional ownership, leaving Admins, and unauthorized purchases:</strong> Payment rights, Organisation administration, and institutional data ownership are separate. Paying for a Subscription does not make an individual the legal owner of an institution’s approval documents. If an individual purchases a Subscription claiming institutional authority without actual authorization, disputes regarding internal reimbursement are between that individual and the institution; the Subscriber may cancel future renewals in Billing Settings.</li>
              <li><strong>Account deletion &amp; Organisation ownership transfer:</strong> Deleting a Subscriber’s User Account automatically cancels their active paid Subscription at cycle end so no further renewals occur. Each Organisation transferred to another Admin completes the previous owner’s last paid Billing Period with all privileges, and then automatically shifts to the new owner’s active paid tier—or reverts to Free tier limits if the new owner has no active paid plan.</li>
              <li><strong>Organisation deletion:</strong> Permanently deletes that Organisation’s records per Terms Section 27, but does <strong>not</strong> cancel the Subscriber’s account-level Subscription or generate a refund.</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">13. Unauthorized Transactions and Payment Disputes</h2>
            <p>
              If you suspect an unauthorized charge on your card, bank account, or UPI handle, please immediately: (1) notify your issuing bank or UPI app to block or dispute the instrument, and (2) email <strong>support@magicapprovals.in</strong> with the transaction date, amount, and payment reference so we can investigate and secure any affected Magic Approvals account.
            </p>
            <p>
              Please note the distinction between:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li><strong>Refund Request to Magic Approvals:</strong> Handled directly by us via Razorpay for verified duplicate, failed-activation, or erroneous charges.</li>
              <li><strong>Bank / Card / UPI Dispute or Chargeback:</strong> Handled by your bank and card/UPI network through Razorpay’s formal dispute workflow.</li>
              <li><strong>Consumer Forum / RBI Ombudsman:</strong> Statutory forums available under the Consumer Protection Act, 2019 (including e-Daakhil / National Consumer Helpline) and the RBI Integrated Ombudsman Scheme.</li>
            </ul>
            <p>
              We will never penalize you for raising a good-faith payment dispute or exercising your rights with your bank, payment provider, or a statutory consumer forum.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">14. Non-Refundable Situations</h2>
            <p>
              Subject always to non-waivable consumer rights under Indian law and our obligation to refund verified duplicate, overcharged, or failed-activation charges, refunds are generally <strong>not</strong> available for:
            </p>
            <ul className="list-disc pl-5 space-y-1.5">
              <li>Voluntary plan cancellations during an active Billing Period (paid access continues through cycle end);</li>
              <li>Unused time or remaining credits from a prior cycle following a mid-cycle upgrade;</li>
              <li>Change of mind after a paid Subscription has been activated;</li>
              <li>Failure to cancel before a scheduled monthly renewal after receiving bank/issuer pre-debit notification (unless a verified platform bug prevented timely cancellation);</li>
              <li>Voluntary deletion of an Organisation or User Account during an active paid Billing Period;</li>
              <li>Account termination resulting from verified serious breach of our Terms of Service (such as fraud, forgery, impersonation, or misrepresentation of age under 18).</li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">15. Changes to This Policy</h2>
            <p>
              We may update this Refund and Cancellation Policy as our billing functionality, payment providers, or Indian laws change. We will update the “Last updated” date at the top and give reasonable advance notice of material changes via the app or email. Any change will apply prospectively and will not retroactively strip rights or refund entitlements that have already accrued for an earlier transaction.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg font-semibold">16. Grievance and Contact Information</h2>
            <div className="overflow-x-auto rounded-xl border border-[var(--line)]">
              <table className="w-full text-left text-xs sm:text-sm border-collapse">
                <tbody className="divide-y divide-[var(--line)]">
                  <tr>
                    <th className="bg-[var(--surface-subtle)] p-3 font-medium w-1/3">Grievance Contact Person / Operator</th>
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
              The address above is our designated address for legal notices and correspondence and is <strong>not</strong> a registered office. We do not publish a telephone number. Complaints are acknowledged within <strong>24 hours</strong> and resolved within <strong>7 days</strong> for intermediary grievances under the IT Rules (and well within the 1-month limit under the Consumer Protection (E-Commerce) Rules, 2020 where applicable). Disputes are governed by Indian law and the dispute-resolution and jurisdiction provisions in Sections 34–36 of our Terms of Service.
            </p>
          </section>

          <footer className="border-t border-[var(--line)] pt-6 flex flex-wrap items-center justify-between gap-4 text-xs text-[var(--ink-secondary)]">
            <Link to="/" className="hover:text-[var(--ink)] hover:underline">
              ← Back to Home
            </Link>
            <div className="flex flex-wrap items-center gap-4">
              <Link to="/subscription-policy" className="font-medium text-[var(--brand)] hover:underline">
                Subscription Policy
              </Link>
              <Link to="/terms-of-service" className="font-medium text-[var(--brand)] hover:underline">
                Terms of Service
              </Link>
              <Link to="/privacy-policy" className="font-medium text-[var(--brand)] hover:underline">
                Privacy Policy
              </Link>
            </div>
          </footer>
        </article>
      </main>
    </div>
  );
}
