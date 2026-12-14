import { useCallback, useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { ErrorState } from '../components/ui/ErrorState';
import { CardGridSkeleton } from '../components/ui/LoadingSkeleton';
import { useAppState } from '../context/AppStateContext';
import { api } from '../lib/api';
import type { OrganizationMetrics } from '../types/models';

export function OrganizationMetricsPage() {
  const { orgId } = useParams<{ orgId: string }>();
  const { organizations } = useAppState();
  const activeOrg = organizations.find((o) => o.id === orgId);

  const [metrics, setMetrics] = useState<OrganizationMetrics | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadMetrics = useCallback(async () => {
    if (!orgId) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.organizations.getMetrics(orgId);
      setMetrics(data);
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Failed to load organization metrics.'
      );
    } finally {
      setLoading(false);
    }
  }, [orgId]);

  useEffect(() => {
    void loadMetrics();
  }, [loadMetrics]);

  const breakdown = metrics
    ? [
        { label: 'Approved', count: metrics.approved_approvals, color: 'bg-[var(--success)]' },
        { label: 'Pending / Under Review', count: metrics.pending_approvals, color: 'bg-[var(--brand)]' },
        { label: 'Changes Requested', count: metrics.changes_requested_approvals, color: 'bg-[var(--warning)]' },
        { label: 'Rejected', count: metrics.rejected_approvals, color: 'bg-[var(--danger)]' },
        { label: 'Draft', count: metrics.status_breakdown?.draft ?? 0, color: 'bg-[var(--ink-muted)]' },
      ]
    : [];

  return (
    <AppShell>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl sm:text-[28px] font-semibold tracking-tight text-[var(--ink)]">
            Organization Metrics
          </h1>
          <p className="mt-1 text-sm text-[var(--ink-secondary)]">
            Operational throughput {activeOrg ? `for ${activeOrg.name}` : ''}
          </p>
        </div>

        {loading ? (
          <CardGridSkeleton count={3} />
        ) : error ? (
          <ErrorState
            title="Unable to load metrics"
            message={error}
            onRetry={() => void loadMetrics()}
          />
        ) : metrics ? (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
                <div className="text-xs text-[var(--ink-muted)]">Total Approvals</div>
                <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--ink)]">
                  {metrics.total_approvals}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
                <div className="text-xs text-[var(--ink-muted)]">Pending Approvals</div>
                <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--brand)]">
                  {metrics.pending_approvals}
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
                <div className="text-xs text-[var(--ink-muted)]">Avg. Duration</div>
                <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--ink)]">
                  {metrics.avg_approval_hours}h
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
                <div className="text-xs text-[var(--ink-muted)]">Completion Rate</div>
                <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--success)]">
                  {metrics.completion_rate_pct}%
                </div>
              </div>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5">
                <div className="text-xs text-[var(--ink-muted)]">Rejection Rate</div>
                <div className="mt-1.5 text-3xl font-semibold tabular-nums text-[var(--danger)]">
                  {metrics.rejection_rate_pct}%
                </div>
              </div>
            </div>

            <section className="rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-6 shadow-[var(--shadow-card)]">
              <div className="border-b border-[var(--line)] pb-4">
                <h2 className="text-base font-semibold text-[var(--ink)]">
                  Approval Status Distribution
                </h2>
                <p className="mt-0.5 text-xs text-[var(--ink-secondary)]">
                  {metrics.total_approvals} total requests tracked
                </p>
              </div>

              <div className="mt-5 space-y-4">
                {breakdown.map((row) => {
                  const pct =
                    metrics.total_approvals > 0
                      ? Math.round((row.count / metrics.total_approvals) * 100)
                      : 0;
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
          </>
        ) : null}
      </div>
    </AppShell>
  );
}
