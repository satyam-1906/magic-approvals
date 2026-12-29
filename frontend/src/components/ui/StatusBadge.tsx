import {
  CheckCircle,
  Clock,
  FileDashed,
  Prohibit,
  WarningCircle,
} from '@phosphor-icons/react';
import type { ApprovalStatus, RequirementStatus } from '../../types/models';

const APPROVAL_STATUS_CONFIG: Record<
  ApprovalStatus,
  { label: string; bg: string; text: string; Icon: typeof Clock }
> = {
  draft: {
    label: 'Draft',
    bg: 'bg-[var(--surface-subtle)] border-[var(--line)]',
    text: 'text-[var(--ink-secondary)]',
    Icon: FileDashed,
  },
  submitted: {
    label: 'Submitted',
    bg: 'bg-[var(--info-soft)] border-[color-mix(in_srgb,var(--info)_22%,transparent)]',
    text: 'text-[var(--info)]',
    Icon: Clock,
  },
  under_review: {
    label: 'Under Review',
    bg: 'bg-[var(--brand-soft)] border-[color-mix(in_srgb,var(--brand)_22%,transparent)]',
    text: 'text-[var(--brand)]',
    Icon: Clock,
  },
  changes_requested: {
    label: 'Changes Requested',
    bg: 'bg-[var(--warning-soft)] border-[color-mix(in_srgb,var(--warning)_24%,transparent)]',
    text: 'text-[var(--warning)]',
    Icon: WarningCircle,
  },
  approved: {
    label: 'Approved',
    bg: 'bg-[var(--success-soft)] border-[color-mix(in_srgb,var(--success)_24%,transparent)]',
    text: 'text-[var(--success)]',
    Icon: CheckCircle,
  },
  completed: {
    label: 'Completed',
    bg: 'bg-[var(--brand-soft)] border-[color-mix(in_srgb,var(--brand)_28%,transparent)]',
    text: 'text-[var(--brand)]',
    Icon: CheckCircle,
  },
  rejected: {
    label: 'Rejected',
    bg: 'bg-[var(--danger-soft)] border-[color-mix(in_srgb,var(--danger)_24%,transparent)]',
    text: 'text-[var(--danger)]',
    Icon: Prohibit,
  },
  cancelled: {
    label: 'Cancelled',
    bg: 'bg-[var(--surface-subtle)] border-[var(--line)]',
    text: 'text-[var(--ink-muted)]',
    Icon: Prohibit,
  },
};

export function ApprovalStatusBadge({ status }: { status: ApprovalStatus }) {
  const cfg = APPROVAL_STATUS_CONFIG[status];
  const Icon = cfg.Icon;
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${cfg.bg} ${cfg.text}`}
    >
      <Icon size={13} weight="bold" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}

const REQUIREMENT_STATUS_CONFIG: Record<
  RequirementStatus,
  { label: string; bg: string; text: string }
> = {
  identified: {
    label: 'Identified',
    bg: 'bg-[var(--info-soft)] border-[color-mix(in_srgb,var(--info)_20%,transparent)]',
    text: 'text-[var(--info)]',
  },
  needs_confirmation: {
    label: 'Needs Confirmation',
    bg: 'bg-[var(--warning-soft)] border-[color-mix(in_srgb,var(--warning)_22%,transparent)]',
    text: 'text-[var(--warning)]',
  },
  satisfied: {
    label: 'Satisfied',
    bg: 'bg-[var(--success-soft)] border-[color-mix(in_srgb,var(--success)_22%,transparent)]',
    text: 'text-[var(--success)]',
  },
  blocked: {
    label: 'Blocked',
    bg: 'bg-[var(--danger-soft)] border-[color-mix(in_srgb,var(--danger)_22%,transparent)]',
    text: 'text-[var(--danger)]',
  },
};

export function RequirementStatusBadge({ status }: { status: RequirementStatus }) {
  const cfg = REQUIREMENT_STATUS_CONFIG[status];
  return (
    <span
      className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium whitespace-nowrap ${cfg.bg} ${cfg.text}`}
    >
      {cfg.label}
    </span>
  );
}
