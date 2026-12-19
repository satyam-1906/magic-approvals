import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowUpRight,
  CreditCard,
  Prohibit,
  Receipt,
} from '@phosphor-icons/react';
import { RazorpayCheckoutModal } from '../components/billing/RazorpayCheckoutModal';
import { BrandMark } from '../components/ui/BrandMark';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { api, ApiError } from '../lib/api';
import type {
  AccountUsage,
  SubscriptionInvoice,
  SubscriptionPayment,
  SubscriptionPlan,
  UserSubscription,
} from '../types/models';
function formatDate(val?: string | null): string {
  if (!val) return '—';
  return new Date(val).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

function UsageBar({ used, limit }: { used: number; limit?: number | null }) {
  if (limit === null || limit === undefined) {
    return (
      <div className="space-y-1">
        <div className="flex justify-between text-xs">
          <span className="tabular-nums font-medium">{used} used</span>
          <span className="font-semibold text-[var(--success)]">Unlimited</span>
        </div>
        <div className="h-1.5 w-full rounded-full bg-[var(--line)]">
          <div className="h-full w-1/4 rounded-full bg-[var(--success)]" />
        </div>
      </div>
    );
  }
  const pct = Math.min(100, Math.round((used / Math.max(1, limit)) * 100));
  const tone =
    pct >= 100
      ? 'bg-[var(--danger)]'
      : pct >= 80
        ? 'bg-[var(--warning)]'
        : 'bg-[var(--brand)]';
  return (
    <div className="space-y-1">
      <div className="flex justify-between text-xs">
        <span className="tabular-nums font-medium">
          {used} / {limit}
        </span>
        <span className="text-[var(--ink-muted)] tabular-nums">
          {Math.max(0, limit - used)} remaining
        </span>
      </div>
      <div className="h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]">
        <div className={`h-full rounded-full transition-all ${tone}`} style={{ width: `${pct}%` }} />
      </div>
    </div>
  );
}

export function BillingSettingsPage() {
  const [sub, setSub] = useState<UserSubscription | null>(null);
  const [usage, setUsage] = useState<AccountUsage | null>(null);
  const [payments, setPayments] = useState<SubscriptionPayment[]>([]);
  const [invoices, setInvoices] = useState<SubscriptionInvoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [banner, setBanner] = useState('');
  const [cancelling, setCancelling] = useState(false);
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);

  const loadBilling = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [subRes, usageRes, payRes, invRes] = await Promise.all([
        api.subscriptions.getMe(),
        api.subscriptions.getUsage(),
        api.subscriptions.listPayments(),
        api.subscriptions.listInvoices(),
      ]);
      setSub(subRes);
      setUsage(usageRes);
      setPayments(payRes);
      setInvoices(invRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load billing details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBilling();
  }, [loadBilling]);

  const handleCancelSubscription = async () => {
    setCancelling(true);
    setActionError('');
    try {
      const updated = await api.subscriptions.cancel(true);
      setSub(updated);
      setBanner(
        'Cancellation scheduled for the end of your current billing cycle. Your paid access remains active until then.'
      );
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Unable to cancel subscription.'
      );
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      <header className="liquid-glass sticky top-0 z-30 border-b border-[var(--line)]">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/org" aria-label="Back to Organization Hub">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            <Link
              to="/pricing"
              className="h-9 inline-flex items-center gap-1 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <span>Compare Plans</span>
              <ArrowUpRight size={13} />
            </Link>
            <Link
              to="/org"
              className="h-9 inline-flex items-center rounded-xl bg-[var(--brand)] px-3.5 text-xs font-medium text-white"
            >
              Workspaces
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl px-4 py-8 sm:px-6 space-y-6">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight">
            Billing & Subscription
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Manage your account subscription, Razorpay recurring mandate, usage limits, and payment history.
          </p>
        </div>

        {banner && (
          <div className="rounded-xl border border-[var(--success)]/30 bg-[var(--success-soft)] px-4 py-3 text-xs font-medium text-[var(--success)]">
            {banner}
          </div>
        )}
        {actionError && <InlineError message={actionError} />}

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadBilling} />
        ) : (
          <>
            {/* Current Subscription */}
            {sub && (
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div>
                    <div className="text-xs font-medium text-[var(--ink-muted)]">
                      Current Plan ({sub.razorpay_mode.toUpperCase()} Mode)
                    </div>
                    <div className="mt-1 flex items-center gap-2.5">
                      <h2 className="text-xl font-semibold">{sub.display_name}</h2>
                      <span className="rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-xs font-semibold capitalize text-[var(--brand)]">
                        {sub.status}
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[var(--ink-secondary)]">
                      ₹{sub.price_inr.toLocaleString('en-IN')}/{sub.billing_interval}
                      {sub.payment_method ? ` · Method: ${sub.payment_method.toUpperCase()}` : ''}
                      {sub.next_billing_at
                        ? ` · Next billing: ${formatDate(sub.next_billing_at)}`
                        : ''}
                      {sub.current_period_end && sub.cancel_at_cycle_end
                        ? ` · Access ends: ${formatDate(sub.current_period_end)}`
                        : ''}
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <Link
                      to="/pricing"
                      className="h-9 inline-flex items-center rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)]"
                    >
                      {sub.tier_id === 'free' ? 'Upgrade Plan' : 'Change Plan'}
                    </Link>
                    {sub.tier_id !== 'free' && !sub.cancel_at_cycle_end && (
                      <button
                        type="button"
                        disabled={cancelling}
                        onClick={handleCancelSubscription}
                        className="h-9 inline-flex items-center gap-1.5 rounded-xl border border-[var(--danger)] bg-[var(--danger-soft)] px-4 text-xs font-semibold text-[var(--danger)] hover:bg-[var(--danger)] hover:text-white disabled:opacity-60"
                      >
                        <Prohibit size={14} weight="bold" />
                        <span>{cancelling ? 'Cancelling...' : 'Cancel at Cycle End'}</span>
                      </button>
                    )}
                  </div>
                </div>

                {sub.grace_until && (
                  <div className="rounded-xl border border-[var(--warning)]/40 bg-[var(--warning-soft)] px-4 py-3 text-xs text-[var(--ink)]">
                    <strong>Payment attention required:</strong> Your subscription is in a grace period until{' '}
                    {formatDate(sub.grace_until)}. Please resolve payment or retry checkout to avoid falling back to Free.
                  </div>
                )}

                {sub.scheduled_tier_id && (
                  <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-3 text-xs text-[var(--ink-secondary)]">
                    Scheduled plan change to <strong className="capitalize">{sub.scheduled_tier_id}</strong> at the end of the current billing period.
                  </div>
                )}
              </section>
            )}

            {/* Account & Per-Org Usage */}
            {usage && (
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-5">
                <div>
                  <h2 className="text-base font-semibold">Subscription Usage</h2>
                  <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                    Organization ownership counts are account-wide; member, workflow, and IST monthly approval limits apply independently per organization.
                  </p>
                </div>

                <div className="rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4">
                  <div className="text-xs font-semibold mb-2">
                    Total Organizations Owned ({usage.display_name} Plan)
                  </div>
                  <UsageBar
                    used={usage.organizations_owned}
                    limit={usage.organizations_limit}
                  />
                </div>

                <div className="space-y-3">
                  {usage.organizations.map((org) => (
                    <div
                      key={org.organization_id}
                      className="rounded-xl border border-[var(--line)] p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="text-sm font-semibold">
                            {org.organization_name}{' '}
                            <span className="text-xs font-normal text-[var(--ink-muted)]">
                              ({org.short_code})
                            </span>
                          </div>
                          <div className="text-[11px] text-[var(--ink-secondary)]">
                            {org.is_owner ? 'Owned by your account' : 'Owned by another admin'} · Effective tier: {org.owner_tier_name}
                          </div>
                        </div>
                        <span className="text-[11px] text-[var(--ink-muted)]">
                          IST Period: {org.period_year}-{String(org.period_month).padStart(2, '0')}
                        </span>
                      </div>

                      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                        <div>
                          <div className="text-[11px] text-[var(--ink-secondary)] mb-1">
                            Team Members
                          </div>
                          <UsageBar used={org.members_used} limit={org.members_limit} />
                        </div>
                        <div>
                          <div className="text-[11px] text-[var(--ink-secondary)] mb-1">
                            Workflows
                          </div>
                          <UsageBar used={org.workflows_used} limit={org.workflows_limit} />
                        </div>
                        <div>
                          <div className="text-[11px] text-[var(--ink-secondary)] mb-1">
                            Monthly Approvals
                          </div>
                          <UsageBar
                            used={org.monthly_approvals_used}
                            limit={org.monthly_approvals_limit}
                          />
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}

            {/* Payment History & Invoices */}
            <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
              <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
                <div className="flex items-center gap-2">
                  <CreditCard size={18} className="text-[var(--brand)]" />
                  <h2 className="text-base font-semibold">Payment History</h2>
                </div>
                {payments.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">No payments recorded yet.</p>
                ) : (
                  <div className="divide-y divide-[var(--line)]">
                    {payments.map((p) => (
                      <div key={p.id} className="flex items-center justify-between py-2.5 text-xs">
                        <div>
                          <div className="font-medium tabular-nums">
                            ₹{(p.amount_paise / 100).toLocaleString('en-IN')} · {p.status}
                          </div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            {p.razorpay_payment_id} · {p.payment_method || 'Razorpay'}
                          </div>
                        </div>
                        <div className="text-[11px] text-[var(--ink-secondary)]">
                          {formatDate(p.paid_at || p.created_at)}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </section>

              <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)] space-y-4">
                <div className="flex items-center gap-2">
                  <Receipt size={18} className="text-[var(--brand)]" />
                  <h2 className="text-base font-semibold">Invoices & Receipts</h2>
                </div>
                {invoices.length === 0 ? (
                  <p className="text-xs text-[var(--ink-muted)]">No invoices available yet.</p>
                ) : (
                  <div className="divide-y divide-[var(--line)]">
                    {invoices.map((inv) => (
                      <div
                        key={inv.invoice_id}
                        className="flex items-center justify-between py-2.5 text-xs"
                      >
                        <div>
                          <div className="font-medium">{inv.invoice_id}</div>
                          <div className="text-[11px] text-[var(--ink-muted)]">
                            ₹{(inv.amount_paise / 100).toLocaleString('en-IN')} · {inv.status}
                          </div>
                        </div>
                        {inv.invoice_url ? (
                          <a
                            href={inv.invoice_url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-semibold text-[var(--brand)] hover:underline"
                          >
                            View Receipt
                          </a>
                        ) : (
                          <span className="text-[11px] text-[var(--ink-muted)]">
                            {inv.issued_at ? formatDate(inv.issued_at) : 'Issued'}
                          </span>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </section>
            </div>
          </>
        )}
      </main>

      <footer className="border-t border-[var(--line)] py-6 text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-5xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>Magic Approvals — Billing &amp; Subscriptions</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/subscription-policy" className="hover:text-[var(--ink)]">
              Subscription Policy
            </Link>
            <Link to="/refund-policy" className="hover:text-[var(--ink)]">
              Refund Policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-[var(--ink)]">
              Terms of Service
            </Link>
            <Link to="/privacy-policy" className="hover:text-[var(--ink)]">
              Privacy Policy
            </Link>
          </div>
        </div>
      </footer>

      <RazorpayCheckoutModal
        plan={checkoutPlan}
        onClose={() => setCheckoutPlan(null)}
        onSuccess={(updated, msg) => {
          setSub(updated);
          setCheckoutPlan(null);
          setBanner(msg);
          void loadBilling();
        }}
      />
    </div>
  );
}
