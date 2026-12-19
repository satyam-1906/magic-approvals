import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ShieldCheck, X } from '@phosphor-icons/react';
import { api, ApiError } from '../../lib/api';
import type { SubscriptionPlan, UserSubscription } from '../../types/models';
import { InlineError } from '../ui/ErrorState';

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => {
      open: () => void;
      on: (event: string, cb: (resp: Record<string, unknown>) => void) => void;
    };
  }
}

export function RazorpayCheckoutModal({
  plan,
  onClose,
  onSuccess,
}: {
  plan: SubscriptionPlan | null;
  onClose: () => void;
  onSuccess: (updated: UserSubscription, message: string) => void;
}) {
  const [consented, setConsented] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState('');

  if (!plan) return null;

  const handleProceed = async () => {
    if (!consented) {
      setError('Please confirm your explicit consent for recurring monthly billing.');
      return;
    }
    setLoading(true);
    setError('');
    try {
      const checkout = await api.subscriptions.checkout(plan.tier_id);
      if (!window.Razorpay) {
        setError('Razorpay Checkout script is still loading. Please try again in a moment.');
        setLoading(false);
        return;
      }

      const rzp = new window.Razorpay({
        key: checkout.razorpay_key_id,
        subscription_id: checkout.razorpay_subscription_id,
        name: 'Magic Approvals',
        description: `${checkout.display_name} — ₹${plan.price_inr}/month`,
        prefill: {
          name: checkout.prefill_name,
          email: checkout.prefill_email,
        },
        theme: { color: '#3457D5' },
        handler: async (response: {
          razorpay_payment_id: string;
          razorpay_subscription_id: string;
          razorpay_signature: string;
        }) => {
          setVerifying(true);
          setError('');
          try {
            const updated = await api.subscriptions.verify({
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_subscription_id: response.razorpay_subscription_id,
              razorpay_signature: response.razorpay_signature,
            });
            onSuccess(
              updated,
              updated.status === 'active'
                ? `${plan.display_name} subscription activated!`
                : `Mandate verified. Current subscription status: ${updated.status}.`
            );
          } catch (err) {
            setError(
              err instanceof ApiError
                ? err.message
                : 'Payment verification failed. Please check Billing Settings.'
            );
          } finally {
            setVerifying(false);
            setLoading(false);
          }
        },
        modal: {
          ondismiss: async () => {
            // Do not assume dismissal means failure — always query authoritative backend state
            setLoading(false);
            try {
              const current = await api.subscriptions.getMe();
              if (current.tier_id === plan.tier_id && current.status === 'active') {
                onSuccess(current, `${plan.display_name} subscription is active.`);
              }
            } catch {
              // ignore
            }
          },
        },
      });

      rzp.on('payment.failed', (resp: Record<string, unknown>) => {
        const errObj = resp.error as { description?: string } | undefined;
        setError(errObj?.description || 'Payment authorization failed or was declined.');
        setLoading(false);
      });

      rzp.open();
    } catch (err) {
      setError(
        err instanceof ApiError ? err.message : 'Unable to initialize Razorpay Checkout.'
      );
      setLoading(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="text-base font-semibold">
              Subscribe to {plan.display_name}
            </h3>
            <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
              ₹{plan.price_inr.toLocaleString('en-IN')}/month · Recurring INR Subscription
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={loading || verifying}
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X size={16} />
          </button>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3.5 text-xs text-[var(--ink-secondary)] space-y-1.5">
          <div className="font-semibold text-[var(--ink)]">
            Recurring Mandate Disclosure
          </div>
          <p>
            • <strong>Amount & Frequency:</strong> ₹{plan.price_inr.toLocaleString('en-IN')} billed monthly via Razorpay.
          </p>
          <p>
            • <strong>Supported Methods:</strong> UPI AutoPay, Credit Card, or Debit Card (subject to bank/mandate eligibility).
          </p>
          <p>
            • <strong>Automatic Renewals & Cancellation:</strong> Your mandate authorizes automatic monthly debits until you cancel anytime in Billing Settings (paid access continues until the end of the current cycle).
          </p>
        </div>

        {error && <InlineError message={error} />}

        <label className="flex items-start gap-2.5 text-xs text-[var(--ink-secondary)] cursor-pointer select-none">
          <input
            type="checkbox"
            checked={consented}
            onChange={(e) => setConsented(e.target.checked)}
            className="mt-0.5 h-4 w-4 rounded border-[var(--line-strong)] accent-[var(--brand)]"
          />
          <span>
            I authorize Razorpay to set up a recurring monthly payment mandate of ₹
            {plan.price_inr.toLocaleString('en-IN')}/month for Magic Approvals and agree to automatic monthly renewals until cancelled, under our{' '}
            <Link
              to="/subscription-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--brand)] hover:underline"
            >
              Subscription Policy
            </Link>
            ,{' '}
            <Link
              to="/refund-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--brand)] hover:underline"
            >
              Refund &amp; Cancellation Policy
            </Link>
            ,{' '}
            <Link
              to="/terms-of-service"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--brand)] hover:underline"
            >
              Terms of Service
            </Link>
            , and{' '}
            <Link
              to="/privacy-policy"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-[var(--brand)] hover:underline"
            >
              Privacy Policy
            </Link>
            .
          </span>
        </label>

        <div className="flex items-center justify-end gap-2 pt-1">
          <button
            type="button"
            onClick={onClose}
            disabled={loading || verifying}
            className="h-9 rounded-xl border border-[var(--line)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleProceed}
            disabled={!consented || loading || verifying}
            className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)] disabled:opacity-55"
          >
            <ShieldCheck size={15} weight="bold" />
            <span>
              {verifying
                ? 'Verifying Mandate...'
                : loading
                  ? 'Opening Razorpay...'
                  : 'Proceed to Razorpay Checkout'}
            </span>
          </button>
        </div>
      </div>
    </div>
  );
}
