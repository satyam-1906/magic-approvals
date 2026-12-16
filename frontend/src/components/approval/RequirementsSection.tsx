import { useState } from 'react';
import {
  Buildings,
  CaretDown,
  CaretRight,
  CurrencyInr,
  Plus,
  ShieldCheck,
} from '@phosphor-icons/react';
import type {
  Requirement,
  RequirementCategory,
  RequirementStatus,
} from '../../types/models';
import { formatINR } from '../../utils/format';
import { InlineError } from '../ui/ErrorState';
import { RequirementStatusBadge } from '../ui/StatusBadge';

interface RequirementsSectionProps {
  requirements: Requirement[];
  canEdit?: boolean;
  onUpdateStatus: (requirementId: string, status: RequirementStatus) => Promise<void>;
  onAddRequirement: (payload: {
    category: RequirementCategory;
    label: string;
    value: string;
    estimated_cost?: number;
    responsible_department?: string;
    source_reference: string;
  }) => Promise<void>;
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
    subtitle: 'Estimated and approved expenditure in INR',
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
  canEdit = false,
  onUpdateStatus,
  onAddRequirement,
}: RequirementsSectionProps) {
  const [expanded, setExpanded] = useState<Record<RequirementCategory, boolean>>({
    logistical: true,
    financial: true,
    administrative: true,
  });
  const [addingOpen, setAddingOpen] = useState(false);
  const [category, setCategory] = useState<RequirementCategory>('logistical');
  const [label, setLabel] = useState('');
  const [value, setValue] = useState('');
  const [cost, setCost] = useState('');
  const [dept, setDept] = useState('');
  const [sourceRef, setSourceRef] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const toggleCategory = (cat: RequirementCategory) => {
    setExpanded((prev) => ({ ...prev, [cat]: !prev[cat] }));
  };

  const handleAdd = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!label.trim() || !value.trim()) {
      setError('Requirement name and description/value are required.');
      return;
    }
    setSaving(true);
    setError('');
    try {
      await onAddRequirement({
        category,
        label: label.trim(),
        value: value.trim(),
        estimated_cost: cost ? Number(cost) : undefined,
        responsible_department: dept.trim() || undefined,
        source_reference: sourceRef.trim() || 'Not specified',
      });
      setLabel('');
      setValue('');
      setCost('');
      setDept('');
      setSourceRef('');
      setAddingOpen(false);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to add requirement.');
    } finally {
      setSaving(false);
    }
  };

  const financialReqs = requirements.filter((r) => r.category === 'financial');
  const totalEstimated = financialReqs.reduce(
    (sum, r) => sum + Number(r.estimated_cost ?? 0),
    0
  );
  const totalApproved = financialReqs.reduce(
    (sum, r) => sum + Number(r.approved_cost ?? 0),
    0
  );

  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Extracted Requirements
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Segregated by operational category with source references.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-xs text-[var(--ink-muted)] tabular-nums">
            {requirements.filter((r) => r.status === 'satisfied').length} of{' '}
            {requirements.length} satisfied
          </span>
          {canEdit && (
            <button
              type="button"
              onClick={() => setAddingOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
            >
              <Plus size={13} weight="bold" />
              <span>Add Requirement</span>
            </button>
          )}
        </div>
      </div>

      {canEdit && addingOpen && (
        <form
          onSubmit={handleAdd}
          className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 sm:p-5 space-y-3"
        >
          <h3 className="text-sm font-semibold text-[var(--ink)]">
            New Requirement
          </h3>
          {error && <InlineError message={error} />}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Category
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as RequirementCategory)}
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
              >
                <option value="logistical">Logistical</option>
                <option value="financial">Financial</option>
                <option value="administrative">Administrative</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Requirement Name
              </label>
              <input
                type="text"
                required
                value={label}
                onChange={(e) => setLabel(e.target.value)}
                placeholder="e.g., Main Auditorium"
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Source Reference
              </label>
              <input
                type="text"
                value={sourceRef}
                onChange={(e) => setSourceRef(e.target.value)}
                placeholder="e.g., Page 2 · Logistics"
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
              />
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Value / Specification
              </label>
              <input
                type="text"
                required
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder="Describe specification or quantity"
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                Estimated Cost (INR)
              </label>
              <input
                type="number"
                min="0"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                placeholder="Optional"
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-2.5 text-xs text-[var(--ink)]"
              />
            </div>
          </div>
          <div className="flex items-center justify-end gap-2">
            <button
              type="button"
              onClick={() => setAddingOpen(false)}
              className="h-8 rounded-lg border border-[var(--line)] px-3 text-xs font-medium"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={saving}
              className="h-8 rounded-lg bg-[var(--brand)] px-3.5 text-xs font-medium text-white disabled:opacity-60"
            >
              {saving ? 'Saving...' : 'Save Requirement'}
            </button>
          </div>
        </form>
      )}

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
                  {cat === 'financial' && items.length > 0 && (
                    <div className="grid grid-cols-2 gap-3 border-b border-[var(--line)] bg-[var(--surface-subtle)] px-4 py-3 sm:px-5">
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
                          Approved Total
                        </div>
                        <div className="mt-0.5 text-sm font-semibold tabular-nums text-[var(--success)]">
                          {formatINR(totalApproved)}
                        </div>
                      </div>
                    </div>
                  )}

                  {items.length === 0 ? (
                    <div className="px-5 py-6 text-xs text-[var(--ink-muted)]">
                      No {cat} requirements added yet.
                    </div>
                  ) : (
                    <div className="divide-y divide-[var(--line)]">
                      {items.map((req) => (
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
                            <div className="text-xs text-[var(--ink-secondary)]">
                              {req.value}
                            </div>
                            {req.estimated_cost !== null &&
                              req.estimated_cost !== undefined && (
                                <div className="text-[11px] tabular-nums text-[var(--ink-muted)]">
                                  Estimated:{' '}
                                  <strong className="text-[var(--ink)]">
                                    {formatINR(Number(req.estimated_cost))}
                                  </strong>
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
                              {req.source_reference}
                            </span>
                            {canEdit ? (
                              <select
                                aria-label={`Status for ${req.label}`}
                                value={req.status}
                                onChange={(e) =>
                                  void onUpdateStatus(
                                    req.id,
                                    e.target.value as RequirementStatus
                                  )
                                }
                                className="rounded-md border border-[var(--line)] bg-[var(--surface)] px-2 py-1 text-[11px] font-medium text-[var(--ink-secondary)] focus:border-[var(--brand)] focus:outline-none"
                              >
                                {STATUS_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            ) : (
                              <RequirementStatusBadge status={req.status} />
                            )}
                          </div>
                        </div>
                      ))}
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
