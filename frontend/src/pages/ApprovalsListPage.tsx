import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  ArrowsDownUp,
  FileText,
  MagnifyingGlass,
  Plus,
  X,
} from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { ApprovalStatusBadge } from '../components/ui/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import type {
  ApprovalCategory,
  ApprovalListItem,
  ApprovalStatus,
} from '../types/models';

const STATUS_FILTERS: { value: 'all' | ApprovalStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'changes_requested', label: 'Changes Requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export function ApprovalsListPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { organizations } = useAppState();
  const activeOrg = organizations.find((o) => o.id === orgId);

  const [approvals, setApprovals] = useState<ApprovalListItem[]>([]);
  const [categories, setCategories] = useState<ApprovalCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [sortBy, setSortBy] = useState<'updated_desc' | 'title_asc' | 'status'>('updated_desc');

  const [createOpen, setCreateOpen] = useState(false);
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('Technical Symposium');
  const [newDate, setNewDate] = useState('');
  const [newVenue, setNewVenue] = useState('');
  const [newOverview, setNewOverview] = useState('');
  const [submitNow, setSubmitNow] = useState(true);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const loadApprovals = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const [data, catList] = await Promise.all([
        api.approvals.list(orgId, {
          search: query.trim() || undefined,
          status: statusFilter,
          sort: sortBy,
        }),
        api.organizations.listApprovalCategories(orgId),
      ]);
      setApprovals(data);
      setCategories(catList);
      if (catList.length > 0 && !newCategoryId) {
        setNewCategoryId(catList[0].id);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load approval requests.'
      );
    } finally {
      setLoading(false);
    }
  }, [orgId, query, statusFilter, sortBy]);

  useEffect(() => {
    void loadApprovals();
  }, [loadApprovals]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!orgId) return;
    if (!newCategoryId) {
      setFormError('Please select an approval category.');
      return;
    }
    if (newTitle.trim().length < 3) {
      setFormError('Title must be at least 3 characters.');
      return;
    }
    setCreating(true);
    setFormError('');
    try {
      const created = await api.approvals.create(orgId, {
        title: newTitle.trim(),
        category_id: newCategoryId,
        event_type: newType.trim() || 'Institutional Event',
        event_date: newDate.trim() || 'TBD',
        venue: newVenue.trim() || 'Not specified',
        summary_json: {
          overview: newOverview.trim() || 'Not specified',
        },
        submit_immediately: submitNow,
      });
      setCreateOpen(false);
      navigate(`/org/${orgId}/approvals/${created.id}`);
    } catch (err) {
      setFormError(
        err instanceof Error ? err.message : 'Failed to create approval.'
      );
    } finally {
      setCreating(false);
    }
  };

  return (
    <AppShell>
      <div className="space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
              Approvals
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Persistent approval threads {activeOrg ? `for ${activeOrg.name}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setCreateOpen(true);
              setFormError('');
            }}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] active:scale-[0.98] transition"
          >
            <Plus size={16} weight="bold" />
            <span>New Approval</span>
          </button>
        </div>

        <div className="flex flex-col gap-3 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4 shadow-[var(--shadow-card)]">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="relative flex-1 max-w-md">
              <MagnifyingGlass
                size={16}
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-[var(--ink-muted)]"
              />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title, request ID, or owner..."
                aria-label="Search approvals"
                className="h-9 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface-subtle)] pl-9 pr-3 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:border-[var(--brand)] focus:bg-[var(--surface)] focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-2">
              <ArrowsDownUp size={15} className="text-[var(--ink-muted)]" />
              <label htmlFor="sort-approvals" className="sr-only">
                Sort approvals
              </label>
              <select
                id="sort-approvals"
                value={sortBy}
                onChange={(e) =>
                  setSortBy(e.target.value as 'updated_desc' | 'title_asc' | 'status')
                }
                className="h-9 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              >
                <option value="updated_desc">Sort: Recently Updated</option>
                <option value="title_asc">Sort: Title (A–Z)</option>
                <option value="status">Sort: Status</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {STATUS_FILTERS.map((f) => {
              const active = statusFilter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setStatusFilter(f.value)}
                  className={`h-7 rounded-full px-3 text-xs font-medium transition ${
                    active
                      ? 'bg-[var(--brand)] text-white'
                      : 'bg-[var(--surface-subtle)] text-[var(--ink-secondary)] hover:text-[var(--ink)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : error ? (
          <ErrorState
            title="Unable to load approvals"
            message={error}
            onRetry={() => void loadApprovals()}
          />
        ) : approvals.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} />}
            title="No approvals found"
            description="Create a new approval request or adjust your search and status filters."
            action={
              <button
                type="button"
                onClick={() => setCreateOpen(true)}
                className="h-9 rounded-xl bg-[var(--brand)] px-4 text-xs font-medium text-white hover:bg-[var(--brand-strong)]"
              >
                Create Approval
              </button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-5 py-3">Request</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Event Date</th>
                    <th className="px-4 py-3">Current Reviewer</th>
                    <th className="px-4 py-3">Last Updated</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {approvals.map((apr) => (
                    <tr
                      key={apr.id}
                      className="hover:bg-[var(--surface-subtle)]/70 transition-colors"
                    >
                      <td className="px-5 py-3.5">
                        <Link
                          to={`/org/${orgId}/approvals/${apr.id}`}
                          className="block group"
                        >
                          <div className="font-semibold text-[var(--ink)] group-hover:text-[var(--brand)] transition-colors">
                            {apr.title}
                          </div>
                          <div className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                            {apr.request_code} · {apr.event_type}
                          </div>
                        </Link>
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--ink)]">
                        {apr.owner_name}
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-[var(--ink)]">
                        {apr.event_date}
                      </td>
                      <td className="px-4 py-3.5 text-xs text-[var(--ink-secondary)]">
                        {apr.current_reviewer || '—'}
                      </td>
                      <td className="px-4 py-3.5 text-xs tabular-nums text-[var(--ink-muted)]">
                        {new Date(apr.updated_at).toLocaleDateString()}
                      </td>
                      <td className="px-5 py-3.5">
                        <ApprovalStatusBadge status={apr.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="divide-y divide-[var(--line)] md:hidden">
              {approvals.map((apr) => (
                <Link
                  key={apr.id}
                  to={`/org/${orgId}/approvals/${apr.id}`}
                  className="block p-4 hover:bg-[var(--surface-subtle)]/70"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="text-sm font-semibold text-[var(--ink)]">
                        {apr.title}
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                        {apr.request_code} · {apr.owner_name}
                      </div>
                    </div>
                    <ApprovalStatusBadge status={apr.status} />
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                    <span>Event: {apr.event_date}</span>
                    <span>{apr.current_reviewer || 'Finalized'}</span>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {createOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/35 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-labelledby="create-approval-title"
        >
          <div className="liquid-glass-strong w-full max-w-lg rounded-2xl p-6">
            <div className="flex items-center justify-between">
              <h2
                id="create-approval-title"
                className="text-base font-semibold text-[var(--ink)]"
              >
                Create Approval Request
              </h2>
              <button
                type="button"
                onClick={() => setCreateOpen(false)}
                aria-label="Close modal"
                className="rounded-lg p-1.5 text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)]"
              >
                <X size={18} />
              </button>
            </div>

            {formError && (
              <div className="mt-3">
                <InlineError message={formError} />
              </div>
            )}

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
              <div>
                <label
                  htmlFor="new-apr-category"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Approval Category (Required)
                </label>
                {categories.length === 0 ? (
                  <div className="rounded-xl border border-[color-mix(in_srgb,var(--warning)_35%,transparent)] bg-[var(--warning-soft)] px-3 py-2.5 text-xs text-[var(--warning)]">
                    No approval categories have been configured yet. An organization admin must create at least one category in{' '}
                    <Link
                      to={`/org/${orgId}/settings`}
                      className="font-semibold underline"
                    >
                      Organization Settings
                    </Link>
                    .
                  </div>
                ) : (
                  <>
                    <select
                      id="new-apr-category"
                      required
                      value={newCategoryId}
                      onChange={(e) => setNewCategoryId(e.target.value)}
                      className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                    >
                      <option value="">Select a category...</option>
                      {categories.map((cat) => (
                        <option key={cat.id} value={cat.id}>
                          {cat.name} ({cat.layers.length}{' '}
                          {cat.layers.length === 1 ? 'layer' : 'layers'})
                        </option>
                      ))}
                    </select>
                    {newCategoryId && (
                      <div className="mt-2 rounded-lg border border-[var(--line)] bg-[var(--surface-subtle)] px-3 py-2 text-[11px] text-[var(--ink-secondary)]">
                        Flow:{' '}
                        {categories
                          .find((c) => c.id === newCategoryId)
                          ?.layers.map(
                            (l) => `${l.layer_order}. ${l.layer_name} (${l.approver_name})`
                          )
                          .join(' → ')}
                      </div>
                    )}
                  </>
                )}
              </div>

              <div>
                <label
                  htmlFor="new-apr-title"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Event or Request Title
                </label>
                <input
                  id="new-apr-title"
                  type="text"
                  required
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                  placeholder="e.g., Annual Tech Symposium 2026"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-apr-type"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Event Type
                  </label>
                  <input
                    id="new-apr-type"
                    type="text"
                    value={newType}
                    onChange={(e) => setNewType(e.target.value)}
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-apr-date"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Proposed Event Date
                  </label>
                  <input
                    id="new-apr-date"
                    type="text"
                    value={newDate}
                    onChange={(e) => setNewDate(e.target.value)}
                    placeholder="e.g., 24-25 Jan 2026"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-apr-venue"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Venue
                </label>
                <input
                  id="new-apr-venue"
                  type="text"
                  value={newVenue}
                  onChange={(e) => setNewVenue(e.target.value)}
                  placeholder="e.g., Main Auditorium"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)]"
                />
              </div>

              <div>
                <label
                  htmlFor="new-apr-overview"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Overview
                </label>
                <textarea
                  id="new-apr-overview"
                  rows={3}
                  value={newOverview}
                  onChange={(e) => setNewOverview(e.target.value)}
                  placeholder="Describe the event objectives and key details..."
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)]"
                />
              </div>

              <label className="flex items-center gap-2 text-xs text-[var(--ink-secondary)] cursor-pointer">
                <input
                  type="checkbox"
                  checked={submitNow}
                  onChange={(e) => setSubmitNow(e.target.checked)}
                  className="h-4 w-4 accent-[var(--brand)]"
                />
                <span>Submit immediately into organization workflow</span>
              </label>

              <div className="flex items-center justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className="h-9 rounded-lg border border-[var(--line-strong)] bg-[var(--surface)] px-3.5 text-sm font-medium text-[var(--ink)]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={creating || categories.length === 0}
                  className="h-9 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {creating ? 'Creating...' : 'Create Approval'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
