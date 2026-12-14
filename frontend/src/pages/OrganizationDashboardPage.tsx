import { Link, useParams } from 'react-router-dom';
import { ArrowRight, Clock, FileText, Plus } from '@phosphor-icons/react';
import { AppShell } from '../components/layout/AppShell';
import { ApprovalStatusBadge } from '../components/ui/StatusBadge';
import { useAppState } from '../context/AppStateContext';

export function OrganizationDashboardPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { user, organizations, approvals } = useAppState();

  const activeOrg =
    organizations.find((o) => o.id === orgId) ?? organizations[0];
  const orgApprovals = approvals.filter((a) => a.orgId === activeOrg.id);

  const pendingApprovals = orgApprovals.filter(
    (a) =>
      a.status === 'submitted' ||
      a.status === 'under_review' ||
      a.status === 'changes_requested'
  );

  const assignedToMe = orgApprovals.filter((a) =>
    a.steps.some(
      (s) =>
        (s.status === 'current' || s.status === 'changes_requested') &&
        s.reviewerName === user.name
    )
  );

  const approvedCount = orgApprovals.filter((a) => a.status === 'approved').length;

  return (
    <AppShell>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <div className="text-xs font-medium text-[var(--ink-muted)]">
              {activeOrg.institution} · {activeOrg.type}
            </div>
            <h1 className="mt-1 text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
              {activeOrg.name}
            </h1>
            <p className="mt-1 max-w-2xl text-sm text-[var(--ink-secondary)]">
              {activeOrg.description}
            </p>
          </div>
          <Link
            to={`/org/${activeOrg.id}/approvals`}
            className="inline-flex h-10 items-center gap-2 rounded-xl bg-[var(--brand)] px-4 text-sm font-medium text-white hover:bg-[var(--brand-strong)]"
          >
            <Plus size={16} weight="bold" />
            <span>Open Approvals</span>
          </Link>
        </div>

        {/* Summary Strip */}
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--ink-muted)]">Total Threads</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--ink)]">
              {orgApprovals.length}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--ink-muted)]">Active / Pending</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--brand)]">
              {pendingApprovals.length}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--ink-muted)]">Assigned to You</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--warning)]">
              {assignedToMe.length}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-4">
            <div className="text-xs text-[var(--ink-muted)]">Approved</div>
            <div className="mt-1 text-2xl font-semibold tabular-nums text-[var(--success)]">
              {approvedCount}
            </div>
          </div>
        </div>

        {/* Assigned to Me + Recent Approvals */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 shadow-[var(--shadow-card)]">
            <div className="flex items-center justify-between border-b border-[var(--line)] pb-3">
              <h2 className="text-sm font-semibold text-[var(--ink)]">
                Assigned to {user.name}
              </h2>
              <span className="text-xs tabular-nums text-[var(--ink-muted)]">
                {assignedToMe.length} awaiting action
              </span>
            </div>
            {assignedToMe.length === 0 ? (
              <p className="py-6 text-xs text-[var(--ink-muted)]">
                No approvals currently require your sign-off in this organization.
              </p>
            ) : (
              <div className="divide-y divide-[var(--line)]">
                {assignedToMe.map((apr) => (
                  <Link
                    key={apr.id}
                    to={`/org/${activeOrg.id}/approvals/${apr.id}`}
                    className="flex items-center justify-between gap-3 py-3.5 hover:opacity-85 transition-opacity"
                  >
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold text-[var(--ink)]">
                        {apr.title}
                      </div>
                      <div className="mt-0.5 text-xs tabular-nums text-[var(--ink-muted)]">
                        {apr.requestCode} · Event {apr.eventDate}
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
                to={`/org/${activeOrg.id}/approvals`}
                className="text-xs font-medium text-[var(--brand)] hover:underline"
              >
                View all
              </Link>
            </div>
            <div className="divide-y divide-[var(--line)]">
              {orgApprovals.map((apr) => (
                <Link
                  key={apr.id}
                  to={`/org/${activeOrg.id}/approvals/${apr.id}`}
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
                        {apr.ownerName} · {apr.submittedAt}
                      </div>
                    </div>
                  </div>
                  <ApprovalStatusBadge status={apr.status} />
                </Link>
              ))}
            </div>
          </section>
        </div>
      </div>
    </AppShell>
  );
}
