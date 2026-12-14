import { useMemo, useState } from 'react';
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
import { ApprovalStatusBadge } from '../components/ui/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import type { ApprovalStatus } from '../types/models';

const STATUS_FILTERS: { value: 'all' | ApprovalStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'changes_requested', label: 'Changes Requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

export function ApprovalsListPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const { approvals, organizations, createApproval } = useAppState();

  const activeOrg =
    organizations.find((o) => o.id === orgId) ?? organizations[0];

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'title' | 'status'>('newest');
  const [createOpen, setCreateOpen] = useState(false);

  // Create modal fields
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('Technical Workshop');
  const [newDate, setNewDate] = useState('28 Feb 2026');
  const [newVenue, setNewVenue] = useState('');
  const [newBudget, setNewBudget] = useState('');
  const [newOverview, setNewOverview] = useState('');
  const [formError, setFormError] = useState('');

  const orgApprovals = useMemo(() => {
    const base = approvals.filter((a) => a.orgId === activeOrg.id);
    const filtered = base.filter((a) => {
      const matchesStatus = statusFilter === 'all' || a.status === statusFilter;
      const q = query.trim().toLowerCase();
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.requestCode.toLowerCase().includes(q) ||
        a.ownerName.toLowerCase().includes(q);
      return matchesStatus && matchesQuery;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'status') return a.status.localeCompare(b.status);
      return b.requestCode.localeCompare(a.requestCode);
    });
  }, [approvals, activeOrg.id, statusFilter, query, sortBy]);

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newTitle.trim()) {
      setFormError('Please enter an approval title.');
      return;
    }
    const created = createApproval({
      orgId: activeOrg.id,
      title: newTitle,
      eventType: newType,
      eventDate: newDate,
      venue: newVenue,
      budgetEstimate: Number(newBudget) || 0,
      overview: newOverview,
    });
    setCreateOpen(false);
    setNewTitle('');
    setNewVenue('');
    setNewBudget('');
    setNewOverview('');
    setFormError('');
    navigate(`/org/${activeOrg.id}/approvals/${created.id}`);
  };

  return (
    <AppShell>
      <div className="space-y-5">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
              Approvals
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Persistent approval threads for {activeOrg.name}
            </p>
          </div>
          <button
            type="button"
            onClick={() => setCreateOpen(true)}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] active:scale-[0.98] transition"
          >
            <Plus size={16} weight="bold" />
            <span>New Approval</span>
          </button>
        </div>

        {/* Search, Filter & Sort Toolbar */}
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
                  setSortBy(e.target.value as 'newest' | 'title' | 'status')
                }
                className="h-9 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-xs font-medium text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
              >
                <option value="newest">Sort: Request ID (Newest)</option>
                <option value="title">Sort: Title (A–Z)</option>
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

        {/* List / Table */}
        {orgApprovals.length === 0 ? (
          <EmptyState
            icon={<FileText size={22} />}
            title="No matching approvals"
            description="Adjust your search query or status filter, or create a new demo approval request."
            action={
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  setStatusFilter('all');
                }}
                className="h-9 rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-4 text-xs font-medium text-[var(--ink)] hover:bg-[var(--surface-subtle)]"
              >
                Clear filters
              </button>
            }
          />
        ) : (
          <div className="overflow-hidden rounded-2xl border border-[var(--line)] bg-[var(--surface)] shadow-[var(--shadow-card)]">
            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--line)] bg-[var(--surface-subtle)] text-xs font-medium text-[var(--ink-secondary)]">
                  <tr>
                    <th className="px-5 py-3">Request</th>
                    <th className="px-4 py-3">Owner</th>
                    <th className="px-4 py-3">Submitted</th>
                    <th className="px-4 py-3">Event Date</th>
                    <th className="px-4 py-3">Current Reviewer</th>
                    <th className="px-5 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--line)]">
                  {orgApprovals.map((apr) => {
                    const current = apr.steps.find(
                      (s) =>
                        s.status === 'current' ||
                        s.status === 'changes_requested'
                    );
                    return (
                      <tr
                        key={apr.id}
                        className="hover:bg-[var(--surface-subtle)]/70 transition-colors"
                      >
                        <td className="px-5 py-3.5">
                          <Link
                            to={`/org/${activeOrg.id}/approvals/${apr.id}`}
                            className="block group"
                          >
                            <div className="font-semibold text-[var(--ink)] group-hover:text-[var(--brand)] transition-colors">
                              {apr.title}
                            </div>
                            <div className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                              {apr.requestCode} · {apr.eventType}
                            </div>
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--ink)]">
                          {apr.ownerName}
                        </td>
                        <td className="px-4 py-3.5 text-xs tabular-nums text-[var(--ink-secondary)]">
                          {apr.submittedAt}
                        </td>
                        <td className="px-4 py-3.5 text-xs tabular-nums text-[var(--ink)]">
                          {apr.eventDate}
                        </td>
                        <td className="px-4 py-3.5 text-xs text-[var(--ink-secondary)]">
                          {current
                            ? `${current.reviewerName} (${current.reviewerRole})`
                            : 'Completed'}
                        </td>
                        <td className="px-5 py-3.5">
                          <ApprovalStatusBadge status={apr.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Mobile Cards */}
            <div className="divide-y divide-[var(--line)] md:hidden">
              {orgApprovals.map((apr) => {
                const current = apr.steps.find(
                  (s) =>
                    s.status === 'current' || s.status === 'changes_requested'
                );
                return (
                  <Link
                    key={apr.id}
                    to={`/org/${activeOrg.id}/approvals/${apr.id}`}
                    className="block p-4 hover:bg-[var(--surface-subtle)]/70"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-[var(--ink)]">
                          {apr.title}
                        </div>
                        <div className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                          {apr.requestCode} · {apr.ownerName}
                        </div>
                      </div>
                      <ApprovalStatusBadge status={apr.status} />
                    </div>
                    <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-xs text-[var(--ink-secondary)]">
                      <span>Event: {apr.eventDate}</span>
                      <span>
                        {current ? `Stage: ${current.reviewerRole}` : 'Finalized'}
                      </span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Create Approval Modal */}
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
                Create Demo Approval Request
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

            <form onSubmit={handleCreate} className="mt-4 space-y-3.5">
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
                  value={newTitle}
                  onChange={(e) => {
                    setNewTitle(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="e.g., Spring Open Source Summit 2026"
                  className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
                {formError && (
                  <p className="mt-1 text-xs text-[var(--danger)]">{formError}</p>
                )}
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
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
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
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="new-apr-venue"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Venue (optional)
                  </label>
                  <input
                    id="new-apr-venue"
                    type="text"
                    value={newVenue}
                    onChange={(e) => setNewVenue(e.target.value)}
                    placeholder="e.g., Seminar Hall B"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
                <div>
                  <label
                    htmlFor="new-apr-budget"
                    className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                  >
                    Estimated Budget (INR)
                  </label>
                  <input
                    id="new-apr-budget"
                    type="number"
                    min="0"
                    value={newBudget}
                    onChange={(e) => setNewBudget(e.target.value)}
                    placeholder="e.g., 45000"
                    className="h-10 w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="new-apr-overview"
                  className="block text-xs font-medium text-[var(--ink-secondary)] mb-1"
                >
                  Brief Overview
                </label>
                <textarea
                  id="new-apr-overview"
                  rows={3}
                  value={newOverview}
                  onChange={(e) => setNewOverview(e.target.value)}
                  placeholder="Describe the event objectives and key requirements..."
                  className="w-full rounded-xl border border-[var(--line-strong)] bg-[var(--surface)] px-3 py-2 text-sm text-[var(--ink)] focus:border-[var(--brand)] focus:outline-none"
                />
              </div>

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
                  className="h-9 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
                >
                  Create & Open Thread
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
