import { useParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { useAppState } from '../context/AppStateContext';

export function OrganizationMetricsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { organizations, approvals } = useAppState();

  const activeOrg =
    organizations.find((o) => o.id === orgId) ?? organizations[0];
  const orgApprovals = approvals.filter((a) => a.orgId === activeOrg.id);

  const total = orgApprovals.length;
  const pending = orgApprovals.filter(
    (a) => a.status === 'submitted' || a.status === 'under_review'
  ).length;
  const changesRequested = orgApprovals.filter(
    (a) => a.status === 'changes_requested'
  ).length;
  const approved = orgApprovals.filter((a) => a.status === 'approved').length;
  const rejected = orgApprovals.filter((a) => a.status === 'rejected').length;

  const completionRate =
    total > 0 ? Math.round((approved / total) * 100) : 0;

  const breakdown = [
    { label: 'Approved', count: approved, color: 'bg-[var(--success)]' },
    { label: 'Under Review / Submitted', count: pending, color: 'bg-[var(--brand)]' },
    { label: 'Changes Requested', count: changesRequested, color: 'bg-[var(--warning)]' },
    { label: 'Rejected', count: rejected, color: 'bg-[var(--danger)]' },
  ];

  return (
    <AppShell>
      <div className="space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
              Organization Metrics
            </h1>
            <p className="mt-1 text-sm text-[var(--ink-secondary)]">
              Operational throughput for {activeOrg.name}
            </p>
          </div>
          <span className="rounded-lg border border-[var(--line)] bg-[var(--surface)] px-3 py-1 text-xs font-medium text-[var(--ink-muted)]">
            Demo Data · Computed from Local State
          </span>
        </div>

        {/* Core KPIs */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <div className="text-xs text-[var(--ink-muted)]">Total Approvals</div>
            <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--ink)]">
              {total}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <div className="text-xs text-[var(--ink-muted)]">Pending Approvals</div>
            <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--brand)]">
              {pending}
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <div className="text-xs text-[var(--ink-muted)]">Avg. Duration</div>
            <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--ink)]">
              3.4d
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <div className="text-xs text-[var(--ink-muted)]">Completion Rate</div>
            <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--success)]">
              {completionRate}%
            </div>
          </div>
          <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
            <div className="text-xs text-[var(--ink-muted)]">Requiring Changes</div>
            <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--warning)]">
              {changesRequested}
            </div>
          </div>
        </div>

        {/* Status Distribution */}
        <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[var(--line)] pb-4">
            <div>
              <h2 className="text-base font-semibold text-[var(--ink)]">
                Approval Status Distribution
              </h2>
              <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                Current quarter (Q4 2026) · {total} total requests tracked
              </p>
            </div>
          </div>

          <div className="mt-5 space-y-4">
            {breakdown.map((row) => {
              const pct = total > 0 ? Math.round((row.count / total) * 100) : 0;
              return (
                <div key={row.label} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[var(--ink)]">
                      {row.label}
                    </span>
                    <span className="tabular-nums text-[var(--ink-secondary)]">
                      {row.count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--surface-subtle)]">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${row.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </AppShell>
  );
}
