import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowRight,
  CalendarBlank,
  CaretLeft,
  CaretRight,
  CheckCircle,
  MapPin,
  Tag,
  User,
} from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { ErrorState } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { api } from '../lib/api';
import type { ApprovalListItem, Organization } from '../types/models';
import { fromDateKey, parseEventDateKeys, toDateKey } from '../utils/calendarDate';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export function OrganizationCalendarPage() {
  const { orgId } = useParams<{ orgId: string }>();

  const [org, setOrg] = useState<Organization | null>(null);
  const [approvedItems, setApprovedItems] = useState<ApprovalListItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const today = useMemo(() => new Date(), []);
  const todayKey = useMemo(() => toDateKey(today), [today]);

  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());
  const [selectedKey, setSelectedKey] = useState<string>(todayKey);

  const loadData = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const [orgRes, approvalsRes] = await Promise.all([
        api.organizations.get(orgId),
        api.approvals.list(orgId, {
          status: 'approved',
          sort: 'updated_desc',
        }),
      ]);
      setOrg(orgRes);
      setApprovedItems(approvalsRes.filter((item) => item.status === 'approved'));
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Unable to load organization calendar.'
      );
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const { eventsByDate, unscheduledEvents, totalInViewMonth } = useMemo(() => {
    const map = new Map<string, ApprovalListItem[]>();
    const unscheduled: ApprovalListItem[] = [];
    const monthPrefix = `${viewYear}-${String(viewMonth + 1).padStart(2, '0')}-`;
    let monthCount = 0;

    for (const item of approvedItems) {
      const keys = parseEventDateKeys(item.event_date);
      if (keys.length === 0) {
        unscheduled.push(item);
        continue;
      }
      let countedInMonth = false;
      for (const key of keys) {
        const list = map.get(key) ?? [];
        list.push(item);
        map.set(key, list);
        if (!countedInMonth && key.startsWith(monthPrefix)) {
          monthCount += 1;
          countedInMonth = true;
        }
      }
    }

    return {
      eventsByDate: map,
      unscheduledEvents: unscheduled,
      totalInViewMonth: monthCount,
    };
  }, [approvedItems, viewMonth, viewYear]);

  const calendarCells = useMemo(() => {
    const firstDayOfMonth = new Date(viewYear, viewMonth, 1).getDay();
    const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
    const daysInPrevMonth = new Date(viewYear, viewMonth, 0).getDate();

    const cells: Array<{
      date: Date;
      key: string;
      inCurrentMonth: boolean;
    }> = [];

    for (let i = firstDayOfMonth - 1; i >= 0; i -= 1) {
      const d = new Date(viewYear, viewMonth - 1, daysInPrevMonth - i);
      cells.push({ date: d, key: toDateKey(d), inCurrentMonth: false });
    }
    for (let day = 1; day <= daysInMonth; day += 1) {
      const d = new Date(viewYear, viewMonth, day);
      cells.push({ date: d, key: toDateKey(d), inCurrentMonth: true });
    }
    const remaining = 42 - cells.length;
    for (let day = 1; day <= remaining; day += 1) {
      const d = new Date(viewYear, viewMonth + 1, day);
      cells.push({ date: d, key: toDateKey(d), inCurrentMonth: false });
    }
    return cells;
  }, [viewMonth, viewYear]);

  const selectedEvents = eventsByDate.get(selectedKey) ?? [];
  const selectedDateLabel = useMemo(() => {
    const d = fromDateKey(selectedKey);
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
      year: 'numeric',
    });
  }, [selectedKey]);

  const goPrevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const goNextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const goToday = () => {
    setViewYear(today.getFullYear());
    setViewMonth(today.getMonth());
    setSelectedKey(todayKey);
  };

  return (
    <AppShell>
      <div className="mx-auto max-w-7xl space-y-6">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-2 text-xs font-medium text-[var(--ink-secondary)]">
              <CalendarBlank size={14} weight="bold" className="text-[var(--brand)]" />
              <span>Shared Organization Calendar</span>
              {org && <span>· {org.name}</span>}
            </div>
            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-[var(--ink)]">
              Approved Events Calendar
            </h1>
            <p className="mt-0.5 text-sm text-[var(--ink-secondary)]">
              Every completed approval is automatically marked on its event date for all organization members.
            </p>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--success)]/30 bg-[var(--success-soft)] px-3 py-1.5 text-xs font-medium text-[var(--success)]">
              <CheckCircle size={14} weight="fill" />
              {approvedItems.length} Approved Event{approvedItems.length === 1 ? '' : 's'}
            </span>
          </div>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadData} />
        ) : (
          <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
            {/* Calendar Grid */}
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--line)] px-5 py-4">
                <div className="flex items-center gap-3">
                  <h2 className="text-lg font-semibold text-[var(--ink)]">
                    {MONTH_NAMES[viewMonth]} {viewYear}
                  </h2>
                  <span className="rounded-full bg-[var(--surface-subtle)] px-2.5 py-0.5 text-xs font-medium text-[var(--ink-secondary)]">
                    {totalInViewMonth} this month
                  </span>
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={goPrevMonth}
                    aria-label="Previous month"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
                  >
                    <CaretLeft size={16} weight="bold" />
                  </button>
                  <button
                    type="button"
                    onClick={goToday}
                    className="h-8 rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)] transition-colors"
                  >
                    Today
                  </button>
                  <button
                    type="button"
                    onClick={goNextMonth}
                    aria-label="Next month"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--line)] bg-[var(--surface)] text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
                  >
                    <CaretRight size={16} weight="bold" />
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-7 border-b border-[var(--line)] bg-[var(--surface-subtle)]">
                {WEEKDAYS.map((day) => (
                  <div
                    key={day}
                    className="py-2.5 text-center text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]"
                  >
                    {day}
                  </div>
                ))}
              </div>

              <div className="grid grid-cols-7 divide-x divide-y divide-[var(--line)]">
                {calendarCells.map((cell) => {
                  const dayEvents = eventsByDate.get(cell.key) ?? [];
                  const isToday = cell.key === todayKey;
                  const isSelected = cell.key === selectedKey;

                  return (
                    <div
                      key={cell.key}
                      role="button"
                      tabIndex={0}
                      onClick={() => setSelectedKey(cell.key)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          setSelectedKey(cell.key);
                        }
                      }}
                      className={`min-h-[96px] sm:min-h-[112px] p-2 text-left transition-colors cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)] ${
                        isSelected
                          ? 'bg-[var(--brand-soft)]/50'
                          : cell.inCurrentMonth
                          ? 'bg-[var(--surface)] hover:bg-[var(--surface-subtle)]/60'
                          : 'bg-[var(--surface-subtle)]/40 text-[var(--ink-muted)]'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded-full text-xs font-semibold ${
                            isToday
                              ? 'bg-[var(--brand)] text-white'
                              : cell.inCurrentMonth
                              ? 'text-[var(--ink)]'
                              : 'text-[var(--ink-muted)]'
                          }`}
                        >
                          {cell.date.getDate()}
                        </span>
                        {dayEvents.length > 0 && (
                          <span className="text-[10px] font-semibold text-[var(--success)]">
                            {dayEvents.length}
                          </span>
                        )}
                      </div>

                      <div className="space-y-1">
                        {dayEvents.slice(0, 2).map((ev) => (
                          <Link
                            key={`${cell.key}-${ev.id}`}
                            to={`/org/${orgId}/approvals/${ev.id}`}
                            onClick={(e) => e.stopPropagation()}
                            title={`${ev.title} (${ev.request_code})`}
                            className="block truncate rounded-md border border-[var(--success)]/30 bg-[var(--success-soft)] px-1.5 py-0.5 text-[11px] font-medium text-[var(--success)] hover:border-[var(--brand)] hover:bg-[var(--brand-soft)] hover:text-[var(--brand)] transition-colors"
                          >
                            {ev.title}
                          </Link>
                        ))}
                        {dayEvents.length > 2 && (
                          <div className="px-1 text-[10px] font-medium text-[var(--ink-secondary)]">
                            +{dayEvents.length - 2} more
                          </div>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right Rail: Selected Day Agenda & Upcoming */}
            <aside className="space-y-4">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] space-y-4">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-[var(--ink-muted)]">
                    Selected Date
                  </div>
                  <h3 className="mt-1 text-base font-semibold text-[var(--ink)]">
                    {selectedDateLabel}
                  </h3>
                </div>

                {selectedEvents.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-[var(--line)] bg-[var(--surface-subtle)] p-4 text-center">
                    <p className="text-xs text-[var(--ink-secondary)]">
                      No approved events scheduled for this date.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {selectedEvents.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/org/${orgId}/approvals/${ev.id}`}
                        className="group block rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3.5 hover:border-[var(--brand)] hover:bg-[var(--surface)] transition-all"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono text-[11px] font-semibold text-[var(--brand)]">
                            {ev.request_code}
                          </span>
                          <span className="inline-flex items-center gap-1 rounded-full bg-[var(--success-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--success)]">
                            <CheckCircle size={11} weight="fill" />
                            Approved
                          </span>
                        </div>

                        <div className="mt-1.5 text-sm font-semibold text-[var(--ink)] group-hover:text-[var(--brand)] transition-colors">
                          {ev.title}
                        </div>

                        <div className="mt-2 space-y-1 text-xs text-[var(--ink-secondary)]">
                          <div className="flex items-center gap-1.5">
                            <MapPin size={13} className="shrink-0 text-[var(--ink-muted)]" />
                            <span className="truncate">{ev.venue}</span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <Tag size={13} className="shrink-0 text-[var(--ink-muted)]" />
                            <span className="truncate">
                              {ev.category_name || ev.event_type}
                            </span>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <User size={13} className="shrink-0 text-[var(--ink-muted)]" />
                            <span className="truncate">Owner: {ev.owner_name}</span>
                          </div>
                        </div>

                        <div className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-[var(--brand)]">
                          Open Approval
                          <ArrowRight size={13} weight="bold" />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>

              {unscheduledEvents.length > 0 && (
                <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)] space-y-3">
                  <div>
                    <h3 className="text-sm font-semibold text-[var(--ink)]">
                      Approved Without Exact Calendar Date
                    </h3>
                    <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                      These completed approvals have a non-standard or TBD event date.
                    </p>
                  </div>
                  <div className="space-y-2">
                    {unscheduledEvents.map((ev) => (
                      <Link
                        key={ev.id}
                        to={`/org/${orgId}/approvals/${ev.id}`}
                        className="flex items-center justify-between gap-2 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] px-3 py-2 text-xs hover:border-[var(--brand)] transition-colors"
                      >
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[var(--ink)]">
                            {ev.title}
                          </div>
                          <div className="text-[11px] text-[var(--ink-secondary)]">
                            {ev.event_date || 'TBD'} · {ev.request_code}
                          </div>
                        </div>
                        <ArrowRight size={14} className="shrink-0 text-[var(--brand)]" />
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </AppShell>
  );
}
