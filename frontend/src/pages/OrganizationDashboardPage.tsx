import { useQuery } from '@tanstack/react-query';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, FileText, Plus } from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { ErrorState } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { ApprovalStatusBadge } from '../components/ui/StatusBadge';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import { prefetchApprovalDetail } from '../lib/queryClient';

export function OrganizationDashboardPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { user, organizations } = useAppState();

  const cachedOrg = organizations.find((o) => o.id === orgId);

  const orgQuery = useQuery({
    queryKey: ['org', orgId],
    queryFn: () => api.organizations.get(orgId!),
    enabled: Boolean(orgId),
    initialData: cachedOrg,
  });

  const approvalsQuery = useQuery({
    queryKey: ['org-approvals', orgId, '', 'all', 'updated_desc'],
    queryFn: () =>
      api.approvals.list(orgId!, {
        search: undefined,
        status: 'all',
        sort: 'updated_desc',
      }),
    enabled: Boolean(orgId),
  });

  const org = orgQuery.data ?? cachedOrg ?? null;
  const approvals = approvalsQuery.data ?? [];
  const loading = (!org && orgQuery.isLoading) || (approvalsQuery.isLoading && !approvalsQuery.data);
  const error =
    orgQuery.error instanceof Error
      ? orgQuery.error.message
      : approvalsQuery.error instanceof Error
        ? approvalsQuery.error.message
        : null;

  const loadDashboard = async () => {
    await Promise.all([orgQuery.refetch(), approvalsQuery.refetch()]);
  };

  const pendingApprovals = approvals.filter(
    (a) =>
      a.status === 'submitted' ||
      a.status === 'under_review' ||
      a.status === 'changes_requested'
  );
  const approvedCount = approvals.filter((a) => a.status === 'approved').length;
  const rejectedCount = approvals.filter((a) => a.status === 'rejected').length;

  return (
    <AppShell>
      {loading ? (
        <CardGridSkeleton count={4} />
      ) : error ? (
        <ErrorState
          title="Unable to load organization dashboard"
          message={error}
          onRetry={() => void loadDashboard()}
        />
      ) : org ? (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="text-xs font-medium text-[var(--ink-muted)]">
                {org.institution} · {org.org_type}
              </div>
              <h1 className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
                {org.name}
              </h1>
              {org.description && (
                <p className="mt-1 max-w-2xl text-sm text-[var(--ink-secondary)]">
                  {org.description}
                </p>
              )}
            </div>
            <Link
              to={`/org/${org.id}/approvals`}
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
            >
              <Plus size={16} weight="bold" />
              <span>Open Approvals</span>
            </Link>
          </div>

          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="text-xs text-[var(--ink-muted)]">Total Threads</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--ink)]">
                {approvals.length}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="text-xs text-[var(--ink-muted)]">Pending Review</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--brand)]">
                {pendingApprovals.length}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="text-xs text-[var(--ink-muted)]">Approved</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--success)]">
                {approvedCount}
              </div>
            </div>
            <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <div className="text-xs text-[var(--ink-muted)]">Rejected</div>
              <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--danger)]">
                {rejectedCount}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  Awaiting Action ({user?.full_name})
                </h2>
                <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                  {pendingApprovals.length} active
                </span>
              </div>
              {pendingApprovals.length === 0 ? (
                <p className="py-6 text-xs text-[var(--ink-muted)]">
                  No pending approvals in this organization.
                </p>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {pendingApprovals.slice(0, 5).map((apr) => (
                    <Link
                      key={apr.id}
                      to={`/org/${org.id}/approvals/${apr.id}`}
                      onMouseEnter={() => prefetchApprovalDetail(apr.id)}
                      onFocus={() => prefetchApprovalDetail(apr.id)}
                      className="flex items-center justify-between gap-3 py-3.5 hover:opacity-85 transition-opacity"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-sm font-semibold text-[var(--ink)]">
                          {apr.title}
                        </div>
                        <div className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                          {apr.request_code} · Event {apr.event_date}
                        </div>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[var(--brand-soft)] px-2.5 py-1 text-xs font-medium text-[var(--brand)]">
                        <span>Review</span>
                        <ArrowRight size={12} />
                      </span>
                    </Link>
                  ))}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
              <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
                <h2 className="text-sm font-semibold text-[var(--ink)]">
                  Recently Updated Approvals
                </h2>
                <Link
                  to={`/org/${org.id}/approvals`}
                  className="text-xs font-medium text-[var(--brand)] hover:underline"
                >
                  View all
                </Link>
              </div>
              {approvals.length === 0 ? (
                <p className="py-6 text-xs text-[var(--ink-muted)]">
                  No approval requests have been created yet.
                </p>
              ) : (
                <div className="divide-y divide-[var(--line)]">
                  {approvals.slice(0, 5).map((apr) => (
                    <Link
                      key={apr.id}
                      to={`/org/${org.id}/approvals/${apr.id}`}
                      onMouseEnter={() => prefetchApprovalDetail(apr.id)}
                      onFocus={() => prefetchApprovalDetail(apr.id)}
                      className="flex items-center justify-between gap-3 py-3.5 hover:opacity-85 transition-opacity"
                    >
                      <div className="flex min-w-0 items-center gap-3">
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[var(--surface-subtle)] text-[var(--ink-secondary)]">
                          {apr.status === 'approved' ? (
                            <FileText size={16} />
                          ) : (
                            <Clock size={16} />
                          )}
                        </span>
                        <div className="min-w-0">
                          <div className="truncate text-sm font-medium text-[var(--ink)]">
                            {apr.title}
                          </div>
                          <div className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                            {apr.owner_name} · {new Date(apr.updated_at).toLocaleDateString()}
                          </div>
                        </div>
                      </div>
                      <ApprovalStatusBadge status={apr.status} />
                    </Link>
                  ))}
                </div>
              )}
            </section>
          </div>
        </div>
      ) : null}
    </AppShell>
  );
}
