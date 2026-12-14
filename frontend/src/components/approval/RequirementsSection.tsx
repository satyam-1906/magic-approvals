import { useState } from 'react';
import {
  Buildings,
  CaretDown,
  CaretRight,
  CurrencyInr,
  ShieldCheck,
} from '@phosphor-icons/react';
import type {
  Requirement,
  RequirementCategory,
  RequirementStatus,
} from '../../types/models';
import { formatINR } from '../../utils/format';
import { RequirementStatusBadge } from '../ui/StatusBadge';

interface RequirementsSectionProps {
  requirements: Requirement[];
  onUpdateStatus?: (requirementId: string, status: RequirementStatus) => void;
}

const CATEGORY_META: Record<
  RequirementCategory,
  { title: string; subtitle: string; Icon: typeof Buildings }
> = {
  logistical: {
    title: 'Logistical Requirements',
    subtitle: 'Venue, AV hardware, network, power, and campus security',
    Icon: Buildings,
  },
  financial: {
    title: 'Financial Requirements',
    subtitle: 'Estimated, requested, approved, and actual expenditure in INR',
    Icon: CurrencyInr,
  },
  administrative: {
    title: 'Non-Financial & Administrative Requirements',
    subtitle: 'Faculty sign-offs, institutional clearances, and compliance',
    Icon: ShieldCheck,
  },
};

const CATEGORIES: RequirementCategory[] = [
  'logistical',
  'financial',
  'administrative',
];

const STATUS_OPTIONS: { value: RequirementStatus; label: string }[] = [
  { value: 'identified', label: 'Identified' },
  { value: 'needs_confirmation', label: 'Needs Confirmation' },
  { value: 'satisfied', label: 'Satisfied' },
  { value: 'blocked', label: 'Blocked' },
];

