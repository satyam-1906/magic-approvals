import { useEffect, useRef, useState } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { AnimatePresence, LayoutGroup, motion } from 'motion/react';
import {
  ArrowsDownUp,
  Check,
  FileText,
  FunnelSimple,
  MagnifyingGlass,
  Plus,
  X,
} from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { CustomDatePicker } from '../components/ui/CustomDatePicker';
import { CustomSelect } from '../components/ui/CustomSelect';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorState, InlineError } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { ApprovalStatusBadge } from '../components/ui/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import { prefetchApprovalDetail } from '../lib/queryClient';
import type {
  ApprovalStatus,
  DocumentExtractionResult,
} from '../types/models';

const STATUS_FILTERS: { value: 'all' | ApprovalStatus; label: string }[] = [
  { value: 'all', label: 'All' },
  { value: 'draft', label: 'Draft' },
  { value: 'under_review', label: 'Under Review' },
  { value: 'changes_requested', label: 'Changes Requested' },
  { value: 'approved', label: 'Approved' },
  { value: 'rejected', label: 'Rejected' },
];

const SORT_OPTIONS: {
  value: 'updated_desc' | 'title_asc' | 'status';
  label: string;
}[] = [
  { value: 'updated_desc', label: 'Recently Updated' },
  { value: 'title_asc', label: 'Title (A–Z)' },
  { value: 'status', label: 'Status' },
];

const MORPH_SPRING = {
  type: 'spring' as const,
  stiffness: 320,
  damping: 21,
  mass: 0.9,
};

