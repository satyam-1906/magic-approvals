import { CalendarBlank, MapPin, UsersThree, WarningCircle } from '@phosphor-icons/react';
import type { EventSummary } from '../../types/models';

export function EventSummarySection({ summary }: { summary: EventSummary }) {
  return (
    <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 sm:p-6 shadow-[var(--shadow-card)]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
        <div>
          <h2 className="text-base font-semibold text-[var(--ink)]">
            Structured Event Summary
          </h2>
          <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
            Extracted dossier overview for rapid reviewer comprehension (sample data)
          </p>
        </div>
        <span className="rounded-md bg-[var(--surface-subtle)] border border-[var(--line)] px-2.5 py-1 text-[11px] font-medium text-[var(--ink-secondary)]">
          1-minute brief
        </span>
      </div>

      {/* Overview & Purpose */}
      <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Event Overview
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink)]">
            {summary.overview}
          </p>
        </div>
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
            Purpose & Objectives
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-[var(--ink-secondary)]">
            {summary.purposeAndObjectives}
          </p>
        </div>
      </div>

      {/* Key Metadata Grid */}
      <dl className="mt-5 grid grid-cols-1 gap-3 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-4 sm:grid-cols-2 lg:grid-cols-3">
        <div>
          <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
            Organizing Organization
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
            {summary.organizingOrganization}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
            Faculty Coordinator
          </dt>
          <dd className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
            {summary.facultyCoordinator}
          </dd>
        </div>
        <div>
          <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
            Target Audience
          </dt>
          <dd className="mt-0.5 text-xs font-medium text-[var(--ink)]">
            {summary.targetAudience}
          </dd>
        </div>
        <div className="flex items-start gap-2">
          <UsersThree size={15} className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
          <div>
            <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
              Expected Attendance
            </dt>
            <dd className="mt-0.5 text-xs font-semibold tabular-nums text-[var(--ink)]">
              {summary.expectedAttendance}
            </dd>
          </div>
        </div>
        <div className="flex items-start gap-2">
          <CalendarBlank size={15} className="mt-0.5 shrink-0 text-[var(--ink-muted)]" />
          <div>
            <dt className="text-[11px] font-medium text-[var(--ink-muted)]">
              Date & Duration
            </dt>
            <dd className="mt-0.5 text-xs font-semibold text-[var(--ink)]">
              {summary.dateAndDuration}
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
              {summary.venue}
            </dd>
          </div>
        </div>
      </dl>

      {/* Highlights & Watchouts */}
      <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-2">
        <div className="rounded-xl border border-[var(--line)] p-4">
          <h3 className="text-xs font-semibold text-[var(--ink)]">
            Programme Highlights
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--ink-secondary)]">
            {summary.programmeHighlights.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--brand)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-xl border border-[var(--line)] bg-[var(--warning-soft)]/35 p-4">
          <h3 className="flex items-center gap-1.5 text-xs font-semibold text-[var(--warning)]">
            <WarningCircle size={15} weight="bold" />
            <span>Important Requirements & Gaps</span>
          </h3>
          <ul className="mt-2.5 space-y-1.5 text-xs text-[var(--ink)]">
            {summary.importantRequirements.map((item, idx) => (
              <li key={idx} className="flex items-start gap-2">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-[var(--warning)]" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
