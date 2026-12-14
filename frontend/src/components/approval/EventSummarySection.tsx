import { CalendarBlank, MapPin } from '@phosphor-icons/react';
import type { ApprovalDetail } from '../../types/models';

export function EventSummarySection({ approval }: { approval: ApprovalDetail }) {
  const s = approval.summary_json as {
    overview?: string;
    purpose?: string;
    faculty_coordinator?: string;
    expected_attendance?: string;
  };

  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Event & Request Summary
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Structured dossier overview for rapid reviewer comprehension
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Overview
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
            {s?.overview || 'Not specified'}
          </p>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Purpose & Objectives
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {s?.purpose || 'Not specified'}
          </p>
        </div>
      </div>

      <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
            Organization
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
            {approval.organization_name}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
            Faculty Coordinator
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
            {s?.faculty_coordinator || 'Not specified'}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <CalendarBlank size={15} className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
          <div>
            <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
              Event Date
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
              {approval.event_date || 'Not specified'}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <MapPin size={15} className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
          <div>
            <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
              Venue
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
              {approval.venue || 'Not specified'}
            </dd>
          </div>
        </div>
      </dl>
    </section>
  );
}