export function ApprovalsListPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { organizations } = useAppState();
  const activeOrg = organizations.find((o) => o.id === orgId);

  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ApprovalStatus>('all');
  const [sortBy, setSortBy] = useState<'updated_desc' | 'title_asc' | 'status'>('updated_desc');
  const [searchOpen, setSearchOpen] = useState(false);
  const [filterMenuOpen, setFilterMenuOpen] = useState(false);
  const [sortMenuOpen, setSortMenuOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);
  const filterMenuRef = useRef<HTMLDivElement | null>(null);
  const sortMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (searchOpen) {
      const id = window.setTimeout(() => searchInputRef.current?.focus(), 40);
      return () => window.clearTimeout(id);
    }
  }, [searchOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      if (filterMenuOpen && filterMenuRef.current && !filterMenuRef.current.contains(target)) {
        setFilterMenuOpen(false);
      }
      if (sortMenuOpen && sortMenuRef.current && !sortMenuRef.current.contains(target)) {
        setSortMenuOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setFilterMenuOpen(false);
        setSortMenuOpen(false);
        if (!query.trim()) setSearchOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [filterMenuOpen, sortMenuOpen, query]);

  const [createOpen, setCreateOpen] = useState(false);
  const [newCategoryId, setNewCategoryId] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newType, setNewType] = useState('Technical Symposium');
  const [newDate, setNewDate] = useState('');
  const [newVenue, setNewVenue] = useState('');
  const [newOverview, setNewOverview] = useState('');
  const [newFinanceRequired, setNewFinanceRequired] = useState(false);
  const [pendingDocFile, setPendingDocFile] = useState<File | null>(null);
  const [extractingDoc, setExtractingDoc] = useState(false);
  const [extractNotice, setExtractNotice] = useState('');
  const [extractedExtras, setExtractedExtras] = useState<DocumentExtractionResult | null>(null);
  const [creating, setCreating] = useState(false);
  const [formError, setFormError] = useState('');

  const trimmedQuery = query.trim();

  const approvalsQuery = useQuery({
    queryKey: ['org-approvals', orgId, trimmedQuery, statusFilter, sortBy],
    queryFn: () =>
      api.approvals.list(orgId!, {
        search: trimmedQuery || undefined,
        status: statusFilter,
        sort: sortBy,
      }),
    enabled: Boolean(orgId),
  });

  const categoriesQuery = useQuery({
    queryKey: ['org-categories', orgId],
    queryFn: () => api.organizations.listApprovalCategories(orgId!),
    enabled: Boolean(orgId),
  });

  const approvals = approvalsQuery.data ?? [];
  const categories = categoriesQuery.data ?? [];
  const loading = approvalsQuery.isLoading && !approvalsQuery.data;
  const error =
    approvalsQuery.error instanceof Error
      ? approvalsQuery.error.message
      : categoriesQuery.error instanceof Error
        ? categoriesQuery.error.message
        : null;

  useEffect(() => {
    if (categories.length > 0 && !newCategoryId) {
      setNewCategoryId(categories[0].id);
    }
  }, [categories, newCategoryId]);

  const loadApprovals = async () => {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ['org-approvals', orgId] }),
      qc.invalidateQueries({ queryKey: ['org-categories', orgId] }),
    ]);
  };

  const handlePickDocumentForAutofill = async (
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPendingDocFile(file);
    setExtractingDoc(true);
    setExtractNotice('');
    setFormError('');
    try {
      const res = await api.approvals.extractDocument(file);
      setExtractedExtras(res);
      if (!newTitle.trim() && res.event_details.title) {
        setNewTitle(res.event_details.title);
      }
      if (
        (!newType.trim() || newType === 'Technical Symposium') &&
        res.event_details.event_type
      ) {
        setNewType(res.event_details.event_type);
      }
      if (!newDate.trim() && res.event_details.event_date) {
        setNewDate(res.event_details.event_date);
      }
      if (!newVenue.trim() && res.event_details.venue) {
        setNewVenue(res.event_details.venue);
      }
      if (!newOverview.trim() && res.summary.overview) {
        setNewOverview(res.summary.overview);
      }
      const reqCount = res.requirements?.length ?? 0;
      setExtractNotice(
        res.model_used
          ? `Extracted empty fields & ${reqCount} requirements using ${res.model_used}.`
          : 'Document attached. Fill any remaining details below.'
      );
    } catch {
      setExtractNotice('Document attached (auto-extraction unavailable).');
    } finally {
      setExtractingDoc(false);
    }
  };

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
      const summaryPayload: Record<string, unknown> = {
        ...(extractedExtras?.summary ?? {}),
        overview:
          newOverview.trim() ||
          extractedExtras?.summary?.overview ||
          'Not specified',
      };
      const created = await api.approvals.create(orgId, {
        title: newTitle.trim(),
        category_id: newCategoryId,
        event_type: newType.trim() || 'Institutional Event',
        event_date: newDate.trim() || 'TBD',
        venue: newVenue.trim() || 'Not specified',
        summary_json: summaryPayload,
        important_dates: extractedExtras?.important_dates ?? [],
        finance_required: newFinanceRequired,
        submit_immediately: false,
      });
      if (pendingDocFile) {
        await api.approvals.uploadDocument(created.id, pendingDocFile).catch(() => undefined);
      }
      if (extractedExtras?.requirements?.length && !pendingDocFile) {
        for (const req of extractedExtras.requirements) {
          await api.approvals.addRequirement(created.id, req).catch(() => undefined);
        }
      }
      setNewFinanceRequired(false);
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

        <LayoutGroup>
          <div className="relative z-20 flex flex-wrap items-center justify-between gap-2.5 rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-3.5 shadow-[var(--shadow-card)]">
            <div className="flex min-w-0 flex-1 items-center">
              <AnimatePresence mode="popLayout" initial={false}>
                {searchOpen || query.length > 0 ? (
                  <motion.div
                    key="search-bar"
                    layoutId="approvals-search-morph"
                    transition={MORPH_SPRING}
                    className="relative flex h-9 w-full max-w-md items-center rounded-xl border border-[var(--brand)] bg-[var(--surface)] shadow-xs"
                  >
                    <MagnifyingGlass
                      size={16}
                      className="pointer-events-none ml-3 shrink-0 text-[var(--brand)]"
                    />
                    <input
                      ref={searchInputRef}
                      type="search"
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      onBlur={() => {
                        if (!query.trim()) setSearchOpen(false);
                      }}
                      placeholder="Search by title, request ID, or owner..."
                      aria-label="Search approvals"
                      className="h-full w-full bg-transparent px-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--ink-muted)] focus:outline-none"
                    />
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        setQuery('');
                        setSearchOpen(false);
                      }}
                      aria-label="Close search"
                      className="mr-1.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)] transition-colors"
                    >
                      <X size={13} weight="bold" />
                    </button>
                  </motion.div>
                ) : (
                  <motion.button
                    key="search-button"
                    type="button"
                    layoutId="approvals-search-morph"
                    transition={MORPH_SPRING}
                    onClick={() => setSearchOpen(true)}
                    className="inline-flex h-9 items-center gap-2 rounded-xl border border-[var(--line-strong)] bg-[var(--surface-subtle)] px-3.5 text-xs font-medium text-[var(--ink-secondary)] hover:border-[var(--brand)] hover:text-[var(--ink)] active:scale-[0.98] transition-colors"
                  >
                    <MagnifyingGlass size={15} weight="bold" />
                    <span>Search</span>
                  </motion.button>
                )}
              </AnimatePresence>
            </div>

            <div className="flex items-center gap-2">
              <div ref={filterMenuRef} className="relative">
                {/* Invisible sizer keeps exact button footprint in toolbar so nothing shifts */}
                <span
                  aria-hidden="true"
                  className="invisible pointer-events-none inline-flex h-9 items-center gap-2 whitespace-nowrap px-3 text-xs font-medium select-none"
                >
                  <FunnelSimple size={15} weight="bold" className="shrink-0" />
                  <span>
                    {statusFilter === 'all'
                      ? 'Filter'
                      : `Filter: ${STATUS_FILTERS.find((f) => f.value === statusFilter)?.label ?? 'All'}`}
                  </span>
                </span>

                <motion.div
                  layout
                  transition={{ layout: MORPH_SPRING }}
                  style={{ borderRadius: filterMenuOpen ? 16 : 12 }}
                  className={`absolute right-0 top-0 overflow-hidden border ${
                    filterMenuOpen
                      ? 'z-30 w-64 border-[var(--line-strong)] bg-[var(--surface)] p-2 shadow-lg'
                      : statusFilter !== 'all'
                        ? 'z-10 h-9 border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)] hover:border-[var(--brand)]'
                        : 'z-10 h-9 border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)]'
                  }`}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    {!filterMenuOpen ? (
                      <motion.button
                        key="filter-button"
                        type="button"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.12 }}
                        onClick={() => {
                          setFilterMenuOpen(true);
                          setSortMenuOpen(false);
                        }}
                        className="inline-flex h-9 items-center gap-2 whitespace-nowrap px-3 text-xs font-medium active:scale-[0.98] transition-transform"
                      >
                        <FunnelSimple size={15} weight="bold" className="shrink-0" />
                        <span>
                          {statusFilter === 'all'
                            ? 'Filter'
                            : `Filter: ${STATUS_FILTERS.find((f) => f.value === statusFilter)?.label ?? 'All'}`}
                        </span>
                      </motion.button>
                    ) : (
                      <motion.div
                        key="filter-menu"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.14 }}
                      >
                        <div className="flex items-center justify-between px-2 py-1.5 border-b border-[var(--line)] mb-1.5">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                            <FunnelSimple size={13} weight="bold" />
                            Filter by status
                          </span>
                          <button
                            type="button"
                            onClick={() => setFilterMenuOpen(false)}
                            aria-label="Close filter menu"
                            className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                          >
                            <X size={12} weight="bold" />
                          </button>
                        </div>
                        <div className="flex flex-wrap gap-1.5 p-1">
                          {STATUS_FILTERS.map((f) => {
                            const active = statusFilter === f.value;
                            return (
                              <button
                                key={f.value}
                                type="button"
                                onClick={() => {
                                  setStatusFilter(f.value);
                                  setFilterMenuOpen(false);
                                }}
                                className={`relative h-7 rounded-full px-3 text-xs font-medium transition-colors ${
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
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>

              <div ref={sortMenuRef} className="relative">
                {/* Invisible sizer keeps exact button footprint in toolbar so nothing shifts */}
                <span
                  aria-hidden="true"
                  className="invisible pointer-events-none inline-flex h-9 items-center gap-2 whitespace-nowrap px-3 text-xs font-medium select-none"
                >
                  <ArrowsDownUp size={15} className="shrink-0" />
                  <span>
                    Sort: {SORT_OPTIONS.find((s) => s.value === sortBy)?.label ?? 'Recently Updated'}
                  </span>
                </span>

                <motion.div
                  layout
                  transition={{ layout: MORPH_SPRING }}
                  style={{ borderRadius: sortMenuOpen ? 16 : 12 }}
                  className={`absolute right-0 top-0 overflow-hidden border ${
                    sortMenuOpen
                      ? 'z-30 w-56 border-[var(--line-strong)] bg-[var(--surface)] p-2 shadow-lg'
                      : 'z-10 h-9 border-[var(--line-strong)] bg-[var(--surface)] text-[var(--ink)] hover:border-[var(--brand)]'
                  }`}
                >
                  <AnimatePresence mode="popLayout" initial={false}>
                    {!sortMenuOpen ? (
                      <motion.button
                        key="sort-button"
                        type="button"
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        exit={{ opacity: 0 }}
                        transition={{ duration: 0.12 }}
                        onClick={() => {
                          setSortMenuOpen(true);
                          setFilterMenuOpen(false);
                        }}
                        className="inline-flex h-9 items-center gap-2 whitespace-nowrap px-3 text-xs font-medium active:scale-[0.98] transition-transform"
                      >
                        <ArrowsDownUp size={15} className="shrink-0 text-[var(--ink-muted)]" />
                        <span>
                          Sort: {SORT_OPTIONS.find((s) => s.value === sortBy)?.label ?? 'Recently Updated'}
                        </span>
                      </motion.button>
                    ) : (
                      <motion.div
                        key="sort-menu"
                        initial={{ opacity: 0, scale: 0.96 }}
                        animate={{ opacity: 1, scale: 1 }}
                        exit={{ opacity: 0, scale: 0.96 }}
                        transition={{ duration: 0.14 }}
                      >
                        <div className="flex items-center justify-between px-2 py-1.5 border-b border-[var(--line)] mb-1">
                          <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-[var(--ink-muted)]">
                            <ArrowsDownUp size={13} />
                            Sort approvals
                          </span>
                          <button
                            type="button"
                            onClick={() => setSortMenuOpen(false)}
                            aria-label="Close sort menu"
                            className="inline-flex h-5 w-5 items-center justify-center rounded-md text-[var(--ink-muted)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]"
                          >
                            <X size={12} weight="bold" />
                          </button>
                        </div>
                        <div className="space-y-0.5">
                          {SORT_OPTIONS.map((opt) => {
                            const active = sortBy === opt.value;
                            return (
                              <button
                                key={opt.value}
                                type="button"
                                onClick={() => {
                                  setSortBy(opt.value);
                                  setSortMenuOpen(false);
                                }}
                                className={`flex w-full items-center justify-between rounded-xl px-2.5 py-2 text-xs font-medium transition-colors ${
                                  active
                                    ? 'bg-[var(--brand-soft)] text-[var(--brand)]'
                                    : 'text-[var(--ink-secondary)] hover:bg-[var(--surface-subtle)] hover:text-[var(--ink)]'
                                }`}
                              >
                                <span>{opt.label}</span>
                                {active && <Check size={14} weight="bold" />}
                              </button>
                            );
                          })}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </motion.div>
              </div>
            </div>
          </div>
        </LayoutGroup>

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
                          onMouseEnter={() => prefetchApprovalDetail(apr.id)}
                          onFocus={() => prefetchApprovalDetail(apr.id)}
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
                    <CustomSelect
                      id="new-apr-category"
                      ariaLabel="Approval Category"
                      value={newCategoryId}
                      onChange={setNewCategoryId}
                      placeholder="Select a category..."
                      triggerClassName="h-10 rounded-xl px-3 text-sm"
                      options={categories.map((cat) => ({
                        value: cat.id,
                        label: `${cat.name} (${cat.layers.length} ${cat.layers.length === 1 ? 'layer' : 'layers'})`,
                      }))}
                    />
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
                <label className="block text-xs font-medium text-[var(--ink-secondary)] mb-1">
                  Approval Document (Auto-fill Empty Fields)
                </label>
                <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-dashed border-[var(--line-strong)] bg-[var(--surface-subtle)] px-3 py-2.5 text-xs text-[var(--ink-secondary)] hover:border-[var(--brand)]">
                  <span className="truncate">
                    {extractingDoc
                      ? 'Extracting details with Gemini VLM...'
                      : pendingDocFile
                        ? pendingDocFile.name
                        : 'Upload PDF or Image to auto-extract details & requirements'}
                  </span>
                  {extractingDoc ? (
                    <span className="h-3.5 w-3.5 shrink-0 animate-spin rounded-full border-2 border-[var(--brand)] border-t-transparent" />
                  ) : (
                    <span className="shrink-0 font-semibold text-[var(--brand)]">Browse</span>
                  )}
                  <input
                    type="file"
                    accept="application/pdf,image/png,image/jpeg"
                    onChange={handlePickDocumentForAutofill}
                    disabled={extractingDoc}
                    className="sr-only"
                  />
                </label>
                {extractNotice && (
                  <p className="mt-1 text-[11px] font-medium text-[var(--brand)]">
                    {extractNotice}
                  </p>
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
                  <CustomDatePicker
                    id="new-apr-date"
                    value={newDate}
                    onChange={setNewDate}
                    placeholder="Select event date"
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

              <label className="flex items-start gap-2.5 rounded-xl border border-[var(--line)] bg-[var(--surface-subtle)] p-3 cursor-pointer select-none">
                <input
                  type="checkbox"
                  checked={newFinanceRequired}
                  onChange={(e) => setNewFinanceRequired(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-[var(--line)] accent-[var(--brand)]"
                />
                <span className="space-y-0.5">
                  <span className="block text-xs font-semibold text-[var(--ink)]">
                    Finance Required
                  </span>
                  <span className="block text-[11px] text-[var(--ink-muted)]">
                    Requires uploading bills &amp; receipts for finance verification alongside the post-event report.
                  </span>
                </span>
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
                  className="inline-flex h-9 items-center gap-2 rounded-lg bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)] disabled:opacity-60"
                >
                  {creating && (
                    <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white border-t-transparent" />
                  )}
                  <span>{creating ? 'Creating...' : 'Create Approval'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AppShell>
  );
}
