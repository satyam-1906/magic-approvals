import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'motion/react';
import { ArrowRight, Check, Sparkle } from '@phosphor-icons/react';
import { api } from '../../lib/api';
import type { SubscriptionPlan } from '../../types/models';

interface PricingSectionProps {
  isAuthenticated: boolean;
}

const FALLBACK_PLANS: SubscriptionPlan[] = [
  {
    tier_id: 'free',
    display_name: 'Free',
    price_inr: 0,
    amount_paise: 0,
    currency: 'INR',
    billing_interval: 'monthly',
    organizations_limit: 1,
    members_per_org_limit: 10,
    workflows_per_org_limit: 3,
    monthly_approvals_per_org_limit: 30,
    test_mode_only: false,
    recommended: false,
  },
  {
    tier_id: 'starter',
    display_name: 'Starter',
    price_inr: 499,
    amount_paise: 49900,
    currency: 'INR',
    billing_interval: 'monthly',
    organizations_limit: 1,
    members_per_org_limit: 25,
    workflows_per_org_limit: 10,
    monthly_approvals_per_org_limit: 150,
    test_mode_only: false,
    recommended: false,
  },
  {
    tier_id: 'growth',
    display_name: 'Growth',
    price_inr: 1499,
    amount_paise: 149900,
    currency: 'INR',
    billing_interval: 'monthly',
    organizations_limit: 3,
    members_per_org_limit: 75,
    workflows_per_org_limit: 30,
    monthly_approvals_per_org_limit: 750,
    test_mode_only: false,
    recommended: true,
  },
  {
    tier_id: 'institution',
    display_name: 'Institution',
    price_inr: 3999,
    amount_paise: 399900,
    currency: 'INR',
    billing_interval: 'monthly',
    organizations_limit: 10,
    members_per_org_limit: 200,
    workflows_per_org_limit: null,
    monthly_approvals_per_org_limit: 3000,
    test_mode_only: false,
    recommended: false,
  },
];

const INCLUDED_ALL_TIERS = [
  'AI document requirement extraction',
  'RSA-PSS cryptographic signatures',
  'Mobile biometric decision sign-off',
  'Shared org calendar & PDF dossier export',
];

export function PricingSection({ isAuthenticated }: PricingSectionProps) {
  const [plans, setPlans] = useState<SubscriptionPlan[]>(FALLBACK_PLANS);

  useEffect(() => {
    let active = true;
    api.subscriptions
      .listPlans()
      .then((data) => {
        if (!active || !Array.isArray(data) || data.length === 0) return;
        const publicPlans = data.filter((p) => !p.test_mode_only);
        if (publicPlans.length > 0) {
          setPlans(publicPlans);
        }
      })
      .catch(() => {
        // Keep fallback tier definitions if backend is unreachable
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <section
      id="pricing"
      className="relative overflow-hidden bg-gradient-to-b from-[#F5F7FA] via-[#FFFFFF] to-[#F5F7FA] py-20 sm:py-28 text-[var(--ink)]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(56rem 34rem at 50% 18%, rgba(52, 87, 213, 0.06), transparent 68%)',
        }}
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center space-y-3">
          <div className="inline-flex items-center gap-2 rounded-full border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-1 text-xs font-semibold text-[var(--brand)]">
            Transparent Subscription Tiers
          </div>
          <h2 className="text-3xl font-semibold tracking-tight text-[var(--ink)] sm:text-4xl lg:text-5xl">
            Simple Plans That Scale With Your Institution
          </h2>
          <p className="text-base leading-relaxed text-[var(--ink-secondary)]">
            Every tier includes full security, AI extraction, digital signatures, and mobile biometric verification. Upgrade only when your workspace capacity grows.
          </p>
        </div>

        <div className="mt-12 grid grid-cols-1 gap-5 md:grid-cols-2 lg:grid-cols-4">
          {plans.map((plan, idx) => (
            <motion.div
              key={plan.tier_id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, margin: '-50px' }}
              transition={{ duration: 0.4, delay: idx * 0.06, ease: [0.22, 1, 0.36, 1] }}
              data-cursor="card"
              className={`relative flex flex-col justify-between rounded-2xl border p-6 transition-all ${
                plan.recommended
                  ? 'border-[var(--brand)] bg-[var(--surface)] ring-2 ring-[var(--brand-soft)] shadow-[var(--shadow-elevated)]'
                  : 'border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)] hover:border-[var(--line-strong)]'
              }`}
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base font-semibold text-[var(--ink)]">
                    {plan.display_name}
                  </h3>
                  {plan.recommended && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[var(--brand-soft)] px-2.5 py-0.5 text-[11px] font-semibold text-[var(--brand)]">
                      <Sparkle size={11} weight="fill" />
                      Recommended
                    </span>
                  )}
                </div>

                <div className="flex items-baseline gap-1">
                  <span className="text-3xl font-semibold tabular-nums text-[var(--ink)]">
                    ₹{plan.price_inr.toLocaleString('en-IN')}
                  </span>
                  <span className="text-xs text-[var(--ink-muted)]">/month</span>
                </div>

                <ul className="space-y-2.5 border-t border-[var(--line)] pt-4 text-xs text-[var(--ink-secondary)]">
                  <li className="flex items-center gap-2">
                    <Check size={14} weight="bold" className="shrink-0 text-[var(--success)]" />
                    <span>
                      <strong className="text-[var(--ink)]">{plan.organizations_limit}</strong>{' '}
                      organization{plan.organizations_limit === 1 ? '' : 's'} owned
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} weight="bold" className="shrink-0 text-[var(--success)]" />
                    <span>
                      <strong className="text-[var(--ink)]">{plan.members_per_org_limit}</strong>{' '}
                      team members / org
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} weight="bold" className="shrink-0 text-[var(--success)]" />
                    <span>
                      <strong className="text-[var(--ink)]">
                        {plan.workflows_per_org_limit ?? 'Unlimited'}
                      </strong>{' '}
                      workflows / org
                    </span>
                  </li>
                  <li className="flex items-center gap-2">
                    <Check size={14} weight="bold" className="shrink-0 text-[var(--success)]" />
                    <span>
                      <strong className="text-[var(--ink)]">
                        {plan.monthly_approvals_per_org_limit.toLocaleString('en-IN')}
                      </strong>{' '}
                      approvals / org / month
                    </span>
                  </li>
                </ul>

                <ul className="space-y-1.5 border-t border-[var(--line)] pt-3 text-[11px] text-[var(--ink-muted)]">
                  {INCLUDED_ALL_TIERS.map((feat) => (
                    <li key={feat} className="flex items-center gap-1.5">
                      <Check size={12} weight="bold" className="shrink-0 text-[var(--brand)]" />
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <Link
                to={isAuthenticated ? '/pricing' : '/register'}
                className={`mt-6 inline-flex h-10 w-full items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition active:scale-[0.98] ${
                  plan.recommended
                    ? 'bg-[var(--brand)] text-white hover:bg-[var(--brand-strong)]'
                    : 'border border-[var(--line-strong)] bg-[var(--surface-subtle)] text-[var(--ink)] hover:border-[var(--brand)] hover:text-[var(--brand)]'
                }`}
              >
                <span>
                  {isAuthenticated
                    ? 'Manage Plan'
                    : plan.price_inr === 0
                      ? 'Start Free'
                      : `Choose ${plan.display_name}`}
                </span>
                <ArrowRight size={13} weight="bold" />
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
