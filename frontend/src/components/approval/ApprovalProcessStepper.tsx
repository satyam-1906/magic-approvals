import { Check, Clock, Prohibit, WarningCircle } from '@phosphor-icons/react';
import { motion } from 'motion/react';
import type { ApprovalStep } from '../../types/models';

interface ApprovalProcessStepperProps {
  steps: ApprovalStep[];
}

export function ApprovalProcessStepper({ steps }: ApprovalProcessStepperProps) {
  const completedCount = steps.filter((s) => s.status === 'approved').length;
  const progressPct =
    steps.length > 0 ? Math.round((completedCount / steps.length) * 100) : 0;

  return (
    <div className="liquid-glass rounded-2xl p-4 sm:p-5">
      <div className="flex items-center justify-between gap-2">
        <h2 className="text-sm font-semibold text-[var(--ink)]">
          Approval Process
        </h2>
        <span className="text-xs font-medium tabular-nums text-[var(--brand)]">
          {completedCount} of {steps.length} steps completed
        </span>
      </div>

      {/* Progress Track */}
      <div
        className="mt-2.5 h-1.5 w-full overflow-hidden rounded-full bg-[var(--line)]"
        role="progressbar"
        aria-valuenow={completedCount}
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-label="Approval workflow progress"
      >
        <motion.div
          className="h-full rounded-full bg-[var(--brand)]"
          initial={false}
          animate={{ width: `${progressPct}%` }}
          transition={{ duration: 0.28, ease: [0.2, 0, 0, 1] }}
        />
      </div>

      {/* Vertical Stepper */}
      <ol className="mt-4 space-y-0">
        {steps.map((step, index) => {
          const isLast = index === steps.length - 1;
          const isApproved = step.status === 'approved';
          const isCurrent = step.status === 'current';
          const isChanges = step.status === 'changes_requested';
          const isRejected = step.status === 'rejected';

          return (
            <li key={step.id} className="relative flex gap-3 pb-4 last:pb-0">
              {/* Connecting Line */}
              {!isLast && (
                <span
                  aria-hidden="true"
                  className={`absolute left-[11px] top-6 bottom-0 w-[2px] transition-colors duration-200 ${
                    isApproved ? 'bg-[var(--success)]' : 'bg-[var(--line)]'
                  }`}
                />
              )}

              {/* Step Node */}
              <div className="relative z-10 mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center">
                {isApproved && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--success)] text-white shadow-xs">
                    <Check size={13} weight="bold" />
                  </span>
                )}
                {isCurrent && (
                  <span className="relative flex h-6 w-6 items-center justify-center rounded-full bg-[var(--brand)] text-white ring-4 ring-[var(--brand-soft)]">
                    <Clock size={13} weight="bold" />
                  </span>
                )}
                {isChanges && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--warning)] text-white ring-4 ring-[var(--warning-soft)]">
                    <WarningCircle size={13} weight="bold" />
                  </span>
                )}
                {isRejected && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[var(--danger)] text-white ring-4 ring-[var(--danger-soft)]">
                    <Prohibit size={13} weight="bold" />
                  </span>
                )}
                {step.status === 'pending' && (
                  <span className="flex h-6 w-6 items-center justify-center rounded-full border-2 border-[var(--line-strong)] bg-[var(--surface)] text-[10px] font-semibold tabular-nums text-[var(--ink-muted)]">
                    {step.order}
                  </span>
                )}
              </div>

              {/* Step Content */}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center justify-between gap-1">
                  <span
                    className={`text-xs font-semibold ${
                      isCurrent
                        ? 'text-[var(--brand)]'
                        : isRejected
                          ? 'text-[var(--danger)]'
                          : isChanges
                            ? 'text-[var(--warning)]'
                            : 'text-[var(--ink)]'
                    }`}
                  >
                    {step.reviewerRole}
                  </span>
                  {isCurrent && (
                    <span className="rounded-full bg-[var(--brand-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--brand)]">
                      Current step
                    </span>
                  )}
                  {isChanges && (
                    <span className="rounded-full bg-[var(--warning-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--warning)]">
                      Changes requested
                    </span>
                  )}
                  {isRejected && (
                    <span className="rounded-full bg-[var(--danger-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--danger)]">
                      Rejected
                    </span>
                  )}
                </div>

                <div className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {step.reviewerName} ·{' '}
                  <span className="text-[var(--ink-muted)]">{step.department}</span>
                </div>

                {step.decidedAt && (
                  <div className="mt-0.5 text-[11px] tabular-nums text-[var(--ink-muted)]">
                    {step.decidedAt}
                  </div>
                )}

                {step.comment && (
                  <p className="mt-1.5 rounded-lg border border-[var(--line)] bg-[var(--surface)]/80 px-2.5 py-1.5 text-[11px] leading-relaxed text-[var(--ink-secondary)]">
                    {step.comment}
                  </p>
                )}
              </div>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
