import { CalendarBlank, MapPin } from '@phosphor-icons/react';
import type { ApprovalDetail } from '../../types/models';

export interface DraftFields {
  title: string;
  event_type: string;
  event_date: string;
  venue: string;
  overview: string;
  purpose: string;
  faculty_coordinator: string;
}

interface EventSummarySectionProps {
  approval: ApprovalDetail;
  isDraftEditable?: boolean;
  draft?: DraftFields;
  onDraftChange?: (patch: Partial<DraftFields>) => void;
}

export function EventSummarySection({
  approval,
  isDraftEditable = false,
  draft,
  onDraftChange,
}: EventSummarySectionProps) {
  const s = approval.summary_json as {
    overview?: string;
    purpose?: string;
    faculty_coordinator?: string;
  };

  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Event & Request Summary
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            {isDraftEditable
              ? 'Fill in the full event details below, then Save Draft or Publish at the top right.'
              : 'Structured dossier overview for rapid reviewer comprehension'}
          </p>
        </div>
      </div>

      {isDraftEditable && draft && onDraftChange ? (
        <div className="mt-4 space-y-4">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="draft-title"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Approval Title
              </label>
              <input
                id="draft-title"
                type="text"
                value={draft.title}
                onChange={(e) => onDraftChange({ title: e.target.value })}
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
            <div>
              <label
                htmlFor="draft-event-type"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Event Type
              </label>
              <input
                id="draft-event-type"
                type="text"
                value={draft.event_type}
                onChange={(e) => onDraftChange({ event_type: e.target.value })}
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div>
              <label
                htmlFor="draft-event-date"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Event Date
              </label>
              <input
                id="draft-event-date"
                type="text"
                value={draft.event_date}
                onChange={(e) => onDraftChange({ event_date: e.target.value })}
                placeholder="e.g., 24-25 Jan 2026"
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
              />
            </div>
            <div>
              <label
                htmlFor="draft-venue"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Venue
              </label>
              <input
                id="draft-venue"
                type="text"
                value={draft.venue}
                onChange={(e) => onDraftChange({ venue: e.target.value })}
                placeholder="e.g., Main Auditorium"
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
              />
            </div>
            <div>
              <label
                htmlFor="draft-faculty"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Faculty Coordinator
              </label>
              <input
                id="draft-faculty"
                type="text"
                value={draft.faculty_coordinator}
                onChange={(e) =>
                  onDraftChange({ faculty_coordinator: e.target.value })
                }
                placeholder="e.g., Prof. Rajeshwari Iyer"
                className="h-9 w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs text-[var(--ink)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            <div>
              <label
                htmlFor="draft-overview"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Overview
              </label>
              <textarea
                id="draft-overview"
                rows={3}
                value={draft.overview}
                onChange={(e) => onDraftChange({ overview: e.target.value })}
                placeholder="Describe the event scope, schedule, and expected attendance..."
                className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)]"
              />
            </div>
            <div>
              <label
                htmlFor="draft-purpose"
                className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
              >
                Purpose & Objectives
              </label>
              <textarea
                id="draft-purpose"
                rows={3}
                value={draft.purpose}
                onChange={(e) => onDraftChange({ purpose: e.target.value })}
                placeholder="Explain institutional goals and student outcomes..."
                className="w-full rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-xs text-[var(--ink)]"
              />
            </div>
          </div>
        </div>
      ) : (
        <>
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
        </>
      )}
    </section>
  );
}
