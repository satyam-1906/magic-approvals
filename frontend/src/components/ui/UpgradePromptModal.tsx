import { Link } from 'react-router-dom';
import { ArrowUpRight, Sparkle, X } from '@phosphor-icons/react';
import { ApiError } from '../../lib/api';
import type { SubscriptionLimitDetail } from '../../types/models';

export function parseSubscriptionLimitError(
  err: unknown
): SubscriptionLimitDetail | null {
  if (
    err instanceof ApiError &&
    err.detailObj &&
    (err.detailObj as SubscriptionLimitDetail).code === 'SUBSCRIPTION_LIMIT_REACHED'
  ) {
    return err.detailObj as SubscriptionLimitDetail;
  }
  return null;
}

export function UpgradePromptModal({
  limitError,
  onClose,
}: {
  limitError: SubscriptionLimitDetail | null;
  onClose: () => void;
}) {
  if (!limitError) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-4 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
    >
      <div className="liquid-glass-strong w-full max-w-md rounded-2xl p-6 text-[var(--ink)] space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[var(--brand-soft)] text-[var(--brand)]">
              <Sparkle size={18} weight="fill" />
            </span>
            <div>
              <h3 className="text-base font-semibold">Plan Limit Reached</h3>
              <p className="text-xs text-[var(--ink-secondary)] capitalize">
                Current tier: {limitError.tier_id} · Usage {limitError.current_usage}/
                {limitError.limit}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close upgrade prompt"
            className="rounded-lg p-1 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
          >
            <X size={16} />
          </button>
        </div>

        <p className="text-sm text-[var(--ink-secondary)] leading-relaxed">
          {limitError.message} Upgrade your plan to unlock higher capacity.
        </p>

        <div className="flex items-center justify-end gap-2 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="h-9 rounded-xl border border-[var(--line)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
          >
            Dismiss
          </button>
          <Link
            to="/pricing"
            onClick={onClose}
            className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[var(--brand)] px-4 text-xs font-semibold text-white hover:bg-[var(--brand-strong)]"
          >
            <span>View Plans & Upgrade</span>
            <ArrowUpRight size={14} weight="bold" />
          </Link>
        </div>
      </div>
    </div>
  );
}