export function RequirementsSection({
  requirements,
  onUpdateStatus,
}: RequirementsSectionProps) {
  const [expanded, setExpanded] = useState<Record<RequirementCategory, boolean>>({
    logistical: true,
    financial: true,
    administrative: true,
  });

  const toggleCategory = (cat: RequirementCategory) => {
    setExpanded((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const financialReqs = requirements.filter((r) => r.category === 'financial');
  const totalEstimated = financialReqs.reduce(
    (sum, r) => sum + (r.financial?.estimated ?? 0),
    0
  );
  const totalRequested = financialReqs.reduce(
    (sum, r) => sum + (r.financial?.requested ?? 0),
    0
  );
  const totalApproved = financialReqs.reduce(
    (sum, r) => sum + (r.financial?.approved ?? 0),
    0
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Extracted Requirements
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Segregated by operational category with source page citations. Missing fields are marked explicitly.
          </p>
        </div>
        <div className="text-xs text-[var(--ink-muted)] tabular-nums">
          {requirements.filter((r) => r.status === 'satisfied').length} of{' '}
          {requirements.length} satisfied
        </div>
      </div>

      <div className="space-y-3">
        {CATEGORIES.map((cat) => {
          const meta = CATEGORY_META[cat];
          const Icon = meta.Icon;
          const items = requirements.filter((r) => r.category === cat);
          const isOpen = expanded[cat];

          return (
            <div
              key={cat}
              className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)] overflow-hidden"
            >
              {/* Category Header */}
              <button
                type="button"
                onClick={() => toggleCategory(cat)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 px-4 py-3.5 sm:px-5 text-left hover:bg-[var(--surface-subtle)]/60 transition-colors"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] border border-[var(--line)] text-[var(--brand)]">
                    <Icon size={17} weight="duotone" />
                  </div>
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-sm font-semibold text-[var(--ink)]">
                        {meta.title}
                      </h3>
                      <span className="rounded-full bg-[var(--surface-subtle)] border border-[var(--line)] px-2 py-0.5 text-[11px] font-medium tabular-nums text-[var(--ink-secondary)]">
                        {items.length}
                      </span>
                    </div>
                    <p className="truncate text-xs text-[var(--ink-muted)]">
                      {meta.subtitle}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 text-[var(--ink-muted)]">
                  {isOpen ? <CaretDown size={16} /> : <CaretRight size={16} />}
                </span>
              </button>

              {isOpen && (
                <div className="border-t border-[var(--line)]">
                  {/* Financial Summary Strip */}
                  {cat === 'financial' && items.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 border-b border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-3 sm:grid-cols-4 sm:px-5">
                      <div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          Estimated Total
                        </div>
                        <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--ink)]">
                          {formatINR(totalEstimated)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          Institute Requested
                        </div>
                        <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--brand)]">
                          {formatINR(totalRequested)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          Approved Amount
                        </div>
                        <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--success)]">
                          {formatINR(totalApproved)}
                        </div>
                      </div>
                      <div>
                        <div className="text-[11px] text-[var(--ink-muted)]">
                          Actual Expenditure
                        </div>
                        <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--ink-secondary)]">
                          ₹0 (Pre-event)
                        </div>
                      </div>
                    </div>
                  )}

                  {items.length === 0 ? (
                    <div className="px-5 py-6 text-xs text-[var(--ink-muted)]">
                      No {cat} requirements identified in the source document.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--line)]">
                      {items.map((req) => {
                        const isNotSpecified =
                          req.value.toLowerCase().includes('not specified');
                        return (
                          <div
                            key={req.id}
                            className="flex flex-col gap-3 px-4 py-3.5 sm:px-5 lg:flex-row lg:items-start lg:justify-between"
                          >
                            <div className="min-w-0 flex-1 space-y-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm font-medium text-[var(--ink)]">
                                  {req.label}
                                </span>
                                <RequirementStatusBadge status={req.status} />
                              </div>

                              <div
                                className={`text-xs ${
                                  isNotSpecified
                                    ? 'font-medium italic text-[var(--warning)]'
                                    : 'text-[var(--ink-secondary)]'
                                }`}
                              >
                                {req.value}
                              </div>

                              {req.financial && (
                                <div className="flex flex-wrap gap-x-4 gap-y-1 pt-1 text-[11px] tabular-nums text-[var(--ink-muted)]">
                                  <span>
                                    Est: <strong className="text-[var(--ink)]">{formatINR(req.financial.estimated)}</strong>
                                  </span>
                                  {req.financial.requested !== undefined && (
                                    <span>
                                      Req: <strong className="text-[var(--ink)]">{formatINR(req.financial.requested)}</strong>
                                    </span>
                                  )}
                                  {req.financial.approved !== undefined && (
                                    <span>
                                      Approved: <strong className="text-[var(--success)]">{formatINR(req.financial.approved)}</strong>
                                    </span>
                                  )}
                                </div>
                              )}

                              {req.notes && (
                                <p className="text-xs text-[var(--ink-muted)]">
                                  Note: {req.notes}
                                </p>
                              )}
                            </div>

                            <div className="flex flex-wrap items-center justify-between gap-2 lg:flex-col lg:items-end lg:shrink-0">
                              <span className="inline-flex items-center rounded-md border border-[var(--line)] bg-[var(--surface-subtle)] px-2 py-0.5 text-[11px] font-medium text-[var(--ink-secondary)]">
                                {req.sourceReference}
                              </span>

                              {onUpdateStatus && (
                                <label className="inline-flex items-center gap-1.5 text-[11px] text-[var(--ink-muted)]">
                                  <span className="sr-only">
                                    Update status for {req.label}
                                  </span>
                                  <select
                                    value={req.status}
                                    onChange={(e) =>
                                      onUpdateStatus(
                                        req.id,
                                        e.target.value as RequirementStatus
                                      )
                                    }
                                    className="rounded-md border border-[var(--line)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] hover:border-[var(--line-strong)] focus:border-[var(--brand)] focus:outline-none"
                                  >
                                    {STATUS_OPTIONS.map((opt) => (
                                      <option key={opt.value} value={opt.value}>
                                        {opt.label}
                                      </option>
                                    ))}
                                  </select>
                                </label>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
