import { ArrowClockwise, WarningCircle } from '@phosphor-icons/react';

interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export function ErrorState({
  title = 'Unable to load data',
  message,
  onRetry,
}: ErrorStateProps) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-2xl border border-[color-mix(in_srgb,var(--danger)_28%,transparent)] bg-[var(--danger-soft)]/55 px-6 py-10 text-center"
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[var(--danger-soft)] text-[var(--danger)]">
        <WarningCircle size={22} weight="bold" />
      </div>
      <h3 className="mt-3 text-sm font-semibold text-[var(--ink)]">{title}</h3>
      <p className="mt-1 max-w-md text-xs leading-relaxed text-[var(--ink-secondary)]">
        {message}
      </p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] active:scale-[0.98] transition"
        >
          <ArrowClockwise size={14} weight="bold" />
          <span>Try Again</span>
        </button>
      )}
    </div>
  );
}

export function InlineError({ message }: { message: string }) {
  return (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-[color-mix(in_srgb,var(--danger)_30%,transparent)] bg-[var(--danger-soft)] px-3.5 py-2.5 text-xs text-[var(--danger)]"
    >
      <WarningCircle size={15} weight="bold" className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  );
}
