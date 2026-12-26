import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Check, Sparkle } from '@phosphor-icons/react';
import { RazorpayCheckoutModal } from '../components/billing/RazorpayCheckoutModal';
import { BrandMark } from '../components/ui/BrandMark';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { useAppState } from '../context/AppStateContext';
import { api, ApiError } from '../lib/api';
import type { SubscriptionPlan, UserSubscription } from '../types/models';

export function PricingPage() {
  const navigate = useNavigate();
  const { isAuthenticated } = useAppState();

  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [currentSub, setCurrentSub] = useState<UserSubscription | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState('');
  const [banner, setBanner] = useState('');
  const [checkoutPlan, setCheckoutPlan] = useState<SubscriptionPlan | null>(null);
  const [changingTier, setChangingTier] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const plansData = await api.subscriptions.listPlans();
      setPlans(plansData);
      if (isAuthenticated) {
        const sub = await api.subscriptions.getMe();
        setCurrentSub(sub);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load subscription plans.');
    } finally {
      setLoading(false);
    }
  }, [isAuthenticated]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSelectPlan = async (plan: SubscriptionPlan) => {
    if (!isAuthenticated) {
      navigate('/register');
      return;
    }
    setActionError('');
    setBanner('');
    const currentTierId = currentSub?.tier_id ?? 'free';
    if (plan.tier_id === currentTierId) return;

    const currentPrice = currentSub?.price_inr ?? 0;
    if (plan.price_inr > currentPrice || currentTierId === 'free') {
      setCheckoutPlan(plan);
      return;
    }

    // Downgrade (to Free or lower paid plan)
    setChangingTier(plan.tier_id);
    try {
      const res = await api.subscriptions.changePlan(plan.tier_id, true);
      if (res.action === 'checkout_required') {
        setCheckoutPlan(plan);
      } else if (res.subscription) {
        setCurrentSub(res.subscription);
        setBanner(
          `Scheduled change to ${plan.display_name} at the end of your current billing cycle.`
        );
      }
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Unable to schedule plan change.'
      );
    } finally {
      setChangingTier(null);
    }
  };

  return (
    <div className="ambient-canvas min-h-[100dvh] text-[var(--ink)]">
      <header className="liquid-glass sticky top-0 z-30 border-b border-[var(--line)]">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Magic Approvals home">
            <BrandMark />
          </Link>
          <div className="flex items-center gap-2">
            {isAuthenticated ? (
              <>
                <Link
                  to="/settings/billing"
                  className="h-9 inline-flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
                >
                  Billing Settings
                </Link>
                <Link
                  to="/org"
                  className="h-9 inline-flex items-center rounded-xl bg-[var(--brand)] px-3.5 text-xs font-medium text-white hover:bg-[var(--brand-strong)]"
                >
                  Workspaces
                </Link>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="h-9 inline-flex items-center rounded-xl border border-[var(--line)] bg-[var(--surface)] px-3.5 text-xs font-medium text-[var(--ink)]"
                >
                  Sign In
                </Link>
                <Link
                  to="/register"
                  className="h-9 inline-flex items-center rounded-xl bg-[var(--brand)] px-3.5 text-xs font-medium text-white"
                >
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-12 sm:px-6 space-y-8">
        <div className="text-center max-w-2xl mx-auto space-y-2">
          <h1 className="text-3xl sm:text-4xl font-semibold tracking-tight">
            Simple, Transparent Institutional Pricing
          </h1>
          <p className="text-sm text-[var(--ink-secondary)]">
            Every tier includes full access to AI document extraction, RSA-PSS digital signatures, 6-digit reviewer passcode verification, PDF exports, and shared calendars. Plans only scale workspace capacity.
          </p>
        </div>

        {banner && (
          <div className="rounded-xl border border-[var(--success)]/30 bg-[var(--success-soft)] px-4 py-3 text-xs font-medium text-[var(--success)]">
            {banner}
          </div>
        )}
        {actionError && <InlineError message={actionError} />}

        {loading ? (
          <CardGridSkeleton count={4} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : (
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
            {plans.map((plan) => {
              const isCurrent = isAuthenticated && currentSub?.tier_id === plan.tier_id;
              const isTest = plan.test_mode_only;
              const currentPrice = currentSub?.price_inr ?? 0;
              const buttonLabel = !isAuthenticated
                ? plan.price_inr === 0
                  ? 'Start Free'
                  : 'Get Started'
                : isCurrent
                  ? 'Current Plan'
                  : plan.price_inr > currentPrice
                    ? `Upgrade to ${plan.display_name}`
                    : `Downgrade to ${plan.display_name}`;

              return (
                <div
                  key={plan.tier_id}
                  className={`relative flex flex-col justify-between rounded-2xl border p-6 shadow-[var(--shadow-card)] bg-[var(--surface)] ${
                    plan.recommended
                      ? 'border-[var(--brand)] ring-2 ring-[var(--brand-soft)]'
                      : 'border-[var(--line)]'
                  }`}
                >
                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <h2 className="text-base font-semibold">{plan.display_name}</h2>
                      {plan.recommended && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
                          <Sparkle size={11} weight="fill" />
                          Recommended
                        </span>
                      )}
                      {isTest && (
                        <span className="rounded-full bg-[var(--warning-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--warning)]">
                          Test Mode Only
                        </span>
                      )}
                    </div>

                    <div className="flex items-baseline gap-1">
                      <span className="text-3xl font-semibold tabular-nums">
                        ₹{plan.price_inr.toLocaleString('en-IN')}
                      </span>
                      <span className="text-xs text-[var(--ink-muted)]">/month</span>
                    </div>

                    <ul className="space-y-2.5 pt-2 text-xs text-[var(--ink-secondary)]">
                      <li className="flex items-center gap-2">
                        <Check size={14} weight="bold" className="text-[var(--success)] shrink-0" />
                        <span>
                          <strong>{plan.organizations_limit}</strong> organization
                          {plan.organizations_limit === 1 ? '' : 's'} owned
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check size={14} weight="bold" className="text-[var(--success)] shrink-0" />
                        <span>
                          <strong>{plan.members_per_org_limit}</strong> team members / org
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check size={14} weight="bold" className="text-[var(--success)] shrink-0" />
                        <span>
                          <strong>
                            {plan.workflows_per_org_limit ?? 'Unlimited'}
                          </strong>{' '}
                          workflows / org
                        </span>
                      </li>
                      <li className="flex items-center gap-2">
                        <Check size={14} weight="bold" className="text-[var(--success)] shrink-0" />
                        <span>
                          <strong>
                            {plan.monthly_approvals_per_org_limit.toLocaleString('en-IN')}
                          </strong>{' '}
                          approvals / org / month
                        </span>
                      </li>
                    </ul>
                  </div>

                  <button
                    type="button"
                    disabled={isCurrent || changingTier === plan.tier_id}
                    onClick={() => void handleSelectPlan(plan)}
                    className={`mt-6 h-10 w-full rounded-xl text-xs font-semibold transition ${
                      isCurrent
                        ? 'border border-[var(--line)] bg-[var(--surface-subtle)] text-[var(--ink-muted)] cursor-default'
                        : plan.recommended
                          ? 'bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]'
                          : 'border border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)] hover:text-[var(--brand)]'
                    }`}
                  >
                    {changingTier === plan.tier_id ? 'Scheduling...' : buttonLabel}
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </main>

      <footer className="border-t border-[var(--line)] py-6 text-xs text-[var(--ink-muted)]">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <span>Magic Approvals — Institutional Approval Workflow Platform</span>
          <div className="flex flex-wrap items-center gap-5">
            <Link to="/terms-of-service" className="hover:text-[var(--ink)]">
              Terms of Service
            </Link>
            <Link to="/subscription-policy" className="hover:text-[var(--ink)]">
              Subscription Policy
            </Link>
            <Link to="/refund-policy" className="hover:text-[var(--ink)]">
              Refund Policy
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
          setCurrentSub(updated);
          setCheckoutPlan(null);
          setBanner(msg);
        }}
      />
    </div>
  );
}
